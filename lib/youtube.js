/* YouTube Data API v3 + YouTube Analytics API — client side (GIS token flow) */

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/youtube.force-ssl",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
].join(" ");

const CLIENT_KEY = "tc_google_client_id";

export function getStoredClientId() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(CLIENT_KEY) || "";
}

export function storeClientId(id) {
  localStorage.setItem(CLIENT_KEY, (id || "").trim());
}

let tokenClient = null;
let accessToken = null;
let tokenExpiry = 0;

/* Token ko localStorage me persist karo — page reload / navigation ke baad bhi
   1 hour tak bina popup ke chalta hai (session dobara nahi mangta) */
const TOK_KEY = "tc_at";
const EXP_KEY = "tc_at_exp";
try {
  if (typeof localStorage !== "undefined") {
    accessToken = localStorage.getItem(TOK_KEY) || null;
    tokenExpiry = Number(localStorage.getItem(EXP_KEY) || 0);
    if (accessToken && Date.now() >= tokenExpiry) {
      accessToken = null;
      tokenExpiry = 0;
      localStorage.removeItem(TOK_KEY);
      localStorage.removeItem(EXP_KEY);
    }
  }
} catch {}

function persistToken() {
  try {
    if (accessToken) {
      localStorage.setItem(TOK_KEY, accessToken);
      localStorage.setItem(EXP_KEY, String(tokenExpiry));
    } else {
      localStorage.removeItem(TOK_KEY);
      localStorage.removeItem(EXP_KEY);
    }
  } catch {}
}

/** Kya valid (non-expired) access token already maujood hai? — bina popup ke */
export function hasValidToken() {
  return !!accessToken && Date.now() < tokenExpiry;
}

function loadGis() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve(window.google.accounts.oauth2);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = () => resolve(window.google?.accounts?.oauth2);
    s.onerror = () => reject(new Error("Google Identity Services failed to load"));
    document.head.appendChild(s);
  });
}

/** Popup se YouTube access token lo (1 hour valid — session ke liye) */
export async function requestYouTubeToken() {
  const clientId = getStoredClientId();
  if (!clientId) throw new Error("Settings mein Google Client ID pehle save karo.");
  if (accessToken && Date.now() < tokenExpiry) return accessToken;

  const oauth2 = await loadGis();
  return new Promise((resolve, reject) => {
    tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) return reject(new Error(resp.error_description || resp.error));
        accessToken = resp.access_token;
        tokenExpiry = Date.now() + (Number(resp.expires_in || 3500) - 60) * 1000;
        persistToken();
        resolve(accessToken);
      },
      error_callback: (err) => reject(new Error(err?.message || "Authorization cancelled")),
    });
    /* prompt "" = silent (pehle grant ho chuka hai to bina popup ke) */
    tokenClient.requestAccessToken({ prompt: "" });
  });
}

export function disconnectYouTube() {
  if (accessToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(accessToken, () => {});
    } catch {}
  }
  accessToken = null;
  tokenExpiry = 0;
  persistToken();
}

async function yt(path, params = {}, token) {
  const tok = token || (await requestYouTubeToken());
  const url = new URL("https://www.googleapis.com/youtube/v3/" + path);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });
  const res = await fetch(url, { headers: { Authorization: `Bearer ${tok}` } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `YouTube API error ${res.status}`);
  }
  return res.json();
}

export async function fetchMyChannel() {
  const data = await yt("channels", { part: "snippet,statistics,contentDetails", mine: "true" });
  return data.items?.[0] || null;
}

export async function fetchMyVideos(max = 50) {
  const data = await yt("search", {
    part: "snippet",
    forMine: "true",
    type: "video",
    order: "date",
    maxResults: String(max),
  });
  const ids = (data.items || []).map((i) => i.id.videoId).filter(Boolean);
  if (!ids.length) return [];
  const details = await yt("videos", { part: "snippet,statistics,contentDetails,status", id: ids.join(",") });
  return details.items || [];
}

export async function fetchVideoById(id) {
  const data = await yt("videos", { part: "snippet,statistics,contentDetails,status", id });
  return data.items?.[0] || null;
}

/** Channel statistics — live subscriber count ke liye */
export async function fetchChannelStats() {
  const ch = await fetchMyChannel();
  if (!ch) return null;
  return {
    id: ch.id,
    title: ch.snippet?.title || "",
    thumbnail: ch.snippet?.thumbnails?.medium?.url || "",
    subscriberCount: Number(ch.statistics?.subscriberCount || 0),
    videoCount: Number(ch.statistics?.videoCount || 0),
    viewCount: Number(ch.statistics?.viewCount || 0),
    hiddenSubscriberCount: !!ch.statistics?.hiddenSubscriberCount,
  };
}

/* ================= DEEP ANALYTICS (YouTube Analytics API) ================= */

function dayStr(d) {
  return d.toISOString().slice(0, 10);
}

async function analytics(params) {
  const tok = await requestYouTubeToken();
  const url = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  url.searchParams.set("ids", "channel==MINE");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${tok}` } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || "";
    if (res.status === 403 || /forbidden|disabled|accessNotConfigured/i.test(msg)) {
      throw new Error("ANALYTICS_DISABLED");
    }
    throw new Error(msg || `Analytics error ${res.status}`);
  }
  return res.json();
}

/** Last N days totals: views, watch time, avg duration, subs gained */
export async function fetchAnalyticsTotals(days = 28) {
  const end = new Date();
  const start = new Date(Date.now() - days * 86400000);
  const data = await analytics({
    startDate: dayStr(start),
    endDate: dayStr(end),
    metrics: "views,estimatedMinutesWatched,averageViewDuration,subsGained",
  });
  const row = data.rows?.[0] || [];
  return {
    views: Number(row[0] || 0),
    minutesWatched: Number(row[1] || 0),
    avgViewDuration: Number(row[2] || 0),
    subsGained: Number(row[3] || 0),
  };
}

/** Daily breakdown — bar chart ke liye */
export async function fetchDailyStats(days = 14) {
  const end = new Date();
  const start = new Date(Date.now() - days * 86400000);
  const data = await analytics({
    startDate: dayStr(start),
    endDate: dayStr(end),
    dimensions: "day",
    metrics: "views,subsGained",
    sort: "day",
  });
  return (data.rows || []).map((r) => ({
    date: r[0],
    views: Number(r[1] || 0),
    subs: Number(r[2] || 0),
  }));
}
