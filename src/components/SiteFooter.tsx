import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <nav className="footer-nav" aria-label="Site">
          <Link href="/guides">Guides</Link>
          <Link href="/recalls.xml">New recalls feed</Link>
          <Link href="/methodology">Methodology</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
        <p>
          Factory Cover is an independent informational lookup. It compiles public manufacturer
          communications and safety recalls that makers filed with the U.S. National Highway Traffic
          Safety Administration, plus selected CPSC off-road recalls when the year, make, and model
          match cleanly. It is not affiliated with NHTSA, CPSC, or any manufacturer. A bulletin or
          recall on this site does not prove that a specific VIN is eligible. Confirm coverage,
          mileage limits, and repair authorization directly with an authorized dealer before you pay
          for the work.
        </p>
      </div>
    </footer>
  );
}
