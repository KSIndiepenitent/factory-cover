import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/guides/powersports-recall-tips",
    "Motorcycle, ATV, and UTV Recall Tips | Factory Cover",
    "When to check NHTSA or CPSC for a motorcycle, ATV, or UTV recall, and how to confirm the VIN before a dealer visit.",
  );
}

export default function PowersportsRecallTipsPage() {
  return (
    <TrustPage
      kicker="Owner guide"
      title="Motorcycle, ATV, and UTV recall tips"
      lede="Street motorcycles usually go through NHTSA. Many off-road ATVs, UTVs, and off-road motorcycles go through the Consumer Product Safety Commission."
    >
      <p>
        Factory Cover powersports pages list NHTSA manufacturer bulletins and NHTSA safety recalls
        for covered makes. Some pages also show a CPSC recall when the year, make, and model match
        cleanly. Those two agencies do not cover the same machines, so a clean NHTSA search is not
        the end of the check for an off-road vehicle.
      </p>
      <h2>Street motorcycles and scooters</h2>
      <p>
        For a street motorcycle, find the VIN on the steering head or frame and search{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>
        . NHTSA says its VIN lookup covers unrepaired safety recalls from major manufacturers,
        including motorcycle manufacturers, generally for the past 15 years. If the search shows an
        open recall, schedule the remedy with an authorized dealer.
      </p>
      <h2>ATVs, UTVs, and other off-road machines</h2>
      <p>
        NHTSA says complaints about off-road vehicles such as ATVs, side-by-sides, and off-road
        motorcycles belong with the Consumer Product Safety Commission. Search{" "}
        <a href="https://www.cpsc.gov/Recalls" target="_blank" rel="noreferrer">
          cpsc.gov/Recalls
        </a>{" "}
        by brand and model, and check the manufacturer owner site for the VIN or serial number.
        CPSC recalls are repaired or replaced under that agency process, which is separate from a
        NHTSA VIN lookup.
      </p>
      <p>
        Some machines are sold as both on-road and off-road versions. If you are not sure which
        rules apply, check both NHTSA and CPSC, and ask the dealer which agency handled the
        campaign on the notice.
      </p>
      <h2>Honda, BMW, and Suzuki pages</h2>
      <p>
        Honda, BMW, and Suzuki sell both cars and powersports machines. This site keeps those
        catalogs apart. A Honda Civic page is not a Honda CRF page. Use the powersports lookup for
        motorcycles, ATVs, and UTVs, and use the car lookup for passenger vehicles.
      </p>
      <h2>Bulletins versus recalls</h2>
      <p>
        A service bulletin can describe a known failure and the shop procedure. Payment still
        depends on warranty, a campaign, or a recall. Ask the dealer to check the VIN or serial
        number against the bulletin number on the official PDF. If a safety recall is open and the
        dealer refuses the repair, follow the{" "}
        <Link href="/guides/dealer-refuses-recall-repair">dealer refusal guide</Link>.
      </p>
      <p>
        Open the <Link href="/powersports">powersports lookup</Link> for the year, make, and model,
        then confirm the VIN or serial number with the manufacturer. The{" "}
        <Link href="/methodology">methodology page</Link> lists the files used to build these pages.
      </p>
    </TrustPage>
  );
}
