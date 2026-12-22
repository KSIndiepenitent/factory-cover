import { getPartnerSlots } from "@/lib/affiliates";

export function PartnerCards({ hasPrograms }: { hasPrograms: boolean }) {
  const slots = getPartnerSlots();
  return (
    <div className="list">
      {slots.length ? (
        <section className="panel side-card" aria-label="Parts and coverage options">
          <h2>Parts and coverage options</h2>
          <p className="note">
            Paying out of pocket? Compare an extended-warranty quote, replacement parts, or a scan
            tool before you book the repair.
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
      ) : null}
      <section className="panel side-card">
        <h2>Before you visit the dealership</h2>
        <p>
          Print the official NHTSA PDF for the program that matches the failed part. Ask the service
          advisor to check the VIN against the campaign number on that document.
        </p>
        <p className="note">
          If a warning light is on, an OBD2 scanner can read the fault code so you can match it to the
          bulletin. The code alone does not prove the factory will pay.
        </p>
        <p className="note">
          Bring the printed bulletin, your VIN, and any repair orders for the same symptom.
        </p>
      </section>
      <section className="panel side-card">
        <h2>Not covered, or past the mileage limit?</h2>
        <p>
          {hasPrograms
            ? "Factory programs often have a model-year, mileage, or production-date limit. If the dealer says this VIN is outside the program, ask for that decision in writing."
            : "No matching extension was found in the NHTSA filings for this vehicle. That does not rule out a recall, a goodwill repair, or coverage the dealer can see on the VIN."}
        </p>
        <p className="note">
          Ask the dealer to document why the repair is not covered.
        </p>
      </section>
    </div>
  );
}
