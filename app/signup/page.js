"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUpWithEmail, signInWithGoogle } from "@/lib/firebase";
import { COUNTRIES, priceFor, detectCountryCode } from "@/lib/pricing";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [country, setCountry] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const detected = useMemo(() => detectCountryCode(), []);
  const effectiveCountry = country || detected;
  const price = priceFor(effectiveCountry);

  async function finish(user) {
    router.push("/dashboard");
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!country) return setErr("Country select karna zaroori hai — pricing isi ke hisab se lagegi.");
    if (password !== confirm) return setErr("Passwords match nahi kar rahe.");
    if (password.length < 6) return setErr("Password kam se kam 6 characters ka ho.");
    setBusy(true);
    try {
      const user = await signUpWithEmail(name.trim(), email.trim(), password, country);
      await finish(user);
    } catch (e2) {
      setErr(friendly(e2));
      setBusy(false);
    }
  }

  async function google() {
    setErr("");
    setBusy(true);
    try {
      const user = await signInWithGoogle(country || detected);
      await finish(user);
    } catch (e2) {
      setErr(friendly(e2));
      setBusy(false);
    }
  }

  function friendly(e) {
    const c = e?.code || "";
    if (c.includes("email-already-in-use")) return "Is email ka account pehle se hai — login karo.";
    if (c.includes("weak-password")) return "Password kamzor hai — 6+ characters rakho.";
    if (c.includes("invalid-email")) return "Email ka format sahi nahi.";
    if (c.includes("popup-closed-by-user")) return "Google popup band ho gaya — dobara try karo.";
    if (c.includes("operation-not-allowed")) return "Email/Google login Firebase console mein enabled nahi.";
    if (c.includes("permission-denied")) return "Firestore rules block kar rahe — rules deploy karo (README dekho).";
    return e?.message || "Kuch ghalat ho gaya — dobara try karo.";
  }

  const selectedCountry = COUNTRIES.find((c) => c.code === country);

  return (
    <div className="auth-wrap container">
      <div className="orb orb-1" />
      <div className="orb orb-3" />
      <div className="card glass auth-card" style={{ width: "min(470px, 94vw)" }}>
        <Link href="/" style={{ display: "block" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="TubeCron" className="logo" />
        </Link>
        <h1 className="center" style={{ fontSize: 26, fontWeight: 900 }}>
          Account banao 🚀
        </h1>
        <p className="center muted small mt-1" style={{ marginBottom: 20 }}>
          Country select karo — pricing usi ke hisab se
        </p>

        {err && <div className="form-err">{err}</div>}

        {/* live price preview */}
        <div
          className="card card-hot center"
          style={{ padding: "14px 16px", marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}
        >
          <div style={{ textAlign: "left" }}>
            <div className="stat-label" style={{ fontSize: 11 }}>Tumhari monthly price</div>
            <div style={{ fontSize: 26, fontWeight: 900 }} className="grad-text">
              {price.display}
              <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{price.per}</span>
            </div>
          </div>
          <div style={{ fontSize: 34 }}>{selectedCountry?.flag || "🌍"}</div>
        </div>

        <button className="btn btn-ghost btn-block" onClick={google} disabled={busy}>
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.3 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z"/>
          </svg>
          Google se signup karo
        </button>

        <div className="divider">ya email se</div>

        <form onSubmit={submit}>
          <div className="field">
            <label>Full name *</label>
            <input
              className="input"
              placeholder="Muaaz Iqbal"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
            />
          </div>

          <div className="field">
            <label>Email *</label>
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
            <label>Country * — pricing isi se</label>
            <select
              className="select"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              required
            >
              <option value="">— Country choose karo —</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name} — {priceFor(c.code).display}/mo
                </option>
              ))}
            </select>
            {!country && (
              <span className="form-note">Detected: {detected} — confirm karne ke liye select karo.</span>
            )}
          </div>

          <div className="field">
            <label>Password *</label>
            <input
              className="input"
              type="password"
              placeholder="6+ characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              minLength={6}
            />
          </div>

          <div className="field">
            <label>Confirm password *</label>
            <input
              className="input"
              type="password"
              placeholder="Dobara likho"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              autoComplete="new-password"
              minLength={6}
            />
          </div>

          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? "Account ban raha hai..." : `Account Banao — ${price.display}/mo →`}
          </button>

          <p className="form-note center mt-2">
            Signup = tum terms se agree ho. Plan admin activate karega (manual verification).
          </p>
        </form>

        <p className="auth-alt">
          Account hai? <Link href="/login">Login karo</Link>
        </p>
      </div>
    </div>
  );
}
