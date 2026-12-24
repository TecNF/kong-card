# 港咭 HK CARD

`npm install && npm run dev` runs the site; `npm run build` writes `dist/` (upload the whole folder, including `avatars/`).

- `src/lib/gacha.ts`: rarity thresholds, odds, unlock costs, special packs
- `src/data/channels.json`: 4,346 channels (id, name, handle, category, region, subs, views, videos, description)
- `public/videos/`: the four most-viewed videos per channel, in 64 small files
- `public/avatars/`: one headshot per channel, named by channel ID
- Remove a channel: delete its row in `channels.json` and its file in `public/avatars/`
- `.github/workflows/deploy.yml`: publishes to GitHub Pages on every push to `main`
