import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminDb } from "@/lib/server/firebaseAdmin";

export const dynamic = "force-dynamic";

function verifyState(state) {
  if (!state || !state.includes(".")) return null;
  const [body, sig] = state.split(".");
  const expect = crypto
    .createHmac("sha256", process.env.YT_STATE_SECRET || process.env.GOOGLE_CLIENT_SECRET || "tubecron")
    .update(body)
    .digest("base64url");
  if (sig !== expect) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload.uid || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/** GET /api/youtube/callback?code=...&state=... */
export async function GET(req) {
  const url = new URL(req.url);
  const fail = (why) =>
    NextResponse.redirect(new URL(`/settings?yt=fail&why=${encodeURIComponent(why)}`, req.url));

  try {
    const code = url.searchParams.get("code");
    const payload = verifyState(url.searchParams.get("state"));
    if (!code || !payload) return fail("bad_state");

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) return fail("missing_secret");

    const redirectUri = `${url.origin}/api/youtube/callback`;
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await res.json();
    if (!tokens.refresh_token) return fail("no_refresh_token");

    // channel info
    let channel = null;
    try {
      const chRes = await fetch(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
        { headers: { Authorization: `Bearer ${tokens.access_token}` } }
      );
      const chData = await chRes.json();
      channel = chData.items?.[0] || null;
    } catch {}

    await adminDb()
      .doc(`users/${payload.uid}`)
      .set(
        {
          youtube: {
            refreshToken: tokens.refresh_token,
            channelId: channel?.id || null,
            title: channel?.snippet?.title || null,
            thumbnail: channel?.snippet?.thumbnails?.default?.url || null,
            subscriberCount: Number(channel?.statistics?.subscriberCount || 0),
            connectedAt: Date.now(),
          },
          updatedAt: Date.now(),
        },
        { merge: true }
      );

    return NextResponse.redirect(new URL("/settings?yt=connected", req.url));
  } catch (e) {
    return fail("server_error");
  }
}
