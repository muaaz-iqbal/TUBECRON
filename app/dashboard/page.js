"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import Counter from "@/components/Counter";
import { fetchChannelStats, fetchMyVideos, getStoredClientId, requestYouTubeToken } from "@/lib/youtube";
import { formatNumber, formatDate } from "@/lib/format";
import { priceFor, countryFlag, countryName } from "@/lib/pricing";

function ChannelConnect({ onConnected }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function connect() {
    setErr("");
    setBusy(true);
    try {
      if (!getStoredClientId()) {
        throw new Error("Pehle Settings mein Google Client ID save karo.");
      }
      await requestYouTubeToken();
      onConnected();
    } catch (e) {
      setErr(e.message || "Connection fail hua");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="empty">
      <div className="em">📡</div>
      <h3>YouTube channel connect karo</h3>
      <p>
        Live subscriber count, videos aur analytics dekhne ke liye apna channel authorize karo.
        Client ID Settings mein save karna hoga.
      </p>
      {err && <div className="form-err" style={{ maxWidth: 420, margin: "0 auto 14px" }}>{err}</div>}
      <div className="row" style={{ justifyContent: "center" }}>
        <button className="btn btn-primary" onClick={connect} disabled={busy}>
          {busy ? "Popup khul raha hai..." : "🔗 Connect YouTube Channel"}
        </button>
        <Link href="/settings" className="btn btn-ghost">
          ⚙️ Settings
        </Link>
      </div>
    </div>
  );
}

function DashboardBody({ user, userData }) {
  const [stats, setStats] = useState(null);
  const [videos, setVideos] = useState([]);
  const [err, setErr] = useState("");
  const [lastSync, setLastSync] = useState(null);
  const [tick, setTick] = useState(0);
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const s = await fetchChannelStats();
      setStats(s);
      setErr("");
      setLastSync(new Date());
      const v = await fetchMyVideos(6);
      setVideos(v);
    } catch (e) {
      setErr(e.message || "Load fail hua");
    }
  }, []);

  // live refresh — har 30 second
  useEffect(() => {
    load();
    timer.current = setInterval(() => {
      setTick((t) => t + 1);
      load();
    }, 30000);
    return () => clearInterval(timer.current);
  }, [load]);

  const price = priceFor(userData?.country);
  const plan = userData?.plan?.status || "inactive";
  const planChip =
    plan === "active" ? (
      <span className="chip chip-ok">● Plan Active</span>
    ) : plan === "trial" ? (
      <span className="chip chip-info">● Trial</span>
    ) : (
      <span className="chip chip-warn">● Plan Inactive — Admin activation pending</span>
    );

  return (
    <>
      {/* header row */}
      <div className="row-between wrap mb-2" style={{ gap: 14 }}>
        <div>
          <h1 style={{ fontSize: "clamp(24px,4vw,34px)", fontWeight: 900 }}>
            Assalam-o-Alaikum, {userData?.displayName?.split(" ")[0] || "Creator"} 👋
          </h1>
          <p className="muted small mt-1">
            {countryFlag(userData?.country)} {countryName(userData?.country)} · {price.display}/month · {planChip}
          </p>
        </div>
        <div className="row">
          {lastSync && (
            <span className="muted small">
              <span className="live-dot" style={{ marginRight: 6 }} />
              Live · {lastSync.toLocaleTimeString()}
            </span>
          )}
          <button className="btn btn-sm btn-ghost" onClick={load}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {err && <div className="form-err">{err} — agar authorized nahi ho to neeche connect karo.</div>}

      {!stats ? (
        <ChannelConnect onConnected={load} />
      ) : (
        <>
          {/* channel card */}
          <div className="card card-hot row wrap" style={{ gap: 18, marginBottom: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stats.thumbnail} alt="" style={{ width: 78, height: 78, borderRadius: "50%", border: "3px solid rgba(255,255,255,.2)" }} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <h2 style={{ fontSize: 22, fontWeight: 900 }}>{stats.title}</h2>
              <p className="muted small mt-1">Connected · auto-refreshing every 30s</p>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <span className="chip chip-hot">Live</span>
              <Link href="/videos" className="btn btn-sm btn-primary">
                View Videos →
              </Link>
            </div>
          </div>

          {/* stat cards */}
          <div className="grid-4">
            <div className="card stat card-3d">
              <div className="row-between">
                <div className="stat-icon">👥</div>
                <span className="live-dot" />
              </div>
              <div className="stat-value">
                <Counter to={stats.subscriberCount} />
              </div>
              <div className="stat-label">Subscribers (live)</div>
            </div>

            <div className="card stat card-3d">
              <div className="row-between">
                <div className="stat-icon">▶️</div>
              </div>
              <div className="stat-value">
                <Counter to={stats.videoCount} />
              </div>
              <div className="stat-label">Total Videos</div>
            </div>

            <div className="card stat card-3d">
              <div className="row-between">
                <div className="stat-icon">👁️</div>
              </div>
              <div className="stat-value">
                <Counter to={stats.viewCount} />
              </div>
              <div className="stat-label">Total Views</div>
            </div>

            <div className="card stat card-3d">
              <div className="row-between">
                <div className="stat-icon">📅</div>
              </div>
              <div className="stat-value">
                <Counter to={userData?.createdAt ? 1 : 0} />
              </div>
              <div className="stat-label">Joined TubeCron</div>
            </div>
          </div>

          {/* quick actions */}
          <div className="grid-3 mt-3">
            <Link href="/cron" className="card card-3d feature">
              <div className="feature-icon">⏰</div>
              <h3>Naya Cron Schedule</h3>
              <p>Video ka time set karo — bot publish kar dega.</p>
            </Link>
            <Link href="/videos" className="card card-3d feature">
              <div className="feature-icon">🎬</div>
              <h3>Video Library</h3>
              <p>Har video ka detailed view, views aur likes.</p>
            </Link>
            <Link href="/settings" className="card card-3d feature">
              <div className="feature-icon">⚙️</div>
              <h3>API Settings</h3>
              <p>Google Client ID, account aur plan manage karo.</p>
            </Link>
          </div>

          {/* recent videos */}
          <div className="row-between mt-4 mb-2">
            <h2 style={{ fontSize: 20, fontWeight: 900 }}>Recent Videos</h2>
            <Link href="/videos" className="link-red small">Sab dekho →</Link>
          </div>
          {videos.length === 0 ? (
            <div className="empty">
              <div className="em">🎞️</div>
              <h3>Koi video nahi mili</h3>
              <p>Channel par koi video public nahi ya API ko time lage sakta hai.</p>
            </div>
          ) : (
            <div className="grid-3">
              {videos.map((v) => (
                <Link key={v.id} href={`/video/${v.id}`} className="card vid-card">
                  <div className="vid-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.snippet?.thumbnails?.medium?.url} alt="" loading="lazy" />
                  </div>
                  <div className="vid-body">
                    <h4>{v.snippet?.title}</h4>
                    <div className="vid-meta">
                      <span>👁 {formatNumber(v.statistics?.viewCount)}</span>
                      <span>👍 {formatNumber(v.statistics?.likeCount)}</span>
                      <span>{formatDate(v.snippet?.publishedAt)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function DashboardPage() {
  return (
    <AuthGate>
      {(props) => <DashboardBody {...props} />}
    </AuthGate>
  );
}
