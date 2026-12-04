/* YouTube Data API v3 — client side (Google Identity Services token flow) */

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/youtube.force-ssl",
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

/** Popup se YouTube access token lo (refresh nahi — har session fresh) */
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
        resolve(accessToken);
      },
      error_callback: (err) => reject(new Error(err?.message || "Authorization cancelled")),
    });
    tokenClient.requestAccessToken({ prompt: accessToken ? "" : "consent" });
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

/** Channel statistics — live subscriber count ke liye (30s polling chalao) */
export async function fetchChannelStats() {
  const ch = await fetchMyChannel();
  if (!ch) return null;
  return {
    id: ch.id,
    title: ch.snippet?.title || "",
    thumbnail: ch.snippet?.thumbnails?.medium?.url || "",
    banner: "", // banners endpoint needs different scope
    subscriberCount: Number(ch.statistics?.subscriberCount || 0),
    videoCount: Number(ch.statistics?.videoCount || 0),
    viewCount: Number(ch.statistics?.viewCount || 0),
    hiddenSubscriberCount: !!ch.statistics?.hiddenSubscriberCount,
  };
}
