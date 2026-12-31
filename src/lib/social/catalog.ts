import { allLinkedRecalls } from "../recall-pages";
import type { SocialCandidate } from "./types";

export function loadSocialCandidates(): SocialCandidate[] {
  return allLinkedRecalls().map((item) => ({
    vertical: item.vertical,
    recall: item.recall,
    page: item.page,
  }));
}
