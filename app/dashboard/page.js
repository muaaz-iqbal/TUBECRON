"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import Counter from "@/components/Counter";
import {
  fetchChannelStats,
  fetchMyVideos,
  fetchAnalyticsTotals,
  fetchDailyStats,
  getStoredClientId,
  storeClientId,
  requestYouTubeToken,
  hasValidToken,
} from "@/lib/youtube";
import { saveYtCache } from "@/lib/firebase";
import { formatNumber, formatDate } from "@/lib/format";
import { priceFor, countryFlag, countryName } from "@/lib/pricing";

function ChannelConnect({ onConnected }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function connect() {
    setErr("");
    setBusy(true);
    try {
      if (!getStoredClientId()) throw new Error("Pehle Settings mein Google Client ID save karo.");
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
      <p>Live subscriber count, videos aur deep analytics dekhne ke liye authorize karo.</p>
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

function BarChart({ daily }) {
  if (!daily?.length) return null;
  const max = Math.max(...daily.map((d) => d.views), 1);
  return (
    <div className="chart">
      {daily.map((d, i) => {
        const label = d.date.slice(5); // MM-DD
        return (
          <div className="chart-col" key={d.date}>
            <div className="chart-val">{d.views > 0 ? formatNumber(d.views) : ""}</div>
            <div
              className="chart-bar"
              style={{
                height: `${Math.max(5, (d.views / max) * 100)}%`,
                animationDelay: `${i * 0.05}s`,
              }}
              title={`${d.date}: ${d.views} views · +${d.subs} subs`}
            />
            <div className="chart-lbl">{label}</div>
          </div>
        );
      })}
    </div>
  );
}

function AnalyticsPanel({ enabled, initial, onSave, refreshKey }) {
  const [totals, setTotals] = useState(initial?.totals || null);
  const [daily, setDaily] = useState(initial?.daily || []);
  const [state, setState] = useState(initial?.totals ? "ok" : "loading");

  useEffect(() => {
    if (initial?.totals && !totals) {
      setTotals(initial.totals);
      setDaily(initial.daily || []);
      setState("ok");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  useEffect(() => {
    if (!enabled) return;
    if (!hasValidToken()) {
      /* token nahi → popup mat karo; cache dikhao warna hint do */
      setState(totals ? "ok" : "needs");
      return;
    }
    let alive = true;
    setState(totals ? "ok" : "loading");
    (async () => {
      try {
        const [t, d] = await Promise.all([
          fetchAnalyticsTotals(28),
          fetchDailyStats(14),
        ]);
        if (!alive) return;
        setTotals(t);
        setDaily(d);
        setState("ok");
        onSave?.({ totals: t, daily: d });
      } catch (e) {
        if (!alive) return;
        if (totals) return; // cache hai → chupchaap cache dikhao
        setState(e.message === "ANALYTICS_DISABLED" ? "disabled" : "error");
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, refreshKey]);

  if (!enabled) return null;

  if (state === "needs") {
    return (
      <div className="card mt-2">
        <div className="row wrap" style={{ gap: 12 }}>
          <span className="chip chip-info">📊 Analytics</span>
          <p className="muted small" style={{ flex: 1, minWidth: 240 }}>
            Deep analytics (28-day totals + daily chart) dikhane ke liye <b>Refresh</b> dabao —
            pehle grant ho chuka hai to bina popup ke aa jayega.
          </p>
        </div>
      </div>
    );
  }

  if (state === "loading" || state === "idle") {
    return (
      <div className="grid-4 mt-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card skeleton" style={{ height: 120 }} />
        ))}
      </div>
    );
  }

  if (state === "disabled") {
    return (
      <div className="card mt-2">
        <div className="row wrap" style={{ gap: 12 }}>
          <span className="chip chip-warn">Analytics API off</span>
          <p className="muted small" style={{ flex: 1, minWidth: 240 }}>
            Deep analytics ke liye Google Cloud Console → APIs & Library →{" "}
            <b>YouTube Analytics API</b> → Enable karo, phir Refresh dabao.
          </p>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="card mt-2">
        <span className="chip chip-err">Analytics error</span>
        <p className="muted small mt-1">Retry ke liye Refresh dabao — ya Client ID scopes allow ho.</p>
      </div>
    );
  }

  const hrs = Math.round((totals?.minutesWatched || 0) / 60);
  const avg = Number(totals?.avgViewDuration || 0);
  const avgTxt = `${Math.floor(avg / 60)}:${String(Math.round(avg % 60)).padStart(2, "0")}`;

  return (
    <>
      <div className="row-between mt-4 mb-2">
        <h2 style={{ fontSize: 20, fontWeight: 900 }}>
          📊 Deep Analytics <span className="muted small">· last 28 days</span>
        </h2>
        <span className="chip chip-info">YouTube Analytics API</span>
      </div>

      <div className="grid-4">
        <div className="card stat card-3d card-shine">
          <div className="stat-icon">👁️</div>
          <div className="stat-value">
            <Counter to={totals?.views || 0} />
          </div>
          <div className="stat-label">Views (28d)</div>
        </div>
        <div className="card stat card-3d card-shine">
          <div className="stat-icon">⏱️</div>
          <div className="stat-value">
            <Counter to={hrs} suffix="h" />
          </div>
          <div className="stat-label">Watch Time</div>
        </div>
        <div className="card stat card-3d card-shine">
          <div className="stat-icon">🎬</div>
          <div className="stat-value" style={{ fontSize: 28 }}>{avgTxt}</div>
          <div className="stat-label">Avg View Duration</div>
        </div>
        <div className="card stat card-3d card-shine">
          <div className="stat-icon">📈</div>
          <div className="stat-value" style={{ color: "var(--ok)" }}>
            +<Counter to={totals?.subsGained || 0} />
          </div>
          <div className="stat-label">Subs Gained</div>
        </div>
      </div>

      {daily.length > 0 && (
        <div className="card mt-2">
          <div className="row-between mb-2">
            <h3 style={{ fontSize: 16, fontWeight: 900 }}>Daily Views — last 14 days</h3>
            <span className="muted small">hover pe detail</span>
          </div>
          <BarChart daily={daily} />
        </div>
      )}
    </>
  );
}

function TopVideos({ videos }) {
  const top = [...videos]
    .sort((a, b) => Number(b.statistics?.viewCount || 0) - Number(a.statistics?.viewCount || 0))
    .slice(0, 5);
  if (!top.length) return null;
  const max = Number(top[0].statistics?.viewCount || 1);

  return (
    <div className="card mt-2">
      <div className="row-between mb-2">
        <h3 style={{ fontSize: 16, fontWeight: 900 }}>🏆 Top Videos</h3>
        <Link href="/videos" className="link-red small">
          Sab dekho →
        </Link>
      </div>
      <div className="top-list">
        {top.map((v, i) => {
          const views = Number(v.statistics?.viewCount || 0);
          return (
            <Link href={`/video/${v.id}`} key={v.id} className="top-row">
              <span className="rank">{i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.snippet?.thumbnails?.default?.url} alt="" className="top-thumb" />
              <div className="top-info">
                <div className="top-title">{v.snippet?.title}</div>
                <div className="top-bar">
                  <div className="top-bar-fill" style={{ width: `${Math.max(6, (views / max) * 100)}%` }} />
                </div>
              </div>
              <span className="top-views">👁 {formatNumber(views)}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function DashboardBody({ user, userData }) {
  const [stats, setStats] = useState(null);
  const [videos, setVideos] = useState([]);
  const [err, setErr] = useState("");
  const [lastSync, setLastSync] = useState(null);
  const [cacheChecked, setCacheChecked] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const timer = useRef(null);
  const autoTried = useRef(false);
  const hydratedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const s = await fetchChannelStats();
      setStats(s);
      setErr("");
      setLastSync(new Date());
      const v = await fetchMyVideos(50);
      setVideos(v);
      /* Firebase me save — agli baar bina popup ke turant dikhega */
      saveYtCache(user?.uid, {
        ytStats: s,
        ytVideos: v.slice(0, 30),
        ytFetchedAt: Date.now(),
      });
    } catch (e) {
      setErr(e.message || "Load fail hua");
    }
  }, [user?.uid]);

  /* Firebase se: client ID auto + cache-first data + ek dafa silent auto-connect */
  useEffect(() => {
    if (!userData) return;

    const fbId = userData.api?.googleClientId || "";
    if (fbId && !getStoredClientId()) storeClientId(fbId);

    /* pehli baar: Firebase ka cache turant dikhao (bina Google popup) */
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      if (userData.ytStats) {
        setStats(userData.ytStats);
        setVideos(userData.ytVideos || []);
        if (userData.ytFetchedAt) setLastSync(new Date(userData.ytFetchedAt));
      }
      setCacheChecked(true);
    }

    if (!autoTried.current) {
      autoTried.current = true;
      (async () => {
        if (hasValidToken()) {
          load();
          return;
        }
        /* pehle connect ho chuka = silent auth (bina popup) */
        if (userData.ytFetchedAt || userData.youtube?.refreshToken) {
          try {
            await requestYouTubeToken();
            load();
          } catch {
            /* popup block/cancel — Firebase cache hi dikhta rahega */
          }
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userData]);

  useEffect(() => {
    timer.current = setInterval(() => {
      if (hasValidToken()) load();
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
      <span className="chip chip-warn">● Inactive — admin activation pending</span>
    );

  return (
    <>
      <div className="row-between wrap mb-2" style={{ gap: 14 }}>
        <div>
          <h1 className="grad-text" style={{ fontSize: "clamp(24px,4vw,34px)", fontWeight: 900 }}>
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
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => {
              setRefreshKey((k) => k + 1);
              load();
            }}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {err && <div className="form-err">{err} — agar authorized nahi ho to neeche connect karo.</div>}

      {userData?.youtube?.expired && (
        <div className="form-err mb-2">
          ⚠️ Auto-upload ruk gaya — <b>refresh token expire</b> ho gaya (7-din testing limit).{" "}
          <Link href="/settings" className="link-red">
            Settings → Re-connect Auto-Upload
          </Link>{" "}
          karo aur Google Cloud mein app ko <b>Publish</b> karo (permanent token ke liye).
        </div>
      )}

      {!stats && !cacheChecked ? (
        <div className="grid-4 mb-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card skeleton" style={{ height: 110 }} />
          ))}
        </div>
      ) : !stats ? (
        <ChannelConnect onConnected={load} />
      ) : (
        <>
          {/* channel card */}
          <div className="card card-hot row wrap card-shine" style={{ gap: 18, marginBottom: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stats.thumbnail}
              alt=""
              style={{
                width: 78,
                height: 78,
                borderRadius: "50%",
                border: "3px solid rgba(255,255,255,.2)",
                boxShadow: "0 0 0 4px rgba(255,45,45,.25)",
              }}
            />
            <div style={{ flex: 1, minWidth: 200 }}>
              <h2 style={{ fontSize: 22, fontWeight: 900 }}>{stats.title}</h2>
              <p className="muted small mt-1">Connected · auto-refreshing every 30s</p>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <span className="chip chip-hot">● Live</span>
              <Link href="/videos" className="btn btn-sm btn-primary">
                View Videos →
              </Link>
            </div>
          </div>

          {/* core stat cards */}
          <div className="grid-4">
            <div className="card stat card-3d card-shine">
              <div className="row-between">
                <div className="stat-icon">👥</div>
                <span className="live-dot" />
              </div>
              <div className="stat-value">
                <Counter to={stats.subscriberCount} />
              </div>
              <div className="stat-label">Subscribers (live)</div>
            </div>
            <div className="card stat card-3d card-shine">
              <div className="stat-icon">▶️</div>
              <div className="stat-value">
                <Counter to={stats.videoCount} />
              </div>
              <div className="stat-label">Total Videos</div>
            </div>
            <div className="card stat card-3d card-shine">
              <div className="stat-icon">👁️</div>
              <div className="stat-value">
                <Counter to={stats.viewCount} />
              </div>
              <div className="stat-label">Lifetime Views</div>
            </div>
            <div className="card stat card-3d card-shine">
              <div className="stat-icon">📊</div>
              <div className="stat-value">
                <Counter to={videos.length} />
              </div>
              <div className="stat-label">Loaded Videos</div>
            </div>
          </div>

          {/* deep analytics */}
          <AnalyticsPanel
            enabled={true}
            refreshKey={refreshKey}
            initial={{
              totals: userData?.ytTotals || null,
              daily: userData?.ytDaily || [],
            }}
            onSave={(p) =>
              saveYtCache(user?.uid, {
                ytTotals: p.totals,
                ytDaily: p.daily,
                ytAnalyticsAt: Date.now(),
              })
            }
          />

          {/* top videos */}
          <TopVideos videos={videos} />

          {/* quick actions */}
          <div className="grid-3 mt-3">
            <Link href="/cron" className="card card-3d feature card-shine">
              <div className="feature-icon">⏰</div>
              <h3>Naya Cron Schedule</h3>
              <p>Video ka time set karo — bot publish kar dega.</p>
            </Link>
            <Link href="/videos" className="card card-3d feature card-shine">
              <div className="feature-icon">🎬</div>
              <h3>Video Library</h3>
              <p>Har video ka detailed view, views aur likes.</p>
            </Link>
            <Link href="/settings" className="card card-3d feature card-shine">
              <div className="feature-icon">⚙️</div>
              <h3>API Settings</h3>
              <p>Google Client ID, auto-upload connect aur plan.</p>
            </Link>
          </div>

          {/* recent videos */}
          <div className="row-between mt-4 mb-2">
            <h2 style={{ fontSize: 20, fontWeight: 900 }}>Recent Videos</h2>
            <Link href="/videos" className="link-red small">
              Sab dekho →
            </Link>
          </div>
          {videos.length === 0 ? (
            <div className="empty">
              <div className="em">🎞️</div>
              <h3>Koi video nahi mili</h3>
              <p>Channel par koi public video nahi ya API ko time lage sakta hai.</p>
            </div>
          ) : (
            <div className="grid-3">
              {videos.slice(0, 6).map((v) => (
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
