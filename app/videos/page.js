"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { fetchMyVideos, getStoredClientId, requestYouTubeToken } from "@/lib/youtube";
import { formatNumber, formatDate } from "@/lib/format";

function VideosBody() {
  const [videos, setVideos] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("date");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      if (!getStoredClientId()) throw new Error("Settings mein Google Client ID save karo phir try karo.");
      await requestYouTubeToken();
      const v = await fetchMyVideos(50);
      setVideos(v);
      setFiltered(v);
    } catch (e) {
      setErr(e.message || "Videos load fail huin");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let list = videos.filter((v) =>
      (v.snippet?.title || "").toLowerCase().includes(q.toLowerCase())
    );
    if (sort === "views") {
      list = [...list].sort(
        (a, b) => Number(b.statistics?.viewCount || 0) - Number(a.statistics?.viewCount || 0)
      );
    } else if (sort === "likes") {
      list = [...list].sort(
        (a, b) => Number(b.statistics?.likeCount || 0) - Number(a.statistics?.likeCount || 0)
      );
    } else {
      list = [...list].sort(
        (a, b) => new Date(b.snippet?.publishedAt || 0) - new Date(a.snippet?.publishedAt || 0)
      );
    }
    setFiltered(list);
  }, [videos, q, sort]);

  const totalViews = videos.reduce((s, v) => s + Number(v.statistics?.viewCount || 0), 0);
  const totalLikes = videos.reduce((s, v) => s + Number(v.statistics?.likeCount || 0), 0);

  return (
    <>
      <div className="row-between wrap mb-2" style={{ gap: 12 }}>
        <div>
          <h1 style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 900 }}>🎬 Video Library</h1>
          <p className="muted small mt-1">
            {videos.length} videos · 👁 {formatNumber(totalViews)} views · 👍 {formatNumber(totalLikes)} likes
          </p>
        </div>
        <button className="btn btn-sm btn-primary" onClick={load}>
          🔄 Refresh
        </button>
      </div>

      {err && (
        <div className="form-err">
          {err}{" "}
          <Link href="/settings" className="link-red">
            Settings kholo →
          </Link>
        </div>
      )}

      {!err && (
        <div className="row wrap mb-2" style={{ gap: 10 }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            placeholder="🔍 Video search karo..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select className="select" style={{ width: 190 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="date">📅 Newest first</option>
            <option value="views">👁 Most views</option>
            <option value="likes">👍 Most likes</option>
          </select>
        </div>
      )}

      {loading ? (
        <div className="loader" />
      ) : filtered.length === 0 ? (
        <div className="empty">
          <div className="em">🔎</div>
          <h3>Koi video nahi mili</h3>
          <p>Search badal do ya channel par public videos available karao.</p>
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((v) => (
            <Link key={v.id} href={`/video/${v.id}`} className="card vid-card card-3d">
              <div className="vid-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.snippet?.thumbnails?.medium?.url} alt="" loading="lazy" />
                {v.contentDetails?.duration && (
                  <span className="dur">{v.contentDetails.duration.replace(/^PT|S$/g, "").replace("M", ":")}</span>
                )}
              </div>
              <div className="vid-body">
                <h4>{v.snippet?.title}</h4>
                <div className="vid-meta">
                  <span>👁 {formatNumber(v.statistics?.viewCount)}</span>
                  <span>👍 {formatNumber(v.statistics?.likeCount)}</span>
                  <span>💬 {formatNumber(v.statistics?.commentCount)}</span>
                </div>
                <div className="muted small mt-1">{formatDate(v.snippet?.publishedAt)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function VideosPage() {
  return (
    <AuthGate>
      {() => <VideosBody />}
    </AuthGate>
  );
}
