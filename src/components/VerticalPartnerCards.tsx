import { getVerticalPartnerSlots } from "@/lib/affiliates";
import type { VerticalId } from "@/lib/types";

export function VerticalPartnerCards({ vertical }: { vertical: VerticalId }) {
  const slots = getVerticalPartnerSlots(vertical);
  if (!slots.length) return null;
  return (
    <section className="panel side-card" aria-label="Parts and coverage options">
      <h2>Parts and coverage options</h2>
      <p className="note">
        If the factory is not covering the repair, compare parts or a coverage quote before you book the work.
      </p>
      <div className="partner-links">
        {slots.map((slot) => (
          <a
            key={slot.id}
            className={slot.className}
            href={slot.href}
            target="_blank"
            rel="noreferrer sponsored"
          >
            {slot.label}
          </a>
        ))}
      </div>
      <p className="disclosure">
        Affiliate disclosure: Factory Cover may earn a commission if you buy or request a quote
        through these links, at no extra cost to you. The lookup itself stays free.
      </p>
    </section>
  );
}
