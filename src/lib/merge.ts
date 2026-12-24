import type { SaveData, Stats } from "./gacha";

const keys = (...maps: object[]) => [...new Set(maps.flatMap((m) => Object.keys(m)))];

/** Keep an entry both sides have, or one side added; drop what either side removed. */
const kept = (b: boolean, l: boolean, r: boolean) => (l && r) || (l !== r && !b);

/**
 * Three-way merge. `base` is what this device last agreed with the account, so
 * only the changes made here since then are added to `remote`. A visitor who
 * signs in has an empty base: everything they collected is added.
 */
export function merge3(base: SaveData, local: SaveData, remote: SaveData): SaveData {
  const num = (b = 0, l = 0, r = 0) => Math.max(0, r + l - b);

  const owned: Record<string, number> = {};
  const got: Record<string, number> = {};
  for (const id of keys(local.owned, remote.owned)) {
    const l = local.owned[id] ?? 0;
    const r = remote.owned[id] ?? 0;
    // two devices trading the same spares must never lose the card itself
    const n = Math.max(l && r ? 1 : 0, num(base.owned[id], l, r));
    if (!n) continue;
    owned[id] = n;
    const first = [local.got[id], remote.got[id]].filter(Boolean) as number[];
    if (first.length) got[id] = Math.min(...first);
  }

  const stats: Stats = {};
  for (const k of keys(local.stats, remote.stats) as (keyof Stats)[]) {
    const n = num(base.stats[k], local.stats[k], remote.stats[k]);
    if (n) stats[k] = n;
  }

  const ach: Record<string, number> = {};
  for (const k of keys(local.ach, remote.ach)) {
    if (kept(k in base.ach, k in local.ach, k in remote.ach)) ach[k] = Math.min(local.ach[k] ?? Infinity, remote.ach[k] ?? Infinity);
  }

  const set = <T extends string>(b: T[], l: T[], r: T[]) => [...new Set([...l, ...r])].filter((x) => kept(b.includes(x), l.includes(x), r.includes(x)));
  const drawn = Math.max(0, local.draws - base.draws);
  const later = local.days.last >= remote.days.last ? local.days : remote.days;

  return {
    owned,
    got,
    favs: set(base.favs, local.favs, remote.favs),
    ach,
    stats,
    days: { last: later.last, streak: later.streak, best: Math.max(local.days.best, remote.days.best), total: Math.max(local.days.total, remote.days.total) },
    draws: num(base.draws, local.draws, remote.draws),
    points: num(base.points, local.points, remote.points),
    unlocked: set(base.unlocked, local.unlocked, remote.unlocked),
    autoSkip: local.autoSkip !== base.autoSkip ? local.autoSkip : remote.autoSkip,
    history: [...local.history.slice(0, drawn), ...remote.history].slice(0, 30),
  };
}

/** Text that is equal for two saves with the same content, whatever the key order. */
export function canonical(s: SaveData): string {
  return JSON.stringify(s, (k, v) => {
    if (k === "favs" || k === "unlocked") return [...v].sort();
    if (v && typeof v === "object" && !Array.isArray(v)) return Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)));
    return v;
  });
}
