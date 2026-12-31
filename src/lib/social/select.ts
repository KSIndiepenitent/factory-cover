import { reserveRvPsEvery } from "./config";
import type { RecallVertical, SocialCandidate } from "./types";

const MINOR_COMPONENT = /\b(LABELS?|OWNER'?S MANUAL|OWNER MANUAL)\b/i;
const MINOR_TEXT =
  /\b(label(?:s|ing)? (?:may be|is|are) (?:missing|incorrect|too small)|owner'?s manual|incorrect (?:label|placard)|tire (?:information )?label)\b/i;

const PRIORITY_RULES: { name: string; score: number; pattern: RegExp }[] = [
  { name: "fire", score: 400, pattern: /\b(FIRE|BURN|THERMAL|OVERHEAT)\b/i },
  { name: "brakes", score: 300, pattern: /\bBRAKE/i },
  { name: "steering", score: 280, pattern: /\bSTEERING\b/i },
  { name: "airbags", score: 260, pattern: /\bAIR BAGS?\b|\bAIRBAGS?\b/i },
  { name: "fuel", score: 240, pattern: /\bFUEL\b|\bFUEL SYSTEM\b/i },
  { name: "wheels", score: 200, pattern: /\bWHEELS?\b|\bTIRES?\b/i },
];

export function isMinorRecall(candidate: SocialCandidate): boolean {
  const component = candidate.recall.component || "";
  const blob = `${component} ${candidate.recall.defect || ""}`;
  if (MINOR_COMPONENT.test(component)) return true;
  if (MINOR_TEXT.test(blob) && !candidate.recall.doNotDrive && !candidate.recall.parkOutside) return true;
  return false;
}

export function priorityScore(candidate: SocialCandidate): number {
  let score = 0;
  if (candidate.recall.doNotDrive || candidate.recall.parkOutside) score += 1000;
  const blob = `${candidate.recall.component || ""} ${candidate.recall.defect || ""} ${candidate.recall.consequence || ""}`;
  for (const rule of PRIORITY_RULES) {
    if (rule.pattern.test(blob)) score += rule.score;
  }
  score += Math.min(80, Math.round(Math.log10((candidate.page.popularity || 0) + 1) * 20));
  score += Math.min(40, candidate.page.records);
  if (candidate.recall.date) {
    const ageDays = Math.max(0, (Date.now() - Date.parse(`${candidate.recall.date}T00:00:00Z`)) / 86400000);
    if (ageDays <= 14) score += 180;
    else if (ageDays <= 45) score += 90;
    else if (ageDays <= 120) score += 30;
  }
  return score;
}

function ageDays(candidate: SocialCandidate, now = Date.now()): number {
  if (!candidate.recall.date) return 9999;
  return Math.max(0, (now - Date.parse(`${candidate.recall.date}T00:00:00Z`)) / 86400000);
}

export function qualifies(candidate: SocialCandidate): boolean {
  if (!candidate.page.path) return false;
  if (isMinorRecall(candidate)) return false;
  if (candidate.recall.doNotDrive || candidate.recall.parkOutside) return true;
  return priorityScore(candidate) >= 200;
}

function compareCandidates(a: SocialCandidate, b: SocialCandidate): number {
  return (
    priorityScore(b) - priorityScore(a) ||
    b.recall.date.localeCompare(a.recall.date) ||
    a.recall.id.localeCompare(b.recall.id)
  );
}

function preferReservedVertical(
  ranked: SocialCandidate[],
  lastVerticals: RecallVertical[],
  reserveEvery: number,
): SocialCandidate | undefined {
  if (!ranked.length) return undefined;
  if (reserveEvery <= 0) return ranked[0];
  const recent = lastVerticals.slice(-Math.max(0, reserveEvery - 1));
  const needsReserve = recent.length >= reserveEvery - 1 && recent.every((vertical) => vertical === "car");
  if (!needsReserve) return ranked[0];
  return ranked.find((item) => item.vertical === "rv" || item.vertical === "powersports") || ranked[0];
}

export function selectForChannel(args: {
  candidates: SocialCandidate[];
  alreadyPosted: Set<string>;
  lastVerticals?: RecallVertical[];
  limit?: number;
  reserveEvery?: number;
}): SocialCandidate[] {
  const limit = args.limit ?? 1;
  const reserveEvery = args.reserveEvery ?? reserveRvPsEvery();
  const used = new Set(args.alreadyPosted);
  const history = [...(args.lastVerticals || [])];
  const picked: SocialCandidate[] = [];

  for (let i = 0; i < limit; i += 1) {
    const open = args.candidates.filter((item) => qualifies(item) && !used.has(item.recall.id));
    const recent = open.filter((item) => ageDays(item) <= 90);
    const pool = recent.length ? recent : open.filter((item) => ageDays(item) <= 365);
    const ranked = (pool.length ? pool : open).sort(compareCandidates);
    const choice = preferReservedVertical(ranked, history, reserveEvery);
    if (!choice) break;
    picked.push(choice);
    used.add(choice.recall.id);
    history.push(choice.vertical);
  }
  return picked;
}
