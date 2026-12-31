import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/guides/what-is-a-technical-service-bulletin",
    "What a Technical Service Bulletin Is and How It Relates to Warranty Coverage | Factory Cover",
    "A technical service bulletin tells dealers how to diagnose or repair a problem. It is not a safety recall, and it does not by itself mean the factory will pay.",
  );
}

export default function TsbGuidePage() {
  return (
    <TrustPage
      kicker="Owner guide"
      title="What a technical service bulletin is, and how it relates to warranty coverage"
      lede="Manufacturers send technical service bulletins to dealers. Owners often find them later, when a repair estimate arrives and someone asks whether the factory should pay."
    >
      <p>
        NHTSA collects manufacturer communications, including service bulletins, and publishes them
        as public records. A bulletin usually describes a symptom, the vehicles it applies to, and
        the repair procedure a technician should follow. Some bulletins are ordinary repair
        instructions. Others announce a warranty extension, a special-coverage program, or a
        customer-satisfaction campaign.
      </p>
      <h2>A bulletin is not a safety recall</h2>
      <p>
        A safety recall means the manufacturer or NHTSA determined that a defect creates an
        unreasonable safety risk, or that the vehicle does not meet a federal safety standard. The
        manufacturer must notify owners and provide a remedy. For vehicles within the legal age
        limit, that remedy is free.
      </p>
      <p>
        A technical service bulletin does not create that same duty by itself. The dealer may use the
        bulletin to diagnose the car correctly. Payment still depends on the original warranty, a
        written extension, a special-coverage program, or a recall. If the original warranty has
        expired and no extension applies, the owner may still have to pay for the repair even when a
        bulletin describes the exact symptom.
      </p>
      <h2>Warranty extensions and special coverage</h2>
      <p>
        Factory Cover car pages focus on manufacturer communications that announce a warranty
        extension, extended warranty coverage, special coverage, a warranty enhancement, or a
        customer-satisfaction campaign. Those filings often add time or mileage beyond the original
        warranty for a named part. They still have limits. The VIN, production date, mileage, and
        sometimes the original owner status can decide eligibility.
      </p>
      <p>
        Read the official PDF when NHTSA has posted one. Look for the campaign number, the covered
        model years, the mileage cap, and any statement that the repair is covered only if the part
        failed in a described way. Take that PDF to the dealer and ask the service advisor to check
        the VIN against those limits.
      </p>
      <h2>What to ask the dealer</h2>
      <p>
        Ask whether the VIN is covered by the bulletin or campaign number on the PDF. Ask whether
        the repair is billed to the factory, to an extended warranty, or to you. If the dealer says
        the VIN is outside the program, ask for that decision in writing, including the mileage or
        date they relied on. A listing on this site is a starting point. The dealer system and the
        official document control the repair.
      </p>
      <p>
        Open safety recalls are a separate check. Search the VIN at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>
        . For more on reading the public files behind this lookup, see the{" "}
        <Link href="/methodology">methodology page</Link>.
      </p>
    </TrustPage>
  );
}
