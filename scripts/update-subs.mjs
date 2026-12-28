#!/usr/bin/env node
// Refresh subscriber / view / video counts in src/data/channels.json from the
// YouTube Data API v3.
//
// Why the official API and not page scraping: the API's channels.list costs
// 1 quota unit per call of up to 50 ids, so all 4,346 channels cost ~87 units
// (free quota is 10,000/day) and finish in seconds. Scraping 4,346 channel
// pages would move gigabytes, take hours, and get the runner rate-limited.
//
// Channels are updated in shards: run one shard per night (index mod 7) and
// every channel is refreshed once a week (~621 channels / ~13 units a night).
// Subscriber counts move slowly relative to the rarity thresholds, so a
// weekly refresh is plenty; rarity, stars and rankings are all derived from
// these numbers at load time, so they follow automatically.
//
// Usage:
//   YOUTUBE_API_KEY=... node scripts/update-subs.mjs [--shard N] [--shards M]
//                                                    [--all] [--dry-run]
//                                                    [--file path]
// Env: YOUTUBE_API_KEY (required), YOUTUBE_API_BASE (default
// https://www.googleapis.com/youtube/v3 — overridable for tests).

import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const has = (name) => args.includes(name);

const file = opt("--file", "src/data/channels.json");
const shards = has("--all") ? 1 : Math.max(1, Number(opt("--shards", "7")) || 7);
const shard = has("--all") ? 0 : Number(opt("--shard", "0")) || 0;
const dryRun = has("--dry-run");

if (!Number.isInteger(shard) || shard < 0 || shard >= shards) {
  console.error(`Invalid --shard ${shard} for --shards ${shards}`);
  process.exit(2);
}

const apiKey = process.env.YOUTUBE_API_KEY ?? "";
const apiBase = (process.env.YOUTUBE_API_BASE ?? "https://www.googleapis.com/youtube/v3").replace(/\/+$/, "");
if (!apiKey) {
  console.error(
    "YOUTUBE_API_KEY is not set. Create a key for the YouTube Data API v3 " +
      "(Google Cloud Console) and store it as the repo Actions secret " +
      "YOUTUBE_API_KEY — never commit the key itself.",
  );
  process.exit(2);
}

const rows = JSON.parse(readFileSync(file, "utf8"));
if (!Array.isArray(rows)) {
  console.error(`${file} is not a JSON array`);
  process.exit(2);
}

// Row layout (see src/data/channels.ts): [id, name, handle, cat, region,
// subs, views, videos, desc]. Update indices 5, 6, 7 from `statistics`.
const SUBS = 5, VIEWS = 6, VIDEOS = 7;
const selected = rows.filter((_, i) => i % shards === shard);
console.log(`Shard ${shard}/${shards}: ${selected.length} of ${rows.length} channels${dryRun ? " (dry run)" : ""}`);

const BATCH = 50; // API limit per channels.list call
let updated = 0;
let changed = 0;
let failedBatches = 0;

for (let b = 0; b < selected.length; b += BATCH) {
  const batch = selected.slice(b, b + BATCH);
  const url = `${apiBase}/channels?part=statistics&id=${batch.map((r) => r[0]).join(",")}&key=${apiKey}`;
  let items;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    items = (await res.json()).items ?? [];
  } catch (e) {
    failedBatches++;
    console.error(`Batch at ${b} failed: ${e.message} (continuing with the rest)`);
    continue;
  }
  const byId = new Map(items.map((it) => [it.id, it.statistics ?? {}]));
  for (const row of batch) {
    const s = byId.get(row[0]);
    if (!s) continue; // deleted/private channel: keep stored numbers
    updated++;
    const next = [
      // Channels that hide their subscriber count report no number: keep ours.
      !s.hiddenSubscriberCount && s.subscriberCount != null ? Number(s.subscriberCount) : row[SUBS],
      s.viewCount != null ? Number(s.viewCount) : row[VIEWS],
      s.videoCount != null ? Number(s.videoCount) : row[VIDEOS],
    ];
    const fields = [SUBS, VIEWS, VIDEOS];
    fields.forEach((idx, k) => {
      if (Number.isFinite(next[k]) && next[k] !== row[idx]) {
        row[idx] = next[k];
        changed++;
      }
    });
  }
}

console.log(
  `Received statistics for ${updated} channels, ${changed} values changed, ${failedBatches} batch(es) failed.`,
);

if (failedBatches > 0 && updated === 0) {
  console.error("Every batch failed — writing nothing.");
  process.exit(1);
}

if (!dryRun) {
  // Same compact, no-trailing-newline format as the committed file, so the
  // git diff only shows the numbers that actually changed.
  writeFileSync(file, JSON.stringify(rows));
  console.log(`Wrote ${file}`);
} else {
  console.log("Dry run: file not written.");
}
if (failedBatches > 0) console.log(`::warning::${failedBatches} batch(es) failed; those channels refresh next cycle.`);
