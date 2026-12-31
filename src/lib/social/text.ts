const HYPE_WORDS = [
  "shocking",
  "urgent",
  "breaking",
  "must see",
  "must-see",
  "you won't believe",
  "share before",
  "going viral",
  "act now",
  "don't miss",
];

export function stripDashes(value: string): string {
  return value.replace(/[\u2012\u2013\u2014\u2015]/g, ", ").replace(/--/g, ", ");
}

export function collapseSpace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function plainText(value: string): string {
  return collapseSpace(stripDashes(value.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")));
}

export function hasDash(value: string): boolean {
  return /[\u2012\u2013\u2014\u2015]|--/.test(value);
}

export function hasHype(value: string): boolean {
  const lower = value.toLowerCase();
  return HYPE_WORDS.some((word) => lower.includes(word));
}

export function graphemeLength(value: string): number {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(value)].length;
  }
  return [...value].length;
}

export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function clipAtWord(value: string, max: number, lengthOf: (text: string) => number = (text) => text.length): string {
  const clean = plainText(value);
  if (lengthOf(clean) <= max) return clean;
  if (max <= 1) return "";
  let clipped = clean;
  while (clipped.length && lengthOf(`${clipped}...`) > max) {
    clipped = clipped.slice(0, -1);
  }
  const lastSpace = clipped.lastIndexOf(" ");
  if (lastSpace >= Math.floor(max * 0.5)) clipped = clipped.slice(0, lastSpace);
  clipped = clipped.replace(/[.,;:]+$/, "");
  return clipped ? `${clipped}...` : "";
}

export function splitSentences(value: string): string[] {
  const clean = plainText(value);
  if (!clean) return [];
  const protectedText = clean
    .replace(/\b(Inc|LLC|Ltd|Corp|Co|Mr|Mrs|Ms|Dr|Jr|Sr|St)\./gi, "$1\u2024")
    .replace(/\b([A-Z])\./g, "$1\u2024");
  return protectedText
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.replace(/\u2024/g, ".").trim())
    .filter(Boolean);
}

export function firstSentence(value: string): string {
  return splitSentences(value)[0] || plainText(value);
}

export function defectFact(value: string): string {
  const sentences = splitSentences(value);
  const useful = sentences.filter((sentence) => !/\bis recalling\b/i.test(sentence) && !/\bfail to comply\b/i.test(sentence));
  return useful[0] || sentences[0] || plainText(value);
}

export function remedyIsFree(remedy: string): boolean {
  const text = remedy.toLowerCase();
  if (!text) return false;
  if (text.includes("under development") || text.includes("not yet available") || text.includes("remedy not available")) {
    return false;
  }
  return /\bfree of charge\b|\bno charge\b|\bat no cost\b|\bfree of cost\b/.test(text);
}

export function remedyPending(remedy: string): boolean {
  const text = remedy.toLowerCase();
  return text.includes("under development") || text.includes("not yet available") || text.includes("remedy not available");
}
