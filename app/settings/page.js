"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import {
  saveApiSettings,
  updateProfileFields,
  resetPassword,
  createOAuthPending,
  updateOAuthPending,
  watchOAuthPending,
} from "@/lib/settings-helpers";
import { priceFor, countryFlag, countryName, COUNTRIES } from "@/lib/pricing";
import { getStoredClientId, storeClientId, disconnectYouTube, fetchMyChannel } from "@/lib/youtube";

const UPLOAD_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
].join(" ");

function SettingsBody({ user, userData }) {
  const router = useRouter();
  const [clientId, setClientId] = useState("");
  const [savedId, setSavedId] = useState("");
  const [country, setCountry] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [channel, setChannel] = useState(null);
  const [pending, setPending] = useState(null);

  useEffect(() => {
    if (!user) return;
    const stored = getStoredClientId();
    const fromFb = userData?.api?.googleClientId || "";
    /* Client ID auto: localStorage → warna Firebase (users/{uid}.api) */
    const id = stored || fromFb;
    if (id) {
      setClientId(id);
      setSavedId(id);
      if (!stored && fromFb) storeClientId(fromFb);
    }
    setCountry(userData?.country || "");
    setName(userData?.displayName || "");
  }, [user, userData]);

  /* ---------- OAuth return handler (code → Firestore → bot) ---------- */
  useEffect(() => {
    if (!user) return;
    const p = new URLSearchParams(window.location.search);
    const yt = p.get("yt");
    const code = p.get("code");
    const state = p.get("state");
    const why = p.get("why");
    if (!yt) return;

    const clean = () => window.history.replaceState({}, "", "/settings");

    if (yt === "oauth" && code && state) {
      updateOAuthPending(state, {
        code,
        status: "coded",
        codeAt: Date.now(),
      })
        .then(() => {
          setMsg({
            k: "ok",
            t: "✅ Google code mil gaya! Bot (GitHub Actions) abhi refresh token exchange karega — 5 min mein channel connect ho jayega. Neeche status dekho.",
          });
        })
        .catch((e) => setMsg({ k: "err", t: "Code save fail: " + (e.message || e) }))
        .finally(clean);
    } else if (yt === "denied") {
      setMsg({ k: "err", t: "Google ne permission deny kar diya: " + (why || "") });
      clean();
    } else if (yt === "missing_client") {
      setMsg({ k: "err", t: "Client ID missing — pehle upar save karo." });
      clean();
    } else if (yt && yt !== "oauth") {
      setMsg({ k: "err", t: "OAuth issue: " + yt });
      clean();
    }
  }, [user]);

  /* ---------- live pending status ---------- */
  useEffect(() => {
    if (!user) return;
    return watchOAuthPending(user.uid, setPending);
  }, [user]);

  const price = priceFor(country || userData?.country);

  async function saveApi() {
    setMsg(null);
    setBusy(true);
    try {
      storeClientId(clientId);
      setSavedId(clientId.trim());
      try {
        await saveApiSettings(user.uid, { googleClientId: clientId.trim() });
      } catch {}
      setMsg({ k: "ok", t: "✅ Google Client ID save ho gaya (browser + Firestore)." });
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile() {
    setMsg(null);
    setBusy(true);
    try {
      await updateProfileFields(user.uid, { country, displayName: name });
      setMsg({ k: "ok", t: "✅ Profile update — pricing: " + price.display + "/mo" });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Update fail" });
    } finally {
      setBusy(false);
    }
  }

  /* ---------- GIS connect (analytics — instant, 1h token) ---------- */
  async function connectAnalytics() {
    setMsg(null);
    try {
      if (!getStoredClientId()) throw new Error("Pehle Client ID save karo.");
      const { requestYouTubeToken } = await import("@/lib/youtube");
      await requestYouTubeToken();
      const ch = await fetchMyChannel();
      setChannel(ch);
      setMsg({ k: "ok", t: `✅ Analytics connected: ${ch?.snippet?.title || "channel"}` });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Connect fail" });
    }
  }

  /* ---------- OAuth redirect connect (refresh token → bot, permanent) ---------- */
  async function connectCron() {
    setMsg(null);
    try {
      if (!savedId) throw new Error("Pehle Client ID save karo.");
      const state =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
      const redirectUri = `${window.location.origin}/api/youtube/callback`;
      await createOAuthPending(state, user.uid, redirectUri);
      const params = new URLSearchParams({
        client_id: savedId,
        redirect_uri: redirectUri,
        response_type: "code",
        access_type: "offline",
        prompt: "consent select_account",
        scope: UPLOAD_SCOPES,
        state,
      });
      window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Redirect fail" });
    }
  }

  function disconnect() {
    disconnectYouTube();
    setChannel(null);
    setMsg({ k: "ok", t: "Session YouTube access disconnect ho gaya." });
  }

  async function sendReset() {
    setMsg(null);
    try {
      await resetPassword(user.email);
      setMsg({ k: "ok", t: "✅ Password reset email bhej diya." });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Email fail" });
    }
  }

  const planActive = userData?.plan?.status === "active";
  const ytConnected = !!userData?.youtube?.refreshToken;
  const pendStatus = pending?.status;

  return (
    <>
      <div className="mb-2">
        <h1 style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 900 }}>⚙️ Settings</h1>
        <p className="muted small mt-1">Account, API, connects aur plan — sab yahan</p>
      </div>

      {msg && <div className={msg.k === "ok" ? "form-ok" : "form-err"}>{msg.t}</div>}

      {userData?.youtube?.expired && (
        <div className="form-err mb-2">
          ⚠️ <b>YouTube refresh token expire ho gaya</b> (Google testing mode = 7 din ki limit) —
          is liye auto-upload ruk gaya. <b>Permanent solution:</b> Google Cloud → OAuth consent
          screen → <b>Publish App</b> dabao (refresh token phir kabhi expire nahi hoga) → phir
          neeche <b>Re-connect Auto-Upload</b> karo.
        </div>
      )}

      <div className="grid-2">
        {/* ---------- Account ---------- */}
        <div className="card">
          <div className="row-between mb-2">
            <h3 style={{ fontWeight: 900 }}>👤 Account</h3>
            {userData?.role === "admin" && <span className="chip chip-warn">Admin</span>}
          </div>

          <div className="field">
            <label>Display name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="field">
            <label>Email</label>
            <input className="input" value={user?.email || ""} disabled style={{ opacity: 0.7 }} />
          </div>

          <div className="field">
            <label>Country — pricing isi se</label>
            <select className="select" value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name} — {priceFor(c.code).display}/mo
                </option>
              ))}
            </select>
          </div>

          <button className="btn btn-primary" onClick={saveProfile} disabled={busy}>
            Save Profile
          </button>

          <div className="divider-line" />

          <div className="row-between">
            <div>
              <div className="stat-label">Plan</div>
              <b className={planActive ? "" : "grad-text"}>
                {planActive ? "🟢 Active" : "🟡 Inactive"} · {price.display}/mo
              </b>
              <div className="muted small">
                {countryFlag(userData?.country)} {countryName(userData?.country)}
              </div>
            </div>
            {!planActive && (
              <Link href="/#pricing" className="btn btn-sm btn-ghost">
                View Plans
              </Link>
            )}
          </div>

          <div className="divider-line" />
          <button className="btn btn-ghost btn-block" onClick={sendReset}>
            🔑 Password Reset Email Bhejo
          </button>
        </div>

        {/* ---------- API & Connects ---------- */}
        <div className="card">
          <div className="row-between mb-2">
            <h3 style={{ fontWeight: 900 }}>🔌 API & YouTube</h3>
            <span className="lock-badge">🔐 Secrets: GitHub only</span>
          </div>

          <div className="field">
            <label>Google OAuth Client ID (Web application)</label>
            <input
              className="input"
              placeholder="xxxx.apps.googleusercontent.com"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              spellCheck={false}
            />
            <span className="form-note">
              Google Cloud → Credentials → Web application. Redirect:{" "}
              <span className="kbd">
                {typeof window !== "undefined" ? window.location.origin : ""}/api/youtube/callback
              </span>
            </span>
          </div>

          <button className="btn btn-primary" onClick={saveApi} disabled={busy}>
            💾 Save Client ID
          </button>

          <div className="divider-line" />

          {/* Connect 1 — analytics */}
          <div className="row-between mb-1">
            <b className="small">📊 Analytics Connect</b>
            <span className="chip chip-muted">instant · 1 hr session</span>
          </div>
          <p className="form-note mb-2">
            Dashboard ke live counts, views aur deep analytics ke liye.
          </p>
          <div className="row" style={{ gap: 8, marginBottom: 6 }}>
            <button className="btn btn-ghost btn-sm" onClick={connectAnalytics} disabled={!savedId}>
              🔗 Connect (Analytics)
            </button>
            <button className="btn btn-ghost btn-sm" onClick={disconnect}>
              Unlink session
            </button>
          </div>
          {channel && (
            <div className="row" style={{ gap: 10 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={channel.snippet?.thumbnails?.default?.url} alt="" className="avatar" />
              <div>
                <b className="small">{channel.snippet?.title}</b>
                <div className="muted small">
                  👥 {Number(channel.statistics?.subscriberCount || 0).toLocaleString()} subs ·{" "}
                  {channel.statistics?.videoCount || 0} videos
                </div>
              </div>
              <span className="chip chip-ok" style={{ marginLeft: "auto" }}>
                Linked
              </span>
            </div>
          )}

          <div className="divider-line" />

          {/* Connect 2 — cron / refresh token */}
          <div className="row-between mb-1">
            <b className="small">🤖 Auto-Upload Connect (Cron)</b>
            <span className={ytConnected ? "chip chip-ok" : "chip chip-warn"}>
              {ytConnected ? "● Connected" : "● Not connected"}
            </span>
          </div>
          <p className="form-note mb-2">
            Permanent refresh token — isi se bot schedule videos upload karega. Code aane ke baad
            GitHub bot 5 min mein exchange kar deta hai (secrets sirf GitHub pe hain).
          </p>

          {ytConnected && (
            <div className="row wrap" style={{ gap: 8, marginBottom: 8 }}>
              <span className="tag">✅ {userData?.youtube?.title || "channel"}</span>
              <span className="tag">
                connected {userData?.youtube?.connectedAt ? new Date(userData.youtube.connectedAt).toLocaleDateString() : ""}
              </span>
            </div>
          )}

          {pendStatus && ["waiting", "coded", "error"].includes(pendStatus) && (
            <div
              className={`form-${pendStatus === "error" ? "err" : "ok"}`}
              style={{ marginBottom: 10 }}
            >
              {pendStatus === "waiting" && "⏳ Google consent complete hone ka wait ho raha hai..."}
              {pendStatus === "coded" && "🔄 Code mil gaya — bot refresh token exchange karega (max 5 min). Page refresh karo."}
              {pendStatus === "error" && `❌ Exchange fail: ${pending?.error || ""}`}
            </div>
          )}

          <button
            className="btn btn-primary btn-block"
            onClick={connectCron}
            disabled={!savedId || pendStatus === "waiting" || pendStatus === "coded"}
          >
            {ytConnected ? "🔁 Re-connect Auto-Upload" : "🤖 Connect Auto-Upload (Cron)"}
          </button>

          <div className="divider-line" />

          <div className="stat-label mb-2">Bot Status (GitHub Actions)</div>
          <div className="row wrap" style={{ gap: 7 }}>
            <span className="tag">cron: */5 * * * *</span>
            <span className="tag">GOOGLE_CLIENT_ID ✓ GitHub</span>
            <span className="tag">GOOGLE_CLIENT_SECRET ✓ GitHub</span>
            <span className="tag">FIREBASE_SERVICE_ACCOUNT ✓ GitHub</span>
          </div>
          <p className="form-note mt-1">
            Vercel pe koi secret nahi — website public data use karti hai, saara private kaam bot
            (GitHub) karta hai.
          </p>

          <div className="divider-line" />
          <Link href="/cron" className="btn btn-ghost btn-block">
            ⏰ Cron Scheduler Kholein
          </Link>
        </div>
      </div>

      <div className="card mt-2" style={{ borderColor: "rgba(255,77,106,.35)" }}>
        <div className="row-between wrap" style={{ gap: 14 }}>
          <div>
            <h3 style={{ fontWeight: 900 }}>⚠️ Danger Zone</h3>
            <p className="muted small mt-1">Session khatam karo — dobara login zaroori.</p>
          </div>
          <button
            className="btn btn-danger"
            onClick={async () => {
              const { logOut } = await import("@/lib/firebase");
              await logOut();
              window.location.href = "/";
            }}
          >
            Logout Everywhere
          </button>
        </div>
      </div>
    </>
  );
}

export default function SettingsPage() {
  return (
    <AuthGate>
      {(props) => <SettingsBody {...props} />}
    </AuthGate>
  );
}
