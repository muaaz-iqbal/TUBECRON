import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/youtube.analytics.readonly",
].join(" ");

/**
 * STATELESS — koi secret nahi chahiye.
 * Client pehle Firestore mein oauthPending/{state} bana leta hai (apne auth se),
 * phir yahan se Google consent pe bhejta hai. Code exchange BOT karega (GitHub secrets).
 *
 * GET /api/youtube/auth?state=<uuid>&clientId=<public-client-id>
 */
export async function GET(req) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state") || "";
  const clientId = url.searchParams.get("clientId") || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  if (!/^[A-Za-z0-9_-]{8,128}$/.test(state)) {
    return NextResponse.redirect(new URL("/settings?yt=bad_state", req.url));
  }
  if (!clientId) {
    return NextResponse.redirect(new URL("/settings?yt=missing_client", req.url));
  }

  const redirectUri = `${url.origin}/api/youtube/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent select_account",
    scope: SCOPES,
    state,
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
