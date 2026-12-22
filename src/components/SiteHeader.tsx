import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="brand">
          <strong>Factory Cover</strong>
          <span>Warranty extensions filed with NHTSA</span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <Link href="/">Lookup</Link>
          <Link href="/makes">Browse makes</Link>
          <Link href="/recent">Recently added</Link>
          <Link href="/search">Search</Link>
        </nav>
      </div>
    </header>
  );
}
