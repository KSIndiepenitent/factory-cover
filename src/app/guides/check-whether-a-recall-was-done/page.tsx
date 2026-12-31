import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/guides/check-whether-a-recall-was-done",
    "How to Check Whether a Recall Was Already Done on Your VIN | Factory Cover",
    "Use the NHTSA VIN lookup, a dealer VIN check, and the repair order to see whether a safety recall is still open on a specific vehicle.",
  );
}

export default function CheckRecallDonePage() {
  return (
    <TrustPage
      kicker="Owner guide"
      title="How to check whether a recall was already done on your VIN"
      lede="A year, make, and model page can show that a recall exists. Only a VIN check can tell you whether that recall is still open on the vehicle in your driveway."
    >
      <p>
        Start with the 17-character VIN. On a car it is usually visible at the lower left of the
        windshield and printed on the registration. On a trailer or motorcycle it may be on the
        tongue, frame, or steering head. Write the VIN down before you search so a mistyped character
        does not send you to the wrong record.
      </p>
      <h2>Search the VIN at NHTSA</h2>
      <p>
        Go to{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>{" "}
        and enter the VIN. NHTSA says a VIN search shows unrepaired safety recalls for that vehicle
        from participating manufacturers. If the search returns an open recall, the repair still
        needs to be done, or the manufacturer has not yet reported the repair as complete.
      </p>
      <p>
        If the search says there are 0 unrepaired recalls, that can mean the vehicle has no open
        recall, or that a prior repair was already reported. NHTSA also says the VIN search does not
        show a recall that has already been repaired. It can miss some very recent recalls, recalls
        older than 15 years, some small manufacturers, and campaigns that are not safety recalls.
        Check again later if a recall was just announced.
      </p>
      <h2>Ask the dealer for the repair record</h2>
      <p>
        Call an authorized dealer for that brand and ask them to check the VIN in the manufacturer
        system. Ask whether each campaign is open, closed, or not applicable. If the dealer says the
        work was already done, ask for the repair order or a printout that shows the campaign number,
        the date, and the VIN. Keep that paper with the vehicle records. A later buyer, insurer, or
        shop may ask for it.
      </p>
      <p>
        If you bought the vehicle used, do not assume the seller finished every recall. Run the VIN
        yourself. Dealer inventory can sit with an open recall until someone schedules the work.
      </p>
      <h2>What a Factory Cover page can and cannot tell you</h2>
      <p>
        A Factory Cover vehicle page lists public filings that name a year, make, and model. It does
        not read your VIN, and it does not know whether a previous owner completed a repair. Use the
        page to see which campaigns and bulletins exist, then confirm the VIN on nhtsa.gov/recalls
        and with the dealer.
      </p>
      <p>
        If a recall is still open, schedule the remedy. NHTSA says manufacturers must provide the
        recall remedy at no charge, with a legal age limit that can apply to older vehicles. The{" "}
        <Link href="/guides/dealer-refuses-recall-repair">dealer refusal guide</Link> covers what to
        do if the shop will not perform the work. The{" "}
        <Link href="/methodology">methodology page</Link> explains which NHTSA files this site uses.
      </p>
    </TrustPage>
  );
}
