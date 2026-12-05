"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Brand from "@/components/Brand";
import { signInWithEmail, signInWithGoogle, detectCountry } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await signInWithEmail(email.trim(), password);
      router.push("/dashboard");
    } catch (e2) {
      setErr(friendly(e2));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setErr("");
    setBusy(true);
    try {
      await signInWithGoogle(detectCountry());
      router.push("/dashboard");
    } catch (e2) {
      setErr(friendly(e2));
    } finally {
      setBusy(false);
    }
  }

  function friendly(e) {
    const c = e?.code || "";
    if (c.includes("invalid-credential") || c.includes("wrong-password")) return "Email ya password ghalat hai.";
    if (c.includes("user-not-found")) return "Is email ka account nahi mila — pehle signup karo.";
    if (c.includes("too-many-requests")) return "Bohat zyada tries — thori der baad try karo.";
    if (c.includes("popup-closed-by-user")) return "Google popup band ho gaya — dobara try karo.";
    if (c.includes("invalid-email")) return "Email ka format sahi nahi.";
    return e?.message || "Kuch ghalat ho gaya — dobara try karo.";
  }

  return (
    <div className="auth-wrap container">
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="card glass auth-card">
        <Link href="/" style={{ display: "block" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="TubeCron" className="logo" />
        </Link>
        <h1 className="center" style={{ fontSize: 26, fontWeight: 900 }}>
          Welcome back 👋
        </h1>
        <p className="center muted small mt-1" style={{ marginBottom: 24 }}>
          Apne TubeCron account mein login karo
        </p>

        {err && <div className="form-err">{err}</div>}

        <button className="btn btn-ghost btn-block" onClick={google} disabled={busy}>
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.3 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z"/>
          </svg>
          Google se login karo
        </button>

        <div className="divider">ya email se</div>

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
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              minLength={6}
            />
          </div>
          <div className="row-between" style={{ marginBottom: 16 }}>
            <span />
            <Link href="/reset" className="link-red small">
              Forget password?
            </Link>
          </div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? "Please ruko..." : "Login →"}
          </button>
        </form>

        <p className="auth-alt">
          Account nahi hai? <Link href="/signup">Signup karo</Link>
        </p>
      </div>
    </div>
  );
}
