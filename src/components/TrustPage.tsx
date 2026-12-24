import type { ReactNode } from "react";

export function TrustPage({
  kicker,
  title,
  lede,
  children,
}: {
  kicker: string;
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <section className="section">
      <div className="wrap">
        <p className="kicker">{kicker}</p>
        <h1 style={{ maxWidth: "none" }}>{title}</h1>
        <p className="lede">{lede}</p>
        <div className="prose">{children}</div>
      </div>
    </section>
  );
}
