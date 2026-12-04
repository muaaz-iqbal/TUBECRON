import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminAuth } from "@/lib/server/firebaseAdmin";

export const dynamic = "force-dynamic";

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
].join(" ");

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", process.env.YT_STATE_SECRET || process.env.GOOGLE_CLIENT_SECRET || "tubecron")
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

/** GET /api/youtube/auth?t=<firebase-id-token> → Google consent pe redirect */
export async function GET(req) {
  try {
    const url = new URL(req.url);
    const idToken = url.searchParams.get("t");
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      return NextResponse.redirect(new URL("/settings?yt=missing_client", req.url));
    }
    if (!idToken) {
      return NextResponse.redirect(new URL("/settings?yt=no_token", req.url));
    }

    const decoded = await adminAuth().verifyIdToken(idToken);
    const state = sign({ uid: decoded.uid, exp: Date.now() + 10 * 60 * 1000 });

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
  } catch (e) {
    return NextResponse.redirect(new URL("/settings?yt=auth_error", req.url));
  }
}
