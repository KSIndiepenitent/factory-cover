export const INDEXNOW_KEY_RE = /^[A-Za-z0-9-]{8,128}$/;

export function readIndexNowKey(value: string | undefined): string {
  const key = (value || "").trim();
  return INDEXNOW_KEY_RE.test(key) ? key : "";
}

export function indexNowKeyFileBody(key: string): string {
  return key;
}
