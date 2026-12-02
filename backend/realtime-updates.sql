-- This table is displayed publicly. Store only app announcements here.
CREATE TABLE IF NOT EXISTS public.phish_app_updates (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message text NOT NULL
);
