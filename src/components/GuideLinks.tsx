import Link from "next/link";
import { guidesForVertical, type GuideLink } from "@/lib/guides";

export function GuideLinks({
  vertical,
  heading = "Owner guides",
}: {
  vertical: "car" | "rv" | "powersports";
  heading?: string;
}) {
  const guides: GuideLink[] = guidesForVertical(vertical);
  return (
    <section className="panel" aria-label={heading}>
      <h2>{heading}</h2>
      <ul className="guide-list">
        {guides.map((guide) => (
          <li key={guide.href}>
            <Link href={guide.href}>{guide.title}</Link>
            <span>{guide.blurb}</span>
          </li>
        ))}
      </ul>
      <p className="note">
        More owner notes are on the <Link href="/guides">guides page</Link>. How the lookup is built is on the{" "}
        <Link href="/methodology">methodology page</Link>.
      </p>
    </section>
  );
}
