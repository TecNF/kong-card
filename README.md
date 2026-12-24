# Kong-Card

`npm install && npm run dev` runs the site; `npm run build` writes `dist/` (upload the whole folder, including `avatars/`).

- `docs/ACCOUNTS-SETUP.md`: how to switch on sign-in and sync between devices (off until you do), restrict the public Firebase web API key, set up App Check, and resolve the secret-scanning alert
- `src/lib/gacha.ts`: rarity thresholds, odds, unlock costs, special packs, points for duplicates
- `src/lib/achievements.ts`: all achievements, their ranks and rewards
- `src/lib/merge.ts`: how play on several devices is combined
- `src/data/channels.json`: 4,346 channels (id, name, handle, category, region, subs, views, videos, description)
- `public/videos/`: the four most-viewed videos per channel, in 64 small files
- `public/avatars/`: one headshot per channel, named by channel ID
- `public/share.png`: picture shown when the link is pasted into a chat
- Remove a channel: delete its row in `channels.json` and its file in `public/avatars/`
- `.github/workflows/deploy.yml`: publishes to GitHub Pages on every push to `main`
- Custom domain or another host: build with `VITE_SITE_URL=https://your-address npm run build` so link previews work
