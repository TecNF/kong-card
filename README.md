# Kong-Card · 港台 YouTuber 卡牌

Unofficial fan-made card-collecting game with **4,346 Hong Kong and Taiwanese YouTube channels** (3,284 HK + 1,062 TW). Open packs, collect cards, earn points to unlock special packs and achievements, and optionally sync your collection across devices with a Firebase account.

**Live site:** https://tecnf.github.io/kong-card/

> 非官方粉絲創作 — not affiliated with YouTube, Google, or any featured channel, artist, or company. No ads, no payments, no tracking beyond Firebase Authentication when you choose to sign in.

## Features

- **5 rarity tiers** (N / R / SR / SSR / UR) based on subscriber count, with pity guarantees (R+ every 5 draws, SR+ every 10) — odds and thresholds in `src/lib/gacha.ts`
- **Free base pack** (1 pt per card), permanent unlocks for 5-draw (10 pts), 10-draw (50 pts), anime skip (10 pts), themed packs (30 pts each), plus two premium packs charged per card (台灣包 50 pts, 天王包 100 pts)
- **Collection**: card faces with channel avatars and top videos, channel links, favourites, and duplicate-to-points conversion
- **Achievements**: 5 ranks (bronze → diamond), 10–300 pts rewards — `src/lib/achievements.ts`
- **Optional accounts & cloud sync**: Google or Email/Password via Firebase Auth; saves are merged across devices with a 3-way merge (`src/lib/merge.ts`). The game works fully as a visitor without signing in.
- **Light / dark appearance**: sun/moon toggle in the header, or 關於 → 外觀設定 (深色 / 淺色 / 跟隨系統), remembered per device (`src/lib/theme.ts`). Page chrome flips; card and pack artwork stays dark in both themes by design.
- **Weekly subscriber refresh**: a nightly GitHub Actions job updates 1/7 of channels via the YouTube Data API — see “Subscriber counts” under Configuration.
- **Card image sharing**: shareable images generated in the browser (`src/lib/shareImage.ts`)

## Quick start

Requires **Node 22** and npm (matching `.github/workflows/deploy.yml`).

```bash
npm install
npm run dev       # local dev server on http://localhost:5173
npm run build     # writes dist/ (single-file index.html + public/ assets)
npm run preview   # serve the production build locally
```

To test accounts and sync locally without touching the live Firebase project:

```bash
VITE_FIREBASE_EMULATOR=1 npm run dev
```

This switches `src/lib/cloud.ts` to the Firebase Auth (9099) and Firestore (8085) emulators.

### Subscriber counts

`scripts/update-subs.mjs` refreshes subscriber/view/video counts in `src/data/channels.json` from the **YouTube Data API v3**. `.github/workflows/update-subs.yml` runs it nightly (03:23 HKT) on one shard — 1/7 of channels, ~621 — so every channel updates weekly. Cost: `channels.list` is 1 quota unit per call of up to 50 ids, i.e. ~13 units/night against the 10,000/day free quota, and GitHub Pages itself is static hosting, so there is no server load to worry about. (Scraping channel pages instead would mean 4,346 heavy page loads and likely rate-limiting — the API avoids that.) Rarity, stars and rankings derive from `subs` at load time, so refreshed counts flow through automatically. After committing new counts, the workflow dispatches `deploy.yml` (pushes made with `GITHUB_TOKEN` don't trigger workflows).

One-time setup: in Google Cloud Console, enable **YouTube Data API v3**, create an API key restricted to that API, and add it as the repository Actions secret **`YOUTUBE_API_KEY`** (Settings → Secrets and variables → Actions). Never commit the key. Without the secret the nightly job skips itself with a notice. Manual runs: Actions → “Refresh subscriber counts” → Run workflow (`target`: `auto` / `all` / `0-6`, optional dry run). Locally: `YOUTUBE_API_KEY=… node scripts/update-subs.mjs --shard 0 --shards 7 [--dry-run]`.

## Configuration

- `src/firebase.config.ts`: public Firebase web app config (`apiKey`, `authDomain`, `projectId`, `appId`). Leave `apiKey` or `projectId` empty to disable accounts and run in visitor-only mode.
- `docs/ACCOUNTS-SETUP.md`: full setup guide — Firebase project, sign-in providers, authorized domains (`tecnf.github.io`), publishing `firestore.rules`, restricting the public API key, App Check, resolving the secret-scanning alert, and troubleshooting.
- `VITE_SITE_URL`: used for link-preview URLs in `index.html`. The deploy workflow sets it automatically; for another host, run `VITE_SITE_URL=https://your-address npm run build`.
- `VITE_FIREBASE_EMULATOR=1`: use local Firebase emulators (see above).

## Security

- **Firebase web API keys are public by design** — the browser bundle must include them to identify the project. Data is protected by `firestore.rules` (deny-by-default, each signed-in player can reach only `/saves/{uid}`), API and HTTP referrer restrictions in Google Cloud, and Firebase App Check, not by hiding the key. See `docs/ACCOUNTS-SETUP.md` §6.
- `.github/secret_scanning.yml` ignores `src/firebase.config.ts` so secret scanning does not re-flag that public key; keep real secrets out of that file.
- Dependency advisories are checked with `npm audit` (currently 0 vulnerabilities; Vite is pinned to 7.3.8 to fix the critical dev-server RCE GHSA-p4f5-76q4-ffq7). Because the dev server binds `0.0.0.0`, keep it patched.
- See `SECURITY.md` for the security policy and how to report a vulnerability.

## Repository layout

| Path | What it contains |
|---|---|
| `src/App.tsx` | main UI, tabs, game state, visit tracking |
| `src/components/` | pack screen, card faces, collection, ranking, achievements, about, account and share dialogs |
| `src/lib/gacha.ts` | rarities, odds, packs, unlock costs, duplicate points, save format |
| `src/lib/achievements.ts` | achievements, ranks and rewards |
| `src/lib/merge.ts` | 3-way merge of local and cloud saves |
| `src/lib/cloud.ts`, `src/lib/useCloud.ts` | Firebase Auth/Firestore SDK setup and sync loop |
| `src/firebase.config.ts` | public Firebase web config (see Security above) |
| `firestore.rules` | Firestore access rules — publish these in the Firebase console |
| `src/data/channels.json` | 4,346 channels: id, name, handle, category, region, subs, views, videos, description |
| `src/data/channels.ts`, `src/data/legacy.json` | channel loading and legacy save migration |
| `public/avatars/` | one headshot per channel, named by channel ID |
| `public/videos/` | the four most-viewed videos per channel, in 64 small JSON shards |
| `public/share.png` | link-preview image |
| `docs/ACCOUNTS-SETUP.md` | accounts, sync, API-key hardening and troubleshooting |
| `SECURITY.md` | security policy |
| `.github/workflows/deploy.yml` | publishes `dist/` to GitHub Pages on every push to `main` |
| `.github/secret_scanning.yml` | secret-scanning exclusion for the public Firebase web config |

## Content & deployment

- **Remove a channel:** delete its row in `src/data/channels.json` and its file in `public/avatars/`.
- **Deploy:** open a pull request to `main`; after merge, `.github/workflows/deploy.yml` runs `npm ci`, `npm run build`, and publishes `dist/` to GitHub Pages (`https://tecnf.github.io/kong-card/`).
- **Pages source must be “GitHub Actions”** (Settings → Pages → Build and deployment → Source), not “Deploy from a branch”. With the branch source, Pages serves the raw repo-root `index.html` — its `/src/main.tsx` script cannot run in a browser, so every visitor gets a blank white page, and the legacy branch deployment can overwrite the workflow's `dist/` deployment minutes later.
- **Roll back:** revert the merge commit on `main` (the workflow then redeploys the reverted code), or set `apiKey: ""` in `src/firebase.config.ts` and push to turn accounts off without taking the site down.

## Data & disclaimer

Channel names, subscriber/view counts and descriptions come from public YouTube channel pages, collected in **December 2026**, with the channel list also referenced from Wikidata and the 添達 KOL directory; categories are inferred from descriptions and may be imperfect. Card frames, card backs and pack art are designed for this site; channel avatars remain the property of their owners and are used only to identify channels; video thumbnails load directly from YouTube. Channel owners may request removal of their card.
