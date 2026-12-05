/* ============================================================
   TubeCron Bot — GitHub Actions se har 5 minute chalta hai
   Firestore ke due jobs uthata hai → video download →
   YouTube Data API se upload → status update
   ============================================================ */
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
initializeApp({ credential: cert(sa), projectId: sa.project_id });
const db = getFirestore();

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const MAX_PER_RUN = Number(process.env.MAX_PER_RUN || 6);
const CHUNK = 8 * 1024 * 1024;

function log(...a) {
  console.log("[TubeCron]", ...a);
}

async function getAccessToken(refreshToken) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`token refresh failed: ${data.error || res.status}`);
  return data.access_token;
}

/** Google Drive share link → direct download URL */
function driveDirect(url) {
  const m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (!m) return url;
  return `https://drive.google.com/uc?export=download&id=${m[1]}`;
}

async function downloadToFile(url, ext = ".mp4") {
  const tmp = path.join(os.tmpdir(), `tc_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`);
  let finalUrl = url;
  if (url.includes("drive.google.com")) finalUrl = driveDirect(url);
  const res = await fetch(finalUrl, { redirect: "follow" });
  if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") || 0);
  if (len && len > 12 * 1024 * 1024 * 1024) throw new Error("file > 12GB");
  const buf = Buffer.from(await res.arrayBuffer());
  await fsp.writeFile(tmp, buf);
  return { tmp, size: buf.length };
}

async function uploadToYouTube({ accessToken, meta, filePath, size }) {
  const init = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Upload-Content-Type": "video/mp4",
        "X-Upload-Content-Length": String(size),
      },
      body: JSON.stringify(meta),
    }
  );
  if (!init.ok) {
    const t = await init.text().catch(() => "");
    throw new Error(`resumable init ${init.status}: ${t.slice(0, 300)}`);
  }
  const location = init.headers.get("location");
  if (!location) throw new Error("no upload session URL");

  const fh = await fsp.open(filePath, "r");
  try {
    let start = 0;
    while (start < size) {
      const end = Math.min(start + CHUNK, size) - 1;
      const len = end - start + 1;
      const buf = Buffer.alloc(len);
      const { bytesRead } = await fh.read(buf, 0, len, start);
      const chunk = buf.subarray(0, bytesRead);

      let attempt = 0;
      for (;;) {
        attempt++;
        const put = await fetch(location, {
          method: "PUT",
          headers: {
            "Content-Range": `bytes ${start}-${start + chunk.length - 1}/${size}`,
            "Content-Length": String(chunk.length),
          },
          body: chunk,
        });
        if (put.status === 308) {
          const range = put.headers.get("range") || "";
          const m = range.match(/bytes=\d+-(\d+)/);
          start = m ? Number(m[1]) + 1 : start + chunk.length;
          break;
        }
        if (put.status === 200 || put.status === 201) {
          const body = await put.json().catch(() => ({}));
          return body.id || null;
        }
        if (attempt >= 3) throw new Error(`chunk PUT ${put.status}`);
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
    return null;
  } finally {
    await fh.close();
  }
}

async function setThumbnail(accessToken, videoId, thumbUrl) {
  const res = await fetch(thumbUrl);
  if (!res.ok) return false;
  const type = res.headers.get("content-type") || "image/jpeg";
  const buf = Buffer.from(await res.arrayBuffer());
  const put = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails?videoId=${videoId}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": type },
      body: buf,
    }
  );
  return put.ok;
}

async function processJob(doc) {
  const job = doc.data();
  const id = doc.id;
  log("processing", id, "→", job.title);

  const userSnap = await db.doc(`users/${job.uid}`).get();
  const user = userSnap.exists ? userSnap.data() : null;
  if (!user) throw new Error("user not found");

  if (user.plan?.status !== "active" && user.role !== "admin") {
    throw new Error("plan inactive — admin activation required");
  }
  const rt = user.youtube?.refreshToken;
  if (!rt) throw new Error("YouTube refresh token missing — user connect kare");

  const accessToken = await getAccessToken(rt);

  // download video
  const src = job.sourceUrl;
  if (!src) throw new Error("sourceUrl missing");
  const { tmp, size } = await downloadToFile(src);
  try {
    const publishAtISO = new Date(job.publishAt).toISOString();
    const status = {
      privacyStatus: job.privacy || "public",
      selfDeclaredMadeForKids: !!job.madeForKids,
      embeddable: true,
      license: "youtube",
    };
    // agar abhi tak time nahi hua (early run) to native publishAt laga do
    if (job.publishAt > Date.now() + 90 * 1000) {
      status.privacyStatus = "private";
      status.publishAt = publishAtISO;
    }

    const meta = {
      snippet: {
        title: String(job.title || "").slice(0, 100),
        description: String(job.description || "").slice(0, 5000),
        tags: (job.tags || []).slice(0, 30),
        categoryId: job.categoryId || "22",
      },
      status,
    };

    const videoId = await uploadToYouTube({ accessToken, meta, filePath: tmp, size });
    if (!videoId) throw new Error("upload finished without video id");

    if (job.thumbUrl) {
      try {
        await setThumbnail(accessToken, videoId, job.thumbUrl);
      } catch (e) {
        log("thumbnail warn:", e.message);
      }
    }

    await doc.ref.update({
      status: "uploaded",
      videoId,
      videoUrl: `https://youtu.be/${videoId}`,
      processedAt: Date.now(),
      error: null,
    });
    log("✅ uploaded", id, videoId);
  } finally {
    await fsp.unlink(tmp).catch(() => {});
  }
}

/** OAuth codes exchange — Vercel pe koi secret nahi, sab yahan (GitHub secrets) */
async function handleOAuthCodes() {
  const snap = await db
    .collection("oauthPending")
    .where("status", "==", "coded")
    .limit(10)
    .get();
  if (snap.empty) return;
  log(`exchanging ${snap.size} OAuth code(s)...`);

  for (const d of snap.docs) {
    const { code, uid, redirectUri } = d.data();
    try {
      const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          redirect_uri: redirectUri || "https://tubecron.vercel.app/api/youtube/callback",
          grant_type: "authorization_code",
        }),
      });
      const tokens = await res.json();
      if (!tokens.refresh_token) throw new Error(`no refresh_token: ${tokens.error || res.status}`);

      let channel = null;
      try {
        const chRes = await fetch(
          "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
          { headers: { Authorization: `Bearer ${tokens.access_token}` } }
        );
        const chData = await chRes.json();
        channel = chData.items?.[0] || null;
      } catch {}

      await db
        .doc(`users/${uid}`)
        .set(
          {
            youtube: {
              refreshToken: tokens.refresh_token,
              channelId: channel?.id || null,
              title: channel?.snippet?.title || null,
              thumbnail: channel?.snippet?.thumbnails?.default?.url || null,
              subscriberCount: Number(channel?.statistics?.subscriberCount || 0),
              connectedAt: Date.now(),
              expired: false,
            },
            updatedAt: Date.now(),
          },
          { merge: true }
        );

      await d.ref.update({ status: "done", exchangedAt: Date.now(), code: null });
      log(`✅ OAuth connected for user ${uid} → ${channel?.snippet?.title || "?"}`);
    } catch (e) {
      await d.ref.update({
        status: "error",
        error: String(e.message || e).slice(0, 300),
        erroredAt: Date.now(),
      });
      log("❌ oauth exchange failed:", e.message);
    }
  }
}

/** Purane waiting codes expire karo (15 min) */
async function expireOldCodes() {
  const snap = await db
    .collection("oauthPending")
    .where("status", "==", "waiting")
    .limit(50)
    .get();
  const now = Date.now();
  for (const d of snap.docs) {
    if (Number(d.data().expiresAt || 0) < now) {
      await d.ref.update({ status: "expired" });
    }
  }
}

async function main() {
  if (!CLIENT_ID || !CLIENT_SECRET) throw new Error("GOOGLE_CLIENT_ID/SECRET missing");

  await handleOAuthCodes();
  await expireOldCodes();

  log("scanning due jobs...");

  const snap = await db
    .collection("jobs")
    .where("status", "==", "pending")
    .limit(50)
    .get();

  const now = Date.now();
  const due = snap.docs.filter((d) => Number(d.data().publishAt || 0) <= now);
  log(`${snap.size} pending, ${due.length} due`);

  let ok = 0,
    fail = 0;
  for (const doc of due.slice(0, MAX_PER_RUN)) {
    try {
      await doc.ref.update({ status: "processing", startedAt: Date.now() });
      await processJob(doc);
      ok++;
    } catch (e) {
      fail++;
      const job = doc.data();
      const retries = Number(job.retries || 0) + 1;

      /* Refresh token expire ho gaya → user doc pe flag + friendly error */
      const tokenDead = /invalid_grant|token refresh failed/i.test(String(e.message));
      if (tokenDead && job.uid) {
        try {
          await db
            .doc(`users/${job.uid}`)
            .set(
              { youtube: { expired: true, expiredAt: Date.now() }, updatedAt: Date.now() },
              { merge: true }
            );
        } catch {}
      }
      const errMsg = tokenDead
        ? "YouTube refresh token EXPIRED (7-din testing limit) — user: Settings → Re-connect, aur OAuth app ko Google Cloud me PUBLISH karo"
        : String(e.message || e).slice(0, 500);

      const permanent =
        tokenDead ||
        /plan inactive|refresh token missing|sourceUrl missing|user not found/.test(e.message);
      const finalFail = permanent || retries >= 3;
      await doc.ref.update({
        status: finalFail ? "failed" : "pending",
        retries,
        error: errMsg,
        lastAttemptAt: Date.now(),
      });
      log("❌", doc.id, e.message, finalFail ? "(final)" : `(retry ${retries}/3)`);
    }
  }
  log(`done: ${ok} ok, ${fail} failed`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
