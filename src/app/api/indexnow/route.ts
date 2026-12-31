import { NextResponse } from "next/server";
import {
  bearerToken,
  indexNowKey,
  indexNowSubmitSecret,
  secretsMatch,
  submitSitemapToIndexNow,
} from "@/lib/indexnow";
import { resolveSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function providedSecret(request: Request): string {
  return (
    bearerToken(request.headers.get("authorization")) ||
    (request.headers.get("x-indexnow-secret") || "").trim()
  );
}

export async function POST(request: Request) {
  const expected = indexNowSubmitSecret();
  if (!expected) {
    return NextResponse.json(
      { error: "INDEXNOW_SUBMIT_SECRET is not set, so this route is disabled." },
      { status: 503 },
    );
  }
  if (!secretsMatch(providedSecret(request), expected)) {
    return unauthorized();
  }
  if (!indexNowKey()) {
    return NextResponse.json(
      { error: "INDEXNOW_KEY is missing or invalid." },
      { status: 503 },
    );
  }

  const site = await resolveSiteUrl();
  if (!site) {
    return NextResponse.json({ error: "Could not resolve the site URL." }, { status: 500 });
  }

  try {
    const result = await submitSitemapToIndexNow(site);
    const ok = result.batches.length > 0 && result.batches.every((batch) => batch.ok);
    return NextResponse.json(result, { status: ok ? 200 : 502 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "IndexNow submission failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
