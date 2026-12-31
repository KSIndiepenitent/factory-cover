import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { indexNowKeyFileBody, readIndexNowKey } from "@/lib/indexnow-key";

export function middleware(request: NextRequest) {
  const key = readIndexNowKey(process.env.INDEXNOW_KEY);
  if (!key) return NextResponse.next();
  if (request.nextUrl.pathname !== `/${key}.txt`) return NextResponse.next();

  return new NextResponse(indexNowKeyFileBody(key), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
