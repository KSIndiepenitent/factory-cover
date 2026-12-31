import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="brand">
          <strong>Factory Cover</strong>
          <span>NHTSA filings for cars, RVs, and powersports</span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <Link href="/" className="nav-vertical">Cars</Link>
          <Link href="/rv" className="nav-vertical">RVs</Link>
          <Link href="/powersports" className="nav-vertical">Powersports</Link>
          <Link href="/makes">Browse makes</Link>
          <Link href="/guides">Guides</Link>
          <Link href="/recent">Recently added</Link>
          <Link href="/search">Search</Link>
        </nav>
      </div>
    </header>
  );
}
