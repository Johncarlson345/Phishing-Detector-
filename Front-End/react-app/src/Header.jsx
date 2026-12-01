function Header() {
    return (
        <header className="page-header">
            <a className="brand" href="#" aria-label="Is it a Phish? Home">
                Is it a Phish?
            </a>
            <nav className="page-nav" aria-label="Main navigation">
                <a href="#scanner">Scan a URL</a>
                <a href="#about">How it works</a>
            </nav>
        </header>
    )
}

export default Header
