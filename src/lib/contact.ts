export function contactEmail(): string {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@getfactorycover.com";
}
