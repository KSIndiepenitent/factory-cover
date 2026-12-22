function clean(value: string | undefined): string {
  return (value || "").trim();
}

export function adsenseClient(): string {
  const client = clean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
  return /^ca-pub-\d{10,20}$/.test(client) ? client : "";
}

export function adsenseSlot(placement: "sidebar" | "incontent"): string {
  const slot = placement === "sidebar"
    ? clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR)
    : clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_INCONTENT);
  return /^\d{6,20}$/.test(slot) ? slot : "";
}
