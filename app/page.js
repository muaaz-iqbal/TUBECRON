"use client";

import Link from "next/link";
import TopBar from "@/components/TopBar";
import Counter from "@/components/Counter";
import useReveal from "@/components/useReveal";
import { useEffect, useState } from "react";
import { watchAuth } from "@/lib/firebase";
import { allPricingBoxes, priceFor, COUNTRIES, detectCountryCode, countryFlag } from "@/lib/pricing";

const FEATURES = [
  { icon: "📅", title: "Smart Cron Scheduling", desc: "Video ko time set karke chhodo — TubeCron bot usi waqt YouTube pe publish kar dega. Day, date, timezone sab managed." },
  { icon: "📡", title: "Live Channel Analytics", desc: "Subscribers, views, videos — real-time live count apne dashboard par. Har 30 second mein auto refresh." },
  { icon: "🎬", title: "Full Video Manager", desc: "Apni har video ka title, thumbnail, views, likes aur comments ek hi jagah — detailed video view ke saath." },
  { icon: "🔐", title: "Google-Grade Security", desc: "Firebase Auth + Firestore rules. Admin panel bhi rules se locked — sirf admin badal sakta hai." },
  { icon: "🌍", title: "Country-Based Pricing", desc: "Pakistan ₨1,000 · India ₹500 · USA/UK & World $10 per month. Apne mulk ke hisab se fair price." },
  { icon: "⚡", title: "Fast & Smooth", desc: "3D animated UI, buttery smooth scrolling, mobile-style bottom navigation — app jaisa feel." },
];

const STEPS = [
  { n: 1, t: "Account banao", d: "Google ya email se signup — country select karo aur apni pricing paao." },
  { n: 2, t: "Channel connect karo", d: "Settings mein Google Client ID daalo aur YouTube channel authorize karo." },
  { n: 3, t: "Video schedule karo", d: "Cron tab mein video + details + time bharo — bot rest sambhal lega." },
];

export default function LandingPage() {
  useReveal();
  const [user, setUser] = useState(null);
  const [country, setCountry] = useState("US");

  useEffect(() => {
    const un = watchAuth(setUser);
    setCountry(detectCountryCode());
    return un;
  }, []);

  const boxes = allPricingBoxes();
  const myPrice = priceFor(country);

  return (
    <>
      <TopBar user={user} />

      {/* ---------- HERO ---------- */}
      <section className="hero" style={{ position: "relative", overflow: "hidden" }}>
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="container">
          <div className="hero-badges">
            <span className="chip chip-hot">⚡ YouTube Scheduler</span>
            <span className="chip chip-info">Firebase Powered</span>
            <span className="chip chip-ok">GitHub Actions Bot</span>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="TubeCron" className="hero-icon" />

          <h1 className="h-hero">
            Schedule YouTube Videos
            <br />
            <span className="grad-text">on Autopilot.</span>
          </h1>

          <p className="lead mt-3" style={{ maxWidth: 640, margin: "20px auto 0" }}>
            Apna channel connect karo, video ki details aur time set karo — TubeCron ka bot
            usi waqt video ko YouTube pe live kar dega. Analytics, cron aur admin panel — sab ek hi jagah.
          </p>

          <div className="hero-cta">
            <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary btn-lg">
              🚀 {user ? "Open Dashboard" : "Start Free — Account Banao"}
            </Link>
            <Link href="#pricing" className="btn btn-ghost btn-lg">
              💰 Pricing dekho
            </Link>
          </div>

          {/* live stats strip */}
          <div className="grid-3 mt-4" style={{ maxWidth: 780, margin: "48px auto 0" }}>
            <div className="card center reveal">
              <div className="stat-value" style={{ fontSize: 30 }}>
                <Counter to={3} suffix="+" />
              </div>
              <div className="stat-label">Countries Special</div>
            </div>
            <div className="card center reveal">
              <div className="stat-value" style={{ fontSize: 30 }}>
                <Counter to={24} suffix="/7" />
              </div>
              <div className="stat-label">Auto Publishing</div>
            </div>
            <div className="card center reveal">
              <div className="stat-value" style={{ fontSize: 30 }}>
                <Counter to={100} suffix="%" />
              </div>
              <div className="stat-label">Rule-Secured</div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FEATURES ---------- */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head reveal">
            <span className="chip chip-hot">Features</span>
            <h2 className="h-sec mt-2">Har cheez jo ek creator ko chahiye</h2>
            <p className="lead mt-2">3D animated interface, smooth scrolling aur powerful tools.</p>
          </div>

          <div className="grid-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card card-3d feature reveal">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- PRICING ---------- */}
      <section className="section" id="pricing">
        <div className="container">
          <div className="section-head reveal">
            <span className="chip chip-ok">Pricing</span>
            <h2 className="h-sec mt-2">Har country ke liye fair price</h2>
            <p className="lead mt-2">
              Neeche apna country chuno — tumhari pricing highlight ho jayegi. Sab plans same powerful features ke saath.
            </p>
          </div>

          {/* country selector */}
          <div className="row wrap" style={{ justifyContent: "center", gap: 10, marginBottom: 34 }}>
            <select
              className="select"
              style={{ width: "min(340px, 90vw)" }}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Select your country"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid-3 reveal" style={{ alignItems: "stretch" }}>
            {boxes.map((b) => {
              const isMine =
                (b.country === "PK" && country === "PK") ||
                (b.country === "IN" && country === "IN") ||
                (b.country === "US" && country !== "PK" && country !== "IN");
              return (
                <div key={b.country} className={`card price-box ${isMine ? "best" : ""}`}>
                  {isMine && <div className="ribbon">YOUR PRICE</div>}
                  <div className="flag">{b.country === "US" ? "🌍" : b.country === "PK" ? "🇵🇰" : "🇮🇳"}</div>
                  <h3>{b.title}</h3>
                  <div className="amount grad-text">{b.display}</div>
                  <div className="per">{b.per}</div>
                  <ul>
                    <li>Unlimited cron schedules</li>
                    <li>Live channel analytics</li>
                    <li>Full video manager</li>
                    <li>Custom thumbnail upload</li>
                    <li>Priority bot queue</li>
                    <li>Email support</li>
                  </ul>
                  <Link
                    href={user ? "/dashboard" : "/signup"}
                    className={`btn btn-block ${isMine ? "btn-primary" : "btn-ghost"}`}
                  >
                    {user ? "Open Dashboard" : "Get Started"}
                  </Link>
                </div>
              );
            })}
          </div>

          <p className="center muted small mt-3 reveal">
            Abhi tu country: <b style={{ color: "var(--text)" }}>{countryFlag(country)} {myPrice.display}/month</b> —
            signup ke time bhi yehi country choose karni hogi.
          </p>
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="section" id="how">
        <div className="container">
          <div className="section-head reveal">
            <span className="chip chip-info">How it works</span>
            <h2 className="h-sec mt-2">3 simple steps</h2>
          </div>
          <div className="grid-3">
            {STEPS.map((s) => (
              <div key={s.n} className="card reveal row" style={{ alignItems: "flex-start", gap: 16 }}>
                <div className="step-num">{s.n}</div>
                <div>
                  <h3 style={{ fontSize: 17, marginBottom: 6 }}>{s.t}</h3>
                  <p className="muted small" style={{ lineHeight: 1.6 }}>{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section">
        <div className="container">
          <div className="card card-hot card-flow center reveal" style={{ padding: "54px 26px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.png" alt="" style={{ width: 74, height: 74, borderRadius: 20, margin: "0 auto 18px", boxShadow: "0 16px 40px rgba(255,45,45,.45)" }} />
            <h2 className="h-sec">Aaj hi schedule shuru karo</h2>
            <p className="lead mt-2" style={{ maxWidth: 520, margin: "14px auto 0" }}>
              Account banao, country select karo aur apne YouTube channel ko autopilot pe daalo.
            </p>
            <div className="hero-cta">
              <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary btn-lg">
                {user ? "Dashboard Kholein" : "Free Account Banao"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer style={{ borderTop: "1px solid var(--border)", padding: "30px 0 110px" }}>
        <div className="container row-between wrap" style={{ gap: 16 }}>
          <div className="row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.png" alt="" style={{ width: 26, height: 26, borderRadius: 7 }} />
            <b>TubeCron</b>
            <span className="muted small">© {new Date().getFullYear()}</span>
          </div>
          <div className="row wrap" style={{ gap: 18 }}>
            <Link href="#features" className="muted small">Features</Link>
            <Link href="#pricing" className="muted small">Pricing</Link>
            <Link href="/login" className="muted small">Login</Link>
            <Link href="/signup" className="muted small">Signup</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
