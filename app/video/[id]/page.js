"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { fetchVideoById } from "@/lib/youtube";
import { formatNumber, formatDate } from "@/lib/format";

function VideoDetail({ id }) {
  const [video, setVideo] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const v = await fetchVideoById(id);
        if (alive) setVideo(v);
      } catch (e) {
        if (alive) setErr(e.message || "Video load fail hui");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  if (loading)
    return (
      <div className="center-min">
        <div className="loader" />
      </div>
    );

  if (err || !video)
    return (
      <div className="empty">
        <div className="em">😕</div>
        <h3>Video nahi mili</h3>
        <p>{err || "Ye video private ya unavailable ho sakti hai."}</p>
        <Link href="/videos" className="btn btn-primary">
          ← Videos pe wapas
        </Link>
      </div>
    );

  const s = video.snippet || {};
  const st = video.statistics || {};
  const engagement =
    Number(st.viewCount || 0) > 0
      ? (
          ((Number(st.likeCount || 0) + Number(st.commentCount || 0)) / Number(st.viewCount || 1)) *
          100
        ).toFixed(2)
      : "0";

  return (
    <>
      <Link href="/videos" className="btn btn-sm btn-ghost mb-2">
        ← Video Library
      </Link>

      <div className="grid-2" style={{ gridTemplateColumns: "minmax(0,1.6fr) minmax(0,1fr)", gap: 20 }}>
        {/* player */}
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ position: "relative", aspectRatio: "16/9", background: "#000" }}>
            <iframe
              src={`https://www.youtube.com/embed/${id}`}
              title={s.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
            />
          </div>
          <div style={{ padding: 20 }}>
            <span className="chip chip-hot">{video.status?.privacyStatus || "public"}</span>
            <h1 style={{ fontSize: "clamp(19px,2.6vw,25px)", fontWeight: 900, marginTop: 12, lineHeight: 1.35 }}>
              {s.title}
            </h1>
            <p className="muted small mt-1">
              📅 {formatDate(s.publishedAt)} · {s.channelTitle} · {s.defaultLanguage?.toUpperCase() || "EN"}
            </p>

            <div className="divider-line" />

            <div className="grid-4" style={{ gap: 10 }}>
              <div className="card stat" style={{ padding: 14 }}>
                <div className="stat-label">Views</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{formatNumber(st.viewCount)}</div>
              </div>
              <div className="card stat" style={{ padding: 14 }}>
                <div className="stat-label">Likes</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{formatNumber(st.likeCount)}</div>
              </div>
              <div className="card stat" style={{ padding: 14 }}>
                <div className="stat-label">Comments</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{formatNumber(st.commentCount)}</div>
              </div>
              <div className="card stat" style={{ padding: 14 }}>
                <div className="stat-label">Engage%</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{engagement}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* side panel */}
        <div>
          <div className="card mb-2">
            <h3 style={{ fontSize: 16, fontWeight: 900, marginBottom: 12 }}> thumbnail</h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.thumbnails?.maxres?.url || s.thumbnails?.high?.url || s.thumbnails?.medium?.url}
              alt=""
              style={{ borderRadius: 12, width: "100%" }}
            />
            <a
              href={`https://studio.youtube.com/video/${id}/edit`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-block mt-2"
            >
              ✏️ YouTube Studio mein edit karo
            </a>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 900, marginBottom: 10 }}>Description</h3>
            <p className="muted small" style={{ lineHeight: 1.7, whiteSpace: "pre-wrap", maxHeight: 260, overflow: "auto" }}>
              {s.description || "No description."}
            </p>
            {s.tags?.length > 0 && (
              <>
                <div className="divider-line" />
                <div className="row wrap" style={{ gap: 7 }}>
                  {s.tags.slice(0, 14).map((t) => (
                    <span key={t} className="tag">#{t}</span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function VideoDetailPage({ params }) {
  return (
    <AuthGate>
      {() => <VideoDetail id={params.id} />}
    </AuthGate>
  );
}
