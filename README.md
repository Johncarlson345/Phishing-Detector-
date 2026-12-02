# Phishing URL Detector

A web app that takes a URL and predicts whether it is phishing or legitimate, using a machine learning model that looks only at the URL string itself. No page fetching and no reference databases are needed, so a prediction comes back quickly and safely without ever visiting the link.

**Live demo:** <add link here>

## How it works

```
React frontend (Vite)
      |
API Gateway
      |
AWS Lambda (Docker container)
      |-- check Neon Postgres cache for a previous result
      |-- feature_extraction.py: raw URL -> numeric features
      |-- XGBoost pipeline (.pkl): features -> probability
      |
JSON response: prediction, confidence, tier
```

1. The user submits a URL in the React frontend.
2. The request goes through API Gateway to a Lambda function packaged as a Docker image.
3. The function first checks a Postgres cache (hosted on Neon) for a previous prediction on the same URL.
4. On a cache miss, `feature_extraction.py` computes features directly from the raw URL string, and the saved XGBoost pipeline produces a prediction.
5. The result is stored in the cache and returned to the frontend.

## Model

- **Algorithm:** XGBoost classifier inside a scikit-learn pipeline
- **Input:** features computed from the URL string only, such as URL length, token count, HTTPS flag, TLD popularity, and suspicious file extensions
- **Training data:** phishing URLs from URLHaus and legitimate URLs from Wikipedia and StackOverflow (about 101,000 rows)
- **Accuracy:** about 99.7% on held-out data

I also tested Gaussian and Multinomial Naive Bayes, a linear SVM, and Random Forest on an earlier dataset (PhiUSIIL). Random Forest matched XGBoost on accuracy but trained noticeably slower, and the RBF-kernel SVM was too slow to be practical at this dataset size, so I went with XGBoost.

## Data problems I found and fixed

High accuracy on a dataset does not mean the model learned anything useful, so I checked what the model was relying on. Three problems turned up:

- **Dataset-specific shortcuts.** Every legitimate URL was a bare homepage with no path or query string, so the model was learning "has a path means phishing". I dropped the path length and query parameter features and retrained. Accuracy held, and feature importance spread across real signals.
- **Scheme artifact.** About 1,300 training URLs had no `http` or `https` prefix, and all of them were phishing, because URLHaus lists bare domains while the legitimate links always had a scheme. The model was partly learning "no scheme means phishing", and it flagged `youtube.com` as phishing with 99.8% confidence. I now normalize missing schemes to `https://` before computing any feature, in both training and inference. After retraining, accuracy held at about 99.7% and the false positive disappeared.
- **Training-serving skew.** The original dataset shipped with precomputed features whose formulas were undocumented, and they did not match features computed from raw URLs in production. Predictions were wrong in deployment despite excellent validation scores. I rebuilt the features from raw URLs in a single extractor that is used for both training and inference, so the two can never drift apart.

## Handling uncertainty

The app does not force a verdict when the model is unsure:

| Confidence | What the user sees |
|---|---|
| 80% or higher | Clear label |
| 60% to 79% | Label with a note to verify |
| Below 60% | "Undetermined - use your own judgment" |

## Tech stack

- **Model:** Python, pandas, scikit-learn, XGBoost
- **Backend:** AWS Lambda (Docker image via ECR), API Gateway
- **Database:** PostgreSQL on Neon, used as a prediction cache
- **Frontend:** React 19, Vite

## Project structure

```
phish-detector/
  README.md
  .gitignore
  backend/
    lambda_function.py   Lambda handler: cache check, prediction, tiering
    feature_extraction.py
    phishing_pipeline.pkl
    requirements.txt
    Dockerfile
    Schema.sql
  Front-End/
    react-app/           React app (Vite)
      src/               Enter.jsx (URL form), results.jsx, Header.jsx, App.jsx
  notebooks/             one notebook per model tried, plus feature extraction
```

## Prerequisites

- Docker
- Node.js (a current LTS release)
- `psql` or another way to run a SQL file against Postgres
- A Neon Postgres database (host, database name, user, and password)
- For deployment: an AWS account and the AWS CLI

## Running locally

The backend reads its database settings from environment variables. Create `backend/.env`:

```
DB_HOST=your-neon-host
DB_NAME=your-database-name
DB_USER=your-user
DB_PASSWORD=your-password
```

The Dockerfile copies the whole backend folder into the image, so add `.env` to both `.gitignore` and `.dockerignore` to keep the password out of your repo and your image.

Create the cache table once by running `backend/Schema.sql` against your Neon database, either in Neon's SQL editor or with:

```
psql "your-neon-connection-string" -f backend/Schema.sql
```

Build and start the backend:

```
cd backend
docker build -t phishing-detector .
docker run -p 9000:8080 --env-file .env phishing-detector
```

Send a test request from a second terminal:

```
curl -X POST "http://localhost:9000/2015-03-31/functions/function/invocations" -d '{"body": "{\"url\": \"https://example.com\"}"}'
```

The function returns an API Gateway style response whose body looks like this, where `prediction` is `Legitimate`, `Phishing`, or `Undetermined`, and `tier` is `high`, `moderate`, or `low`:

```
{"prediction": "Legitimate", "confidence": 0.97, "tier": "high"}
```

Start the frontend from another terminal:

```
cd Front-End/react-app
npm install
npm run dev
```

Vite prints a local address, usually `http://localhost:5173`. The API endpoint is set in the `fetch` call inside the `Enter` component in `Front-End/react-app/src`. As shipped, it calls the deployed API Gateway endpoint. If you deploy your own copy of the backend, replace that URL with yours.

The local Docker container does not send CORS headers, so a browser page cannot call it directly. Use curl to test the local container, and use the deployed endpoint for the frontend.

## Deploying

Push the image to ECR:

```
aws ecr create-repository --repository-name phishing-detector
aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker tag phishing-detector:latest <account-id>.dkr.ecr.<region>.amazonaws.com/phishing-detector:latest
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/phishing-detector:latest
```

Then:

1. Create or update the Lambda function from that image.
2. Set `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` as environment variables on the function.
3. Put an API Gateway endpoint in front of it with CORS enabled for the frontend's origin.
4. Build the frontend with `npm run build` inside `Front-End/react-app` and host the `dist/` folder wherever you like.

## Retraining the model

The feature logic lives in `backend/feature_extraction.py`, so training and inference compute features the same way. After retraining, save the pipeline as `backend/phishing_pipeline.pkl`, rebuild the Docker image, push it to ECR, and update the Lambda to use the new image.

The experiments are in `notebooks/`, with one notebook per algorithm tried (Naive Bayes, Linear SVC, Random Forest, XGBoost) and one for feature extraction. The notebooks also contain all of the important information regarding precision, accuracy, etc.

## Limitations

- The legitimate class comes mostly from Wikipedia and StackOverflow, so the model has seen a narrow slice of what legitimate URLs look like. Unusual but harmless URLs can score as suspicious.
- Features come from the URL string alone. This keeps predictions fast and safe, but it cannot catch a phishing page hosted on a clean-looking URL.
- A few features (token count, TLD popularity, suspicious file extension) approximate the original dataset's formulas, because the exact definitions were not documented.

## Future work

- Broaden the legitimate class with URLs from more varied sources
- Add a feedback button so users can report wrong predictions
- Add rate limiting and cache expiry

## Live updates with Neon Realtime

The app shows the latest ten entries from the public `phish_app_updates` table. Use it for public announcements. The API signs a fixed read-only query on the server, and the React client subscribes and renews the query through the Neon SDK. URL submissions and cached predictions are separate from this feed.

From the repository root, authenticate and link the intended branch with the Neon CLI, then run:

```bash
npm ci
neon deploy
neon env pull --service postgres --service realtime
npm run realtime:migrate
```

Keep the generated root `.env.local` private. The frontend server reads it in development and production. The browser receives the Realtime URL and a short-lived sealed query.

Start the app with `npm run dev` from `Front-End/react-app` and open [localhost:5173](http://localhost:5173). Once the feed reports **Live**, run `npm run realtime:insert` from the root. The new test message should appear without a reload. For the production build, run `npm run build` and `npm start` from `Front-End/react-app` to serve the app and its sealing endpoint together. Add your hosted browser origin to the Realtime `allowedOrigins` in `neon.ts` before deploying the feature there.
