import Link from "next/link";
import type { LinkedVehicle } from "@/lib/links";

export function LinkedVehicleList({
  heading,
  intro,
  items,
}: {
  heading: string;
  intro: string;
  items: LinkedVehicle[];
}) {
  if (!items.length) return null;
  return (
    <section className="section">
      <div className="wrap">
        <h2>{heading}</h2>
        <p className="sub">{intro}</p>
        <ul className="link-grid">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
              <span>{item.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
