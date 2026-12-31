import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/guides/rv-recall-tips",
    "RV Recall Tips for Trailers and Motorhomes | Factory Cover",
    "How to check RV recalls, which VIN to use on a motorhome, and why a trailer campaign may come from the RV maker rather than the tow vehicle brand.",
  );
}

export default function RvRecallTipsPage() {
  return (
    <TrustPage
      kicker="Owner guide"
      title="RV recall tips for trailers and motorhomes"
      lede="An RV can carry more than one manufacturer. The house, the chassis, and an installed appliance may each have their own recall path."
    >
      <p>
        Factory Cover RV pages list manufacturer service bulletins and NHTSA safety recalls that
        name a year, make, and model in the public files. Travel trailers, fifth wheels, and
        motorhomes all appear in those files when the manufacturer reported them. A listing still
        has to be confirmed against the VIN on the unit you own.
      </p>
      <h2>Find the right VIN</h2>
      <p>
        A towable trailer usually has a VIN on the tongue or frame label. Search that VIN at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>
        . A motorhome often has a chassis VIN from the company that built the chassis, and the
        finished motorhome may also carry the RV manufacturer identification. Use the VIN printed
        on the recall notice if you received one. If you did not, search the VIN on the
        registration and ask the dealer which number the manufacturer uses for campaigns.
      </p>
      <p>
        The tow vehicle is a separate vehicle. A truck recall does not cover the trailer, and a
        trailer recall does not cover the truck. Check both VINs.
      </p>
      <h2>Chassis campaigns and house campaigns</h2>
      <p>
        On many motorhomes, Ford, Mercedes-Benz, Freightliner, or another chassis maker handles
        engine, brake, and chassis recalls, while Winnebago, Thor, Forest River, or another RV
        manufacturer handles house systems. A Factory Cover page for the RV make will not always
        show a chassis recall filed under the chassis brand. Search the chassis VIN as well, and
        ask both the RV dealer and a chassis dealer if the notice is unclear.
      </p>
      <h2>Read Do Not Drive and Park Outside warnings</h2>
      <p>
        Some NHTSA recalls are marked Do Not Drive or Park Outside. If a matched recall on the
        vehicle page carries either flag, follow that warning until the remedy is done. Do not wait
        for a mailed letter if the VIN lookup already shows the recall as open.
      </p>
      <h2>Service bulletins on RVs</h2>
      <p>
        RV manufacturers also file service bulletins and campaigns that are not safety recalls. A
        bulletin can tell a dealer how to fix a known problem. It does not automatically mean the
        factory will pay. Ask the dealer whether the bulletin is a warranty repair, a goodwill
        repair, or a customer-pay repair, and ask for that answer in writing if you disagree.
      </p>
      <p>
        If a dealer refuses an open safety recall, use the{" "}
        <Link href="/guides/dealer-refuses-recall-repair">dealer refusal guide</Link>. To see how
        this lookup is built, read the <Link href="/methodology">methodology page</Link>. Then open
        the <Link href="/rv">RV lookup</Link> for the year, make, and model.
      </p>
    </TrustPage>
  );
}
