"use client";

import { useState } from "react";
import Link from "next/link";
import { resetPassword } from "@/lib/firebase";

export default function ResetPage() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setOk("");
    setBusy(true);
    try {
      await resetPassword(email.trim());
      setOk("✅ Reset email bhej diya gaya — inbox (aur spam) check karo.");
    } catch (e2) {
      const c = e2?.code || "";
      if (c.includes("user-not-found")) setErr("Is email ka account nahi mila.");
      else if (c.includes("invalid-email")) setErr("Email ka format sahi nahi.");
      else if (c.includes("too-many-requests")) setErr("Bohat zyada requests — thori der baad try karo.");
      else setErr(e2?.message || "Kuch ghalat ho gaya.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap container">
      <div className="card glass auth-card">
        <Link href="/" style={{ display: "block" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="TubeCron" className="logo" />
        </Link>
        <h1 className="center" style={{ fontSize: 25, fontWeight: 900 }}>
          Forget password? 🔑
        </h1>
        <p className="center muted small mt-1" style={{ marginBottom: 22 }}>
          Apna email likho — hum reset link bhej denge
        </p>

        {err && <div className="form-err">{err}</div>}
        {ok && <div className="form-ok">{ok}</div>}

        <form onSubmit={submit}>
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              type="email"
              placeholder="tumhara@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? "Bhej rahe hain..." : "Reset Email Bhejo →"}
          </button>
        </form>

        <p className="auth-alt">
          Yaad aa gaya? <Link href="/login">Login pe wapas</Link>
        </p>
      </div>
    </div>
  );
}
