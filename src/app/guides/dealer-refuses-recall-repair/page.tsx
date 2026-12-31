import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/guides/dealer-refuses-recall-repair",
    "What to Do If a Dealer Refuses a Recall Repair | Factory Cover",
    "If a dealer will not perform an open safety recall, confirm the VIN, contact the manufacturer, and file a complaint with NHTSA.",
  );
}

export default function DealerRefusesPage() {
  return (
    <TrustPage
      kicker="Owner guide"
      title="What to do if a dealer refuses a recall repair"
      lede="NHTSA says that once a vehicle recall is initiated, owners are entitled to the remedy without charge and within a reasonable time, subject to the legal age limit for a free remedy."
    >
      <p>
        First confirm that the recall is actually open on your VIN. Search{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>
        . If the VIN lookup shows the recall as unrepaired, write down the NHTSA campaign number and
        the manufacturer campaign number if you have it. If the lookup shows 0 unrepaired recalls,
        ask the dealer to explain what they see in the manufacturer system. The repair may already
        be closed, or the VIN may not be included.
      </p>
      <h2>Ask for the refusal in writing</h2>
      <p>
        Ask the service manager why the shop will not do the work. Common answers include missing
        parts, a VIN that is not in the campaign, or a claim that the vehicle is too old. Write down
        the date, the dealer name, the employee name, and the reason given. If parts are not
        available, ask when they expect the remedy to be ready and whether the manufacturer has
        issued an interim notice.
      </p>
      <p>
        NHTSA notes that there is often a lag between the recall announcement and the day parts and
        repair instructions are ready. A delay for parts is different from a refusal to honor an
        available remedy. Ask which one applies.
      </p>
      <h2>Contact the manufacturer</h2>
      <p>
        NHTSA says that if a dealer refuses to repair the vehicle in accordance with the recall
        letter, the owner should notify the manufacturer immediately. Use the customer-service number
        on the recall notice or the manufacturer website. Give them the VIN, the campaign number,
        the dealer name, and what the dealer said. Ask for a case number.
      </p>
      <p>
        NHTSA also notes that dealer agreements usually require dealers to honor the recall at no
        extra charge, regardless of where the vehicle was originally purchased. You can try another
        authorized dealer for the same brand if the first shop will not schedule the work.
      </p>
      <h2>File a complaint with NHTSA</h2>
      <p>
        If the manufacturer does not resolve it, file a complaint with NHTSA. You can use the Report
        a Safety Problem form on nhtsa.gov or call the Vehicle Safety Hotline at 888-327-4236
        (TTY 888-275-9171). Include the VIN, campaign number, dealer name, and any documents. NHTSA
        says owners can file a complaint when a dealership says a recall repair is not covered.
      </p>
      <h2>Age limits and older vehicles</h2>
      <p>
        Federal law requires a free remedy only when the vehicle is not more than 15 years old on
        the date the defect or noncompliance is determined, measured from the first sale. NHTSA says
        manufacturers may still repair older vehicles for free even when the law does not require
        it. If you received a recall notice on an older vehicle, still ask the dealer and the
        manufacturer. Do not ignore a safety defect because the vehicle is older.
      </p>
      <p>
        Factory Cover cannot schedule repairs or file the complaint for you. Use the dealer, the
        manufacturer, and NHTSA. The{" "}
        <Link href="/guides/check-whether-a-recall-was-done">VIN check guide</Link> covers how to
        confirm whether the recall is still open.
      </p>
    </TrustPage>
  );
}
