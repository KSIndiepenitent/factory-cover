import { adsenseClient, adsenseSlot } from "@/lib/ads";

export function AdSlot({ placement }: { placement: "sidebar" | "incontent" }) {
  const client = adsenseClient();
  const slot = adsenseSlot(placement);
  if (!client || !slot) return null;
  return (
    <aside className={`ad-slot ad-slot-${placement}`} aria-label="Advertisement">
      <span className="ad-label">Advertisement</span>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
      <script
        dangerouslySetInnerHTML={{ __html: "(adsbygoogle = window.adsbygoogle || []).push({});" }}
      />
    </aside>
  );
}
