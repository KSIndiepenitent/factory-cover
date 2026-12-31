export function verificationContent(value: string | undefined): string {
  const content = (value || "").trim();
  return /^[A-Za-z0-9._=-]{4,200}$/.test(content) ? content : "";
}
