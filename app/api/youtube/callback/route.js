import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * STATELESS callback — koi secret nahi.
 * Google se code aata hai → hum sirf site pe wapas bhej dete hain →
 * client SDK code ko Firestore oauthPending doc mein likhta hai →
 * GitHub Actions bot code→refresh_token exchange karta hai (secrets sirf GitHub pe).
 *
 * GET /api/youtube/callback?code=...&state=...
 */
export async function GET(req) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  const dest = new URL("/settings", url.origin);
  if (code && state && /^[A-Za-z0-9_-]{8,128}$/.test(state)) {
    dest.searchParams.set("yt", "oauth");
    dest.searchParams.set("code", code);
    dest.searchParams.set("state", state);
  } else if (error) {
    dest.searchParams.set("yt", "denied");
    dest.searchParams.set("why", error);
  } else {
    dest.searchParams.set("yt", "bad_callback");
  }
  return NextResponse.redirect(dest);
}
