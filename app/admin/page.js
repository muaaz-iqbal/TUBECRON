"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import { watchAllUsers, adminSetPlan, adminUpdateUser } from "@/lib/firebase";
import { watchAllCronJobs, watchBotRuns } from "@/lib/firebase";
import { priceFor, countryFlag, countryName } from "@/lib/pricing";
import { formatDate, statusChip, formatDateTimeLocal } from "@/lib/format";

function AdminBody({ user, userData }) {
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [runs, setRuns] = useState([]);
  const [tab, setTab] = useState("users");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState(null);
  const [busyId, setBusyId] = useState("");

  const isAdmin = userData?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    const un1 = watchAllUsers(setUsers);
    const un2 = watchAllCronJobs(setJobs);
    const un3 = watchBotRuns(setRuns);
    return () => {
      un1();
      un2();
      un3();
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="empty">
        <div className="em">🔒</div>
        <h3>Admin Panel — Locked</h3>
        <p>
          Ye section sirf admin ke liye hai. Firestore rules bhi isi ko enforce karti hain — bina
          admin role ke koi data change nahi kar sakta.
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <span className="lock-badge">🔐 rules-locked</span>
          <Link href="/dashboard" className="btn btn-ghost">
            Dashboard pe wapas
          </Link>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      (u.email || "").toLowerCase().includes(q.toLowerCase()) ||
      (u.displayName || "").toLowerCase().includes(q.toLowerCase()) ||
      (u.country || "").toLowerCase().includes(q.toLowerCase())
  );

  const activeUsers = users.filter((u) => u.plan?.status === "active").length;
  const paidUsers = users.filter((u) => u.paid).length;
  const pendingJobs = jobs.filter((j) => j.status === "pending").length;
  const failedJobs = jobs.filter((j) => j.status === "failed").length;

  async function togglePlan(u) {
    setBusyId(u.uid);
    setMsg(null);
    try {
      const active = u.plan?.status !== "active";
      const p = priceFor(u.country);
      await adminSetPlan(u.uid, active, p);
      setMsg({
        k: "ok",
        t: active
          ? `✅ ${u.email} ka plan ACTIVE (${p.display}/mo)`
          : `⛔ ${u.email} ka plan deactivate.`,
      });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Update fail — rules check karo." });
    } finally {
      setBusyId("");
    }
  }

  async function makeAdmin(u) {
    setBusyId(u.uid);
    try {
      await adminUpdateUser(u.uid, { role: u.role === "admin" ? "user" : "admin" });
      setMsg({ k: "ok", t: `${u.email} → ${u.role === "admin" ? "user" : "ADMIN"}` });
    } catch (e) {
      setMsg({ k: "err", t: e.message || "Role change fail" });
    } finally {
      setBusyId("");
    }
  }

  return (
    <>
      <div className="row-between wrap mb-2" style={{ gap: 12 }}>
        <div>
          <h1 style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 900 }}>🛡️ Admin Panel</h1>
          <p className="muted small mt-1">
            <span className="lock-badge">🔐 Firestore rules se locked</span>
          </p>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <span className="chip chip-hot">{users.length} users</span>
          <span className="chip chip-ok">{activeUsers} active</span>
          <a
            className="btn btn-sm btn-primary"
            href="https://github.com/muaaz-iqbal/TUBECRON/actions/workflows/tubecron-bot.yml"
            target="_blank"
            rel="noreferrer"
          >
            ▶ Run Bot Now
          </a>
        </div>
      </div>

      {msg && <div className={msg.k === "ok" ? "form-ok" : "form-err"}>{msg.t}</div>}

      {/* stats */}
      <div className="grid-4 mb-2">
        <div className="card stat">
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{users.length}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Active Plans</div>
          <div className="stat-value" style={{ color: "var(--ok)" }}>{activeUsers}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Pending Jobs</div>
          <div className="stat-value" style={{ color: "var(--warn)" }}>{pendingJobs}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Failed Jobs</div>
          <div className="stat-value" style={{ color: "var(--err)" }}>{failedJobs}</div>
        </div>
      </div>

      {/* tabs */}
      <div className="row mb-2" style={{ gap: 8 }}>
        <button
          className={`btn btn-sm ${tab === "users" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setTab("users")}
        >
          👥 Users
        </button>
        <button
          className={`btn btn-sm ${tab === "jobs" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setTab("jobs")}
        >
          ⏰ All Cron Jobs
        </button>
        <button
          className={`btn btn-sm ${tab === "runs" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setTab("runs")}
        >
          🤖 Bot History
        </button>
      </div>

      {tab === "runs" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Run Time</th>
                <th>Pending</th>
                <th>Due</th>
                <th>Exact-soon</th>
                <th>✅ OK</th>
                <th>❌ Fail</th>
                <th>Yml Sync</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id}>
                  <td className="small">{formatDateTimeLocal(r.at)}</td>
                  <td className="small">{r.pending ?? "—"}</td>
                  <td className="small">{r.due ?? "—"}</td>
                  <td className="small">{r.soon ?? "—"}</td>
                  <td className="small" style={{ color: "var(--ok)", fontWeight: 800 }}>
                    {r.ok ?? 0}
                  </td>
                  <td className="small" style={{ color: "var(--err)", fontWeight: 800 }}>
                    {r.fail ?? 0}
                  </td>
                  <td className="small">{r.scheduleSynced ? "📅 synced" : "—"}</td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr>
                  <td colSpan={7} className="center muted" style={{ padding: 30 }}>
                    Abhi koi bot run record nahi — agla run (≤5 min) yahan dikhega
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "users" ? (
        <>
          <input
            className="input mb-2"
            placeholder="🔍 Search email, name, country..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Country</th>
                  <th>Price</th>
                  <th>Plan</th>
                  <th>YouTube</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const p = priceFor(u.country);
                  const active = u.plan?.status === "active";
                  return (
                    <tr key={u.uid || u.id}>
                      <td>
                        <b>{u.displayName || "—"}</b>
                        <div className="muted small">{u.email}</div>
                      </td>
                      <td className="small">
                        {countryFlag(u.country)} {countryName(u.country)}
                      </td>
                      <td className="small">
                        <b>{p.display}</b>
                        <span className="muted">/mo</span>
                      </td>
                      <td>
                        <span className={active ? "chip chip-ok" : "chip chip-warn"}>
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        {u.youtube?.expired ? (
                          <span className="chip chip-err" title="Refresh token expire — Re-connect zaroori">
                            ⚠️ expired
                          </span>
                        ) : u.youtube?.refreshToken ? (
                          <span className="chip chip-ok" title={u.youtube.title || ""}>
                            ✅ connected
                          </span>
                        ) : (
                          <span className="chip chip-muted">— none</span>
                        )}
                      </td>
                      <td>
                        <span className={u.role === "admin" ? "chip chip-hot" : "chip chip-muted"}>
                          {u.role || "user"}
                        </span>
                      </td>
                      <td className="small muted">{formatDate(u.createdAt)}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button
                          className={`btn btn-sm ${active ? "btn-danger" : "btn-primary"}`}
                          style={{ marginRight: 8 }}
                          disabled={busyId === (u.uid || u.id)}
                          onClick={() => togglePlan(u)}
                        >
                          {busyId === (u.uid || u.id) ? "..." : active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          className="btn btn-sm btn-ghost"
                          disabled={busyId === (u.uid || u.id)}
                          onClick={() => makeAdmin(u)}
                        >
                          {u.role === "admin" ? "Demote" : "Make Admin"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={8} className="center muted" style={{ padding: 30 }}>
                      Koi user nahi mila
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : tab === "jobs" ? (
        <>
        <div className="form-note mb-2">
          ⏳ <b>Queue:</b> bot har 5 min GitHub Actions pe khud chalta hai — jaise hi{" "}
          <b>Publish At</b> ka time nikalta hai, agla bot run video upload kar deta hai (exact
          time se ≤5 min). Abhi chahiye to upar <b>▶ Run Bot Now</b> dabao.
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Video</th>
                <th>User</th>
                <th>Publish At</th>
                <th>Status</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => {
                const u = users.find((x) => (x.uid || x.id) === j.uid);
                return (
                  <tr key={j.id}>
                    <td>
                      <b>{j.title}</b>
                      <div className="muted small">{j.privacy}</div>
                    </td>
                    <td className="small muted">{u?.email || j.uid?.slice(0, 10) || "—"}</td>
                    <td className="small">{formatDateTimeLocal(j.publishAt)}</td>
                    <td>
                      <span className={statusChip(j.status)}>{j.status}</span>
                    </td>
                    <td className="small muted" style={{ maxWidth: 220 }}>
                      {j.error ? String(j.error).slice(0, 90) : "—"}
                    </td>
                  </tr>
                );
              })}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={5} className="center muted" style={{ padding: 30 }}>
                    Abhi koi job nahi
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        </>
      ) : null}

      <div className="card mt-3">
        <h3 style={{ fontWeight: 900, marginBottom: 8 }}>🔐 Admin Lock — Rules kaise kaam karti hain</h3>
        <ul style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.8, paddingLeft: 20 }}>
          <li>
            <b>role</b> aur <b>paid/plan</b> fields client se change ho hi nahi sakti — sirf admin
            (rules <span className="kbd">isAdmin()</span> check).
          </li>
          <li>Naya user hamesha <b>role: user, paid: false</b> ke saath banta hai.</li>
          <li>Non-admin apni profile sirf name/country tak edit kar sakta hai.</li>
          <li>Cron jobs: apni sirf khud ki — admin sab dekh sakta hai.</li>
        </ul>
        <p className="form-note mt-2">
          Rules file: <span className="kbd">firestore.rules</span> — Firebase Console → Firestore →
          Rules mein paste karo.
        </p>
      </div>
    </>
  );
}

export default function AdminPage() {
  return (
    <AuthGate>
      {(props) => <AdminBody {...props} />}
    </AuthGate>
  );
}
