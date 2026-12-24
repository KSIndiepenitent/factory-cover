import { TrustPage } from "@/components/TrustPage";
import { contactEmail } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/contact",
    "Contact Us | Factory Cover",
    "Report a Factory Cover lookup bug, flag a data mismatch, or send a partnership or press inquiry. Factory Cover cannot schedule recall repairs or file official safety complaints.",
  );
}

export default function ContactPage() {
  const email = contactEmail();

  return (
    <TrustPage
      kicker="Reach the lookup"
      title="Contact Us"
      lede="Use this page to report a lookup bug, flag a data mismatch, or send a partnership or press inquiry."
    >
      <p>
        Email is the working channel for those messages, and the address below routes to the Factory
        Cover inbox. Write to <a href={`mailto:${email}`}>{email}</a> with the details listed in the
        sections on this page.
      </p>
      <h2>Lookup bugs and data mismatches</h2>
      <p>
        When you report a lookup bug, include the page address, the year, make, and model you
        selected, and what the page showed. When you flag a data mismatch, include the NHTSA document
        ID or campaign number if the page listed one, plus a short note on what looks wrong compared
        with the official filing.
      </p>
      <h2>Partnership and press inquiries</h2>
      <p>
        Partnership and press notes can use the same address. Say who you are writing for, what you
        need from Factory Cover, and any deadline that applies to the request.
      </p>
      <h2>Repairs and official safety reports</h2>
      <p>
        Factory Cover cannot schedule recall repairs. The site also cannot file an official safety
        complaint with the government. Owners who need a VIN check, a repair appointment, or a safety
        report should contact a franchised dealer or use the official NHTSA recall lookup at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          https://www.nhtsa.gov/recalls
        </a>
        .
      </p>
    </TrustPage>
  );
}
