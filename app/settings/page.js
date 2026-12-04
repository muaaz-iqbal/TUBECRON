"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import {
  saveApiSettings,
  updateProfileFields,
  resetPassword,
} from "@/lib/settings-helpers";
import { priceFor, countryFlag, countryName, COUNTRIES } from "@/lib/pricing";
import { getStoredClientId, storeClientId, disconnectYouTube, fetchMyChannel } from "@/lib/youtube";

function SettingsBody({ user, userData }) {
  const [clientId, setClientId] = useState("");
  const [savedId, setSavedId] = useState("");
  const [country, setCountry] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [channel, setChannel] = useState(null);

  useEffect(() => {
    if (!user) return;
    const stored = getStoredClientId();
    setClientId(stored);
    setSavedId(stored);
    setCountry(userData?.country || "");
    setName(userData?.displayName || "");
  }, [user, userData]);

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
      setMsg({ k: "ok", t: "✅ Google Client ID save ho gaya." });
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile() {
    setMsg(null);
    setBusy(true);
    try {
      await updateProfileFields(user.uid, { country, displayName: name });
      setMsg({ k: "ok", t: "✅ Profile update ho gayi — pricing: " + price.display + "/mo" });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Update fail" });
    } finally {
      setBusy(false);
    }
  }

  async function connect() {
    setMsg(null);
    try {
      if (!getStoredClientId()) throw new Error("Pehle Client ID save karo.");
      const { requestYouTubeToken } = await import("@/lib/youtube");
      await requestYouTubeToken();
      const ch = await fetchMyChannel();
      setChannel(ch);
      setMsg({ k: "ok", t: `✅ Connected: ${ch?.snippet?.title || "channel"}` });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Connect fail" });
    }
  }

  function disconnect() {
    disconnectYouTube();
    setChannel(null);
    setMsg({ k: "ok", t: "YouTube access disconnect ho gaya." });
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

  return (
    <>
      <div className="mb-2">
        <h1 style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 900 }}>⚙️ Settings</h1>
        <p className="muted small mt-1">Account, API aur plan — sab yahan</p>
      </div>

      {msg && <div className={msg.k === "ok" ? "form-ok" : "form-err"}>{msg.t}</div>}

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
              <div className="muted small">{countryFlag(userData?.country)} {countryName(userData?.country)}</div>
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

        {/* ---------- API ---------- */}
        <div className="card">
          <div className="row-between mb-2">
            <h3 style={{ fontWeight: 900 }}>🔌 API & YouTube</h3>
            <span className="lock-badge">🔐 Server env secret</span>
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
              Google Cloud Console → Credentials → OAuth Client ID (Web). Redirect URI:{" "}
              <span className="kbd">{typeof window !== "undefined" ? window.location.origin : ""}/api/youtube/callback</span>
            </span>
          </div>

          <div className="row" style={{ gap: 10 }}>
            <button className="btn btn-primary" onClick={saveApi} disabled={busy}>
              💾 Save Client ID
            </button>
            <button className="btn btn-ghost" onClick={connect} disabled={!savedId}>
              🔗 Connect Channel
            </button>
            <button className="btn btn-ghost" onClick={disconnect}>
              Unlink
            </button>
          </div>

          <div className="divider-line" />

          <div className="stat-label mb-2">Connection status</div>
          {channel ? (
            <div className="row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={channel.snippet?.thumbnails?.default?.url} alt="" className="avatar" />
              <div>
                <b>{channel.snippet?.title}</b>
                <div className="muted small">
                  👥 {Number(channel.statistics?.subscriberCount || 0).toLocaleString()} subs ·{" "}
                  {channel.statistics?.videoCount || 0} videos
                </div>
              </div>
              <span className="chip chip-ok" style={{ marginLeft: "auto" }}>
                Linked
              </span>
            </div>
          ) : (
            <p className="muted small">
              {savedId
                ? "Client ID saved — ab 'Connect Channel' dabao."
                : "Client ID save karke channel connect karo."}
            </p>
          )}

          <div className="divider-line" />

          <div className="stat-label mb-2">Cron Bot (GitHub Actions)</div>
          <div className="row wrap" style={{ gap: 7 }}>
            <span className="tag">Schedule: */5 * * * *</span>
            <span className="tag">FIREBASE_SERVICE_ACCOUNT</span>
            <span className="tag">GOOGLE_CLIENT_ID</span>
            <span className="tag">GOOGLE_CLIENT_SECRET</span>
          </div>
          <p className="form-note mt-1">
            Bot sirf tab upload karega jab user ka YouTube refresh token Firestore mein maujood ho aur
            plan status active ho.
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
            <p className="muted small mt-1">Account session khatam karo — dobara login zaroori.</p>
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
