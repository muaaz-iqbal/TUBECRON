# ⏰ TubeCron — YouTube Scheduling SaaS

Beautiful, animated, mobile-style web app: Google/Email auth, country-based pricing,
live YouTube analytics, cron video scheduling via GitHub Actions bot, aur rules-locked
admin panel.

## ✨ Features

- **Auth** — Google popup + Email signup/login + Forget password (Firebase Auth)
- **Country pricing** — PK ₨1,000/mo · India ₹500/mo · USA/UK/World $10/mo (signup par country zaroori)
- **Dashboard** — live subscriber count (30s auto-refresh), videos, views
- **Video library** — search, sort, detailed video view (views/likes/comments/engagement)
- **Cron scheduler** — video URL + title/desc/tags/thumbnail + time → queue
- **GitHub Actions bot** — har 5 min due jobs uthata hai → YouTube pe upload
- **Admin panel** — users activate/deactivate, role management, all jobs (Firestore rules se locked)
- **UI** — dark 3D theme, animated counters, smooth scroll, bottom navigation

## 🛠 Setup (ek dafa)

### 1) Firebase
1. [console.firebase.google.com](https://console.firebase.google.com) → project **tubecron**
2. **Authentication → Sign-in method →** enable **Google** + **Email/Password**
3. **Firestore → Create database** (production mode)
4. **Rules** paste karo: `firestore.rules` file ka content
5. **Storage rules** paste karo: `storage.rules`
6. **Service account:** Project Settings → Service accounts → *Generate new private key* → JSON

### 2) Google Cloud (YouTube API)
1. [console.cloud.google.com](https://console.cloud.google.com) → same/naaya project
2. **Enable YouTube Data API v3**
3. **OAuth consent screen:** External → Scopes: `youtube.upload`, `youtube.readonly` → apna email **test user** mein → **Publish app** (warna refresh token 7 din mein expire!)
4. **Credentials → OAuth Client ID → Web application**
   - Authorized redirect URI: `https://tubecron.web.app/api/youtube/callback` aur local `http://localhost:3000/api/youtube/callback`
5. Client ID + Secret copy karo

### 3) GitHub repo + secrets
Repo `muaaz-iqbal/TUBECRON` → **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | pura service-account JSON (single line) |
| `GOOGLE_CLIENT_ID` | OAuth client id |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret |

### 4) Vercel
1. Repo import → Framework: **Next.js**
2. Environment variables: `NEXT_PUBLIC_FIREBASE_*`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `YT_STATE_SECRET`
3. Vercel ke domain ko Firebase Auth → **Authorized domains** mein add karo

### 5) Admin banao
Firebase Console → Firestore → `users/{uid}` → `role: "admin"` set karo.

## 📁 Structure

```
app/            → pages (landing, auth, dashboard, videos, cron, settings, admin)
components/     → TopBar, BottomNav, AuthGate, Counter
lib/            → firebase, pricing, youtube, format helpers
bot/upload.mjs  → GitHub Actions cron bot
.github/workflows/tubecron-bot.yml → cron: */5 * * * *
firestore.rules → admin lock rules
```

## 💰 Pricing formula (`lib/pricing.js`)

```js
PK → ₨1,000/mo · IN → ₹500/mo · baaki sab → $10/mo
```

## ⚠️ Notes

- YouTube quota: default 10k units/day (upload ≈ 100 units since Dec 2025)
- Unverified API apps ki videos private lock ho sakti hain — audit complete karo
- GitHub Actions: repo 60 din inactive ho to scheduled workflows disable ho jate hain (mahine mein ek commit karo)
- GitHub token kabhi commit mat karo — sirf Actions secrets mein
