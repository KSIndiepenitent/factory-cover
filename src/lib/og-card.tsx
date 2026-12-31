import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

export function vehicleOgImage(args: {
  kicker: string;
  name: string;
  detail: string;
}): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f3efe6",
          color: "#1b2421",
          padding: "64px 72px",
          fontFamily: "Georgia, Times New Roman, serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 28, color: "#1d4a38", fontWeight: 700 }}>Factory Cover</div>
            <div style={{ fontSize: 22, color: "#5c675f", marginTop: 8 }}>{args.kicker}</div>
          </div>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 16,
              background: "#1d4a38",
              display: "flex",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 700 }}>{args.name}</div>
          <div style={{ fontSize: 30, color: "#5c675f", fontFamily: "Helvetica, Arial, sans-serif" }}>{args.detail}</div>
        </div>
        <div style={{ fontSize: 24, color: "#9a4a24", fontFamily: "Helvetica, Arial, sans-serif" }}>
          Independent NHTSA lookup. Confirm eligibility by VIN.
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
