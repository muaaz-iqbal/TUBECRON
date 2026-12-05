"use client";

import { useEffect, useState } from "react";
import AuthGate from "@/components/AuthGate";
import { createCronJob, watchCronJobs, deleteCronJob, watchBotRuns } from "@/lib/firebase";
import { formatDateTimeLocal, statusChip, isoToInputValue } from "@/lib/format";

function CronBody({ user, userData }) {
  const [jobs, setJobs] = useState([]);
  const [lastRun, setLastRun] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    tags: "",
    privacy: "public",
    category: "22",
    madeForKids: false,
    sourceType: "url",
    sourceUrl: "",
    thumbUrl: "",
    publishAt: "",
    mode: "scheduled",
  });

  useEffect(() => {
    if (!user) return;
    const un1 = watchCronJobs(user.uid, setJobs);
    const un2 = watchBotRuns((runs) => setLastRun(runs[0] || null));
    return () => {
      un1();
      un2();
    };
  }, [user]);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    if (!form.title.trim()) return setMsg({ t: "Title zaroori hai.", k: "err" });
    if (form.sourceType === "url" && !form.sourceUrl.trim())
      return setMsg({ t: "Video URL (mp4 link) zaroori hai.", k: "err" });
    if (!form.publishAt) return setMsg({ t: "Publish date & time select karo.", k: "err" });

    const when = new Date(form.publishAt).getTime();
    if (isNaN(when)) return setMsg({ t: "Time sahi nahi.", k: "err" });

    setBusy(true);
    try {
      await createCronJob(user.uid, {
        title: form.title.trim(),
        description: form.description.trim(),
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        privacy: form.privacy,
        categoryId: String(form.category),
        madeForKids: !!form.madeForKids,
        sourceType: form.sourceType,
        sourceUrl: form.sourceType === "url" ? form.sourceUrl.trim() : "",
        thumbUrl: form.thumbUrl.trim(),
        publishAt: when,
        mode: form.mode,
        planCountry: userData?.country || null,
      });
      setMsg({ t: "✅ Cron schedule ho gaya — bot time pe publish kar dega.", k: "ok" });
      setForm({ ...form, title: "", description: "", tags: "", sourceUrl: "", thumbUrl: "", publishAt: "" });
      setShowForm(false);
    } catch (e2) {
      setMsg({ t: e2.message || "Save fail hua", k: "err" });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!confirm("Ye schedule delete karna hai?")) return;
    try {
      await deleteCronJob(id);
    } catch {}
  }

  const pending = jobs.filter((j) => j.status === "pending").length;
  const done = jobs.filter((j) => j.status === "uploaded" || j.status === "published").length;
  const failed = jobs.filter((j) => j.status === "failed").length;

  return (
    <>
      <div className="row-between wrap mb-2" style={{ gap: 12 }}>
        <div>
          <h1 style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 900 }}>⏰ Cron Scheduler</h1>
          <p className="muted small mt-1">
            {pending} pending · {done} published · {failed} failed
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "✕ Close" : "+ Naya Schedule"}
        </button>
      </div>

      {msg && <div className={msg.k === "ok" ? "form-ok" : "form-err"}>{msg.t}</div>}

      {showForm && (
        <form className="card mb-2" onSubmit={submit} style={{ animation: "pageIn .35s ease" }}>
          <h3 style={{ fontWeight: 900, marginBottom: 16 }}>🆕 Naya Video Schedule</h3>

          <div className="grid-2">
            <div className="field">
              <label>Video Title *</label>
              <input
                className="input"
                placeholder="My Awesome Video"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={form.category} onChange={(e) => set("category", e.target.value)}>
                <option value="22">People & Blogs</option>
                <option value="24">Entertainment</option>
                <option value="26">Howto & Style</option>
                <option value="27">Education</option>
                <option value="28">Science & Technology</option>
                <option value="10">Music</option>
                <option value="1">Film & Animation</option>
                <option value="20">Gaming</option>
                <option value="17">Sports</option>
                <option value="19">Travel & Events</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Description</label>
            <textarea
              className="textarea"
              placeholder="Video description... links, timestamps, hashtags"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={5000}
            />
          </div>

          <div className="field">
            <label>Tags (comma separated)</label>
            <input
              className="input"
              placeholder="tech, tutorial, urdu"
              value={form.tags}
              onChange={(e) => set("tags", e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Video Source *</label>
              <select
                className="select"
                value={form.sourceType}
                onChange={(e) => set("sourceType", e.target.value)}
              >
                <option value="url">🔗 Direct MP4 / Video URL</option>
                <option value="drive">📁 Google Drive Link</option>
              </select>
            </div>
            <div className="field">
              <label>Thumbnail URL (optional)</label>
              <input
                className="input"
                placeholder="https://.../thumb.jpg"
                value={form.thumbUrl}
                onChange={(e) => set("thumbUrl", e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>{form.sourceType === "drive" ? "Google Drive link *" : "Video file URL (mp4) *"}</label>
            <input
              className="input"
              placeholder="https://example.com/video.mp4"
              value={form.sourceUrl}
              onChange={(e) => set("sourceUrl", e.target.value)}
              required
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Publish Date & Time *</label>
              <input
                className="input"
                type="datetime-local"
                value={form.publishAt}
                onChange={(e) => set("publishAt", e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Visibility</label>
              <select className="select" value={form.privacy} onChange={(e) => set("privacy", e.target.value)}>
                <option value="public">🌍 Public</option>
                <option value="unlisted">🔗 Unlisted</option>
                <option value="private">🔒 Private</option>
              </select>
            </div>
          </div>

          <div className="row wrap" style={{ gap: 14, margin: "6px 0 16px" }}>
            <label className="row small" style={{ gap: 8, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={form.madeForKids}
                onChange={(e) => set("madeForKids", e.target.checked)}
              />
              Made for Kids (COPPA)
            </label>
            <span className="tag">Bot: GitHub Actions</span>
            <span className="tag">Publish: {form.mode === "scheduled" ? "exact time pe" : "YouTube native"}</span>
          </div>

          <div className="row">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Saving..." : "⏰ Schedule Create Karo"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {jobs.length === 0 ? (
        <div className="empty">
          <div className="em">📭</div>
          <h3>Abhi tak koi schedule nahi</h3>
          <p>
            "+"Naya Schedule" pe click karke apni pehli video time pe publish karwao — bot 5 minute ke
            andar kar lega.
          </p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            + Pehla Schedule Banao
          </button>
        </div>
      ) : (
        <>
        <div className="form-note mb-2">
          ⏳ <b>Queue mode:</b> har job apne <b>Publish At</b> time pe queued rehti hai — GitHub
          bot exact time pe (ruko kar) <b>usi minute upload</b> karta hai. Agar koi job miss ho
          to agla run (≤5 min) turant pakad leta hai.{" "}
          {lastRun && (
            <span className="chip chip-muted" style={{ marginLeft: 6 }}>
              🤖 Last run: {formatDateTimeLocal(lastRun.at)} · {lastRun.due ?? 0} due ·{" "}
              <span style={{ color: "var(--ok)" }}>{lastRun.ok ?? 0}✅</span>{" "}
              <span style={{ color: "var(--err)" }}>{lastRun.fail ?? 0}❌</span>
            </span>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Video</th>
                <th>Publish At</th>
                <th>Source</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td>
                    <b>{j.title}</b>
                    <div className="muted small">
                      {j.privacy} · {j.tags?.length || 0} tags
                    </div>
                  </td>
                  <td className="small">{formatDateTimeLocal(j.publishAt)}</td>
                  <td className="small muted">
                    {j.sourceType === "drive" ? "📁 Drive" : "🔗 URL"}
                    {j.videoId && (
                      <>
                        <br />
                        <a
                          className="link-red"
                          href={`https://youtu.be/${j.videoId}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Live video ↗
                        </a>
                      </>
                    )}
                  </td>
                  <td>
                    <span className={statusChip(j.status)}>{j.status}</span>
                    {j.error && (
                      <div className="muted small" style={{ maxWidth: 180, marginTop: 5 }}>
                        {String(j.error).slice(0, 70)}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(j.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </>
  );
}

export default function CronPage() {
  return (
    <AuthGate>
      {(props) => <CronBody {...props} />}
    </AuthGate>
  );
}
