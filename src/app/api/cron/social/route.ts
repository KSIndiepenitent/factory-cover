import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { cronSecret } from "@/lib/social/config";
import { runSocialPoster } from "@/lib/social/run";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(header: string | null): boolean {
  const secret = cronSecret();
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}

export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return NextResponse.json({ error: "Social cron runs on Production only." }, { status: 403 });
  }
  try {
    const result = await runSocialPoster();
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Social poster failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
