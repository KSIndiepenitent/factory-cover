import { vehicleDisplayName, vehicleOgPath } from "../recall-pages";
import { blueskyLinkFacets } from "./facets";
import {
  clipAtWord,
  defectFact,
  graphemeLength,
  plainText,
  remedyIsFree,
  remedyPending,
  utf8Length,
} from "./text";
import type { ChannelPost, SocialCandidate, SocialChannel } from "./types";

export const CHANNEL_LIMITS = {
  bluesky: 300,
  threads: 500,
  facebook: 2000,
  pinterestTitle: 100,
  pinterestDescription: 800,
} as const;

function verticalNoun(vertical: SocialCandidate["vertical"]): string {
  if (vertical === "rv") return "RV";
  if (vertical === "powersports") return "powersports vehicle";
  return "vehicle";
}

function componentLabel(candidate: SocialCandidate): string {
  const raw = plainText(candidate.recall.component || "a safety component");
  return raw.toLowerCase();
}

function urgencyLine(candidate: SocialCandidate): string {
  if (candidate.recall.doNotDrive && candidate.recall.parkOutside) {
    return "NHTSA marked this recall Do Not Drive and Park Outside.";
  }
  if (candidate.recall.doNotDrive) return "NHTSA marked this recall Do Not Drive.";
  if (candidate.recall.parkOutside) return "NHTSA marked this recall Park Outside.";
  return "";
}

function remedyLine(candidate: SocialCandidate): string {
  if (remedyIsFree(candidate.recall.remedy || "")) {
    return "The NHTSA filing says dealers will perform the remedy free of charge.";
  }
  if (remedyPending(candidate.recall.remedy || "")) {
    return "The NHTSA filing says the remedy is still under development.";
  }
  return "";
}

function factLine(candidate: SocialCandidate): string {
  const defect = defectFact(candidate.recall.defect || "");
  if (defect) return defect;
  return `NHTSA campaign ${candidate.recall.id} names ${componentLabel(candidate)}.`;
}

function assemble(parts: string[]): string {
  return parts.filter(Boolean).join(" ");
}

function fitWithUrl(
  parts: string[],
  url: string,
  limit: number,
  lengthOf: (value: string) => number,
  hashtag?: string,
): string {
  const tag = hashtag ? ` ${hashtag}` : "";
  const suffix = ` ${url}${tag}`;
  const budget = Math.max(24, limit - lengthOf(suffix));
  const kept: string[] = [];
  for (const part of parts.filter(Boolean)) {
    const next = assemble([...kept, part]);
    if (lengthOf(next) <= budget) {
      kept.push(part);
      continue;
    }
    const remaining = budget - lengthOf(assemble(kept)) - (kept.length ? 1 : 0);
    if (remaining > 24) kept.push(clipAtWord(part, remaining, lengthOf));
    break;
  }
  const body = assemble(kept);
  const text = `${body}${suffix}`.trim();
  if (lengthOf(text) <= limit) return text;
  const withoutTag = `${body} ${url}`.trim();
  if (lengthOf(withoutTag) <= limit) return withoutTag;
  return clipAtWord(withoutTag, limit, lengthOf);
}

export function renderChannelPost(channel: SocialChannel, candidate: SocialCandidate, site: string): ChannelPost {
  const name = vehicleDisplayName(candidate.page);
  const url = `${site.replace(/\/+$/, "")}${candidate.page.path}`;
  const imageUrl = `${site.replace(/\/+$/, "")}${vehicleOgPath(candidate.page)}`;
  const noun = verticalNoun(candidate.vertical);
  const header = `NHTSA recall ${candidate.recall.id} names certain ${name} ${noun}s.`;
  const facts = factLine(candidate);
  const urgency = urgencyLine(candidate);
  const remedy = remedyLine(candidate);
  const close = "Factory Cover lists the matching filings. Confirm the VIN at nhtsa.gov/recalls.";

  if (channel === "pinterest") {
    const title = clipAtWord(`${name}: NHTSA recall ${candidate.recall.id}`, CHANNEL_LIMITS.pinterestTitle);
    const description = fitWithUrl(
      [header, urgency, remedy, facts, close],
      url,
      CHANNEL_LIMITS.pinterestDescription,
      (value) => value.length,
    );
    return {
      channel,
      campaignId: candidate.recall.id,
      vertical: candidate.vertical,
      url,
      imageUrl,
      text: description,
      title: plainText(title),
      description: plainText(description),
    };
  }

  if (channel === "bluesky") {
    const text = plainText(
      fitWithUrl([header, urgency, remedy, facts], url, CHANNEL_LIMITS.bluesky, graphemeLength, "#Recall"),
    );
    return {
      channel,
      campaignId: candidate.recall.id,
      vertical: candidate.vertical,
      url,
      imageUrl,
      text,
      blueskyFacets: blueskyLinkFacets(text),
    };
  }

  if (channel === "threads") {
    const text = plainText(
      fitWithUrl([header, urgency, remedy, facts, close], url, CHANNEL_LIMITS.threads, utf8Length, "#Recall"),
    );
    return {
      channel,
      campaignId: candidate.recall.id,
      vertical: candidate.vertical,
      url,
      imageUrl,
      text,
    };
  }

  const text = plainText(
    fitWithUrl([header, urgency, remedy, facts, close], url, CHANNEL_LIMITS.facebook, (value) => value.length, "#Recall"),
  );
  return {
    channel,
    campaignId: candidate.recall.id,
    vertical: candidate.vertical,
    url,
    imageUrl,
    text,
  };
}
