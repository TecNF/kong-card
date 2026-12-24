import LEGACY from "../data/legacy.json";
import { CHANNELS, CAT_LIST, CHANNEL_BY_ID, type Channel, type CatId, TOTAL_CARDS } from "../data/channels";

export type Rarity = "N" | "R" | "SR" | "SSR" | "UR";

export const RARITIES: Rarity[] = ["N", "R", "SR", "SSR", "UR"];

export interface RarityInfo {
  id: Rarity;
  label: string;
  min: number; // inclusive lower bound of subs
  weight: number; // pull weight (%)
  color: string;
  glow: string;
}

export const RARITY_INFO: Record<Rarity, RarityInfo> = {
  N: { id: "N", label: "NORMAL", min: 0, weight: 45, color: "#9aa4b2", glow: "rgba(154,164,178,.45)" },
  R: { id: "R", label: "RARE", min: 10_000, weight: 33, color: "#38bdf8", glow: "rgba(56,189,248,.55)" },
  SR: { id: "SR", label: "SUPER RARE", min: 100_000, weight: 15, color: "#c084fc", glow: "rgba(192,132,252,.6)" },
  SSR: { id: "SSR", label: "SPECIAL SR", min: 300_000, weight: 5.5, color: "#fbbf24", glow: "rgba(251,191,36,.65)" },
  UR: { id: "UR", label: "ULTRA RARE", min: 1_000_000, weight: 1.5, color: "#fb2ea5", glow: "rgba(251,46,165,.75)" },
};

export function rarityOf(subs: number): Rarity {
  if (subs >= RARITY_INFO.UR.min) return "UR";
  if (subs >= RARITY_INFO.SSR.min) return "SSR";
  if (subs >= RARITY_INFO.SR.min) return "SR";
  if (subs >= RARITY_INFO.R.min) return "R";
  return "N";
}

export function starsOf(subs: number): number {
  if (subs >= 4_000_000) return 10;
  if (subs >= 2_000_000) return 9;
  if (subs >= 1_200_000) return 8;
  if (subs >= 800_000) return 7;
  if (subs >= 500_000) return 6;
  if (subs >= 300_000) return 5;
  if (subs >= 150_000) return 4;
  if (subs >= 80_000) return 3;
  if (subs >= 10_000) return 2;
  return 1;
}

export function fmtSubs(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${v >= 10 ? Math.round(v) : v.toFixed(2).replace(/0$/, "")}M`;
  }
  if (n >= 1_000) return `${Math.round(n / 1000)}K`;
  return String(n);
}

export function fmtWan(n: number): string {
  if (n < 10_000) return n.toLocaleString("en-US");
  if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(1).replace(/\.0$/, "")}億`;
  return `${(n / 10_000).toFixed(n >= 1_000_000 ? 0 : 1).replace(/\.0$/, "")}萬`;
}

// ── packs ──────────────────────────────────────────────────────

export type SpecialId = "taiwan" | "legend";
export type PackTheme = "all" | CatId | SpecialId;

/** Premium packs are paid for on every card and have no permanent unlock. */
export interface SpecialPack {
  id: SpecialId;
  name: string;
  tagline: string;
  color: string;
  costPerDraw: number;
}

export const SPECIAL_PACKS: SpecialPack[] = [
  { id: "taiwan", name: "台灣包", tagline: "台灣頻道，每張都係 SR 或以上", color: "#34d399", costPerDraw: 50 },
  { id: "legend", name: "天王包", tagline: "30萬訂閱以上，只出 SSR／UR", color: "#fbbf24", costPerDraw: 100 },
];

/** Everything below is paid once and kept forever. */
export type UnlockId = "skip" | "draw5" | "draw10" | CatId;
export const PACK_UNLOCK_COST = 30;

export function unlockCost(id: UnlockId): number {
  if (id === "skip" || id === "draw5") return 10;
  if (id === "draw10") return 50;
  return PACK_UNLOCK_COST;
}

export const DRAW_COUNTS = [1, 5, 10] as const;

export function drawUnlock(count: number): UnlockId | null {
  return count === 5 ? "draw5" : count === 10 ? "draw10" : null;
}

export function drawCost(theme: PackTheme, count: number): number {
  return (SPECIAL_PACKS.find((p) => p.id === theme)?.costPerDraw ?? 0) * count;
}

/** The unlock a pack needs before it can be opened, if any. */
export function requiredUnlock(theme: PackTheme): UnlockId | null {
  return theme === "all" || theme === "taiwan" || theme === "legend" ? null : theme;
}

const poolCache = new Map<PackTheme, Channel[]>();

/** Ordinary packs hold Hong Kong channels only; Taiwan comes from special packs. */
export function poolFor(theme: PackTheme): Channel[] {
  let pool = poolCache.get(theme);
  if (!pool) {
    pool = CHANNELS.filter((c) => {
      if (theme === "anime") return c.cat === "anime";
      if (theme === "taiwan") return c.region === "TW";
      if (theme === "legend") return c.subs >= RARITY_INFO.SSR.min;
      return c.region === "HK" && (theme === "all" || c.cat === theme);
    });
    poolCache.set(theme, pool);
  }
  return pool;
}

export interface Odds {
  rarity: Rarity;
  count: number;
  pct: number;
}

/** Real odds for a pack: weights are rescaled over the rarities it contains. */
export function oddsFor(theme: PackTheme): Odds[] {
  const pool = poolFor(theme);
  const counts = RARITIES.map((r) => pool.filter((c) => rarityOf(c.subs) === r).length);
  const total = RARITIES.reduce((s, r, i) => s + (counts[i] ? RARITY_INFO[r].weight : 0), 0);
  return RARITIES.map((r, i) => ({
    rarity: r,
    count: counts[i],
    pct: counts[i] ? (RARITY_INFO[r].weight / total) * 100 : 0,
  }));
}

const rank = (c: Channel) => RARITIES.indexOf(rarityOf(c.subs));

function drawOne(pool: Channel[], floor: Rarity = "N"): Channel {
  const allowed = pool.filter((c) => rank(c) >= RARITIES.indexOf(floor));
  const from = allowed.length ? allowed : pool;
  const present = RARITIES.filter((r) => from.some((c) => rarityOf(c.subs) === r));
  let x = Math.random() * present.reduce((s, r) => s + RARITY_INFO[r].weight, 0);
  let rarity = present[present.length - 1];
  for (const r of present) {
    x -= RARITY_INFO[r].weight;
    if (x <= 0) {
      rarity = r;
      break;
    }
  }
  const tier = from.filter((c) => rarityOf(c.subs) === rarity);
  return tier[Math.floor(Math.random() * tier.length)];
}

export function guaranteeFor(count: number): Rarity {
  return count >= 10 ? "SR" : count >= 5 ? "R" : "N";
}

export function drawCards(theme: PackTheme, count: number): Channel[] {
  const pool = poolFor(theme);
  const cards = Array.from({ length: count }, () => drawOne(pool));
  const floor = guaranteeFor(count);
  if (!cards.some((c) => rank(c) >= RARITIES.indexOf(floor))) cards[count - 1] = drawOne(pool, floor);
  return cards;
}

// ── duplicates ─────────────────────────────────────────────────

/** Points for each spare copy. The last copy of a card is never traded. */
export const SPARE_VALUE: Record<Rarity, number> = { N: 1, R: 2, SR: 5, SSR: 15, UR: 50 };

export function sparesOf(s: SaveData, ids: string[] = Object.keys(s.owned)): { cards: number; points: number } {
  let cards = 0;
  let points = 0;
  for (const id of ids) {
    const n = (s.owned[id] ?? 0) - 1;
    if (n <= 0) continue;
    cards += n;
    points += n * SPARE_VALUE[rarityOf(CHANNEL_BY_ID[id].subs)];
  }
  return { cards, points };
}

export function applyTrade(s: SaveData, ids: string[] = Object.keys(s.owned)): SaveData {
  const { cards, points } = sparesOf(s, ids);
  if (!cards) return s;
  const owned = { ...s.owned };
  for (const id of ids) if (owned[id] > 1) owned[id] = 1;
  return bump({ ...s, owned, points: s.points + points }, { traded: cards });
}

// ── persistence ────────────────────────────────────────────────

/** Lifetime counters used by achievements. */
export type StatKey =
  | "five" | "ten" | "taiwan" | "legend" | "spent" | "traded" | "shares" | "details" | "videos" | "night"
  | "allNew" | "gold2" | "gold3" | "soloUR" | "twin" | "twoUR" | "earlyUR" | "noNew";
export type Stats = Partial<Record<StatKey, number>>;

export interface Days {
  last: string; // local date of the latest visit
  streak: number;
  best: number;
  total: number;
}

export interface SaveData {
  owned: Record<string, number>; // channel id -> copies
  got: Record<string, number>; // channel id -> when first drawn (unix seconds)
  favs: string[];
  ach: Record<string, number>; // achievement id -> when earned (unix seconds)
  stats: Stats;
  days: Days;
  draws: number;
  points: number;
  unlocked: UnlockId[];
  autoSkip: boolean;
  history: string[]; // last drawn ids, newest first
}

export const SAVE_KEY = "hkcard.save.v2";
const OLD_KEY = "hkcard.save.v1";
const UNLOCK_IDS: UnlockId[] = ["skip", "draw5", "draw10", ...CAT_LIST.map((c) => c.id)];
// one-time unlocks sold by an earlier version; refunded when the save loads
const REFUNDS: Record<string, number> = { multi: 20, taiwan: 50, legend: 100 };

export function emptySave(): SaveData {
  return { owned: {}, got: {}, favs: [], ach: {}, stats: {}, days: { last: "", streak: 0, best: 0, total: 0 }, draws: 0, points: 0, unlocked: [], autoSkip: false, history: [] };
}

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const isMap = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const counts = (v: unknown, known?: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(isMap(v) ? v : {}).map(([k, n]) => [k, count(n)] as const).filter(([k, n]) => n > 0 && (!known || known[k])));
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!CHANNEL_BY_ID[x]) : []);

/** Turn stored JSON of any version into a valid save, or null if it is not one. */
export function parseSave(raw: string | null): SaveData | null {
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
  if (!isMap(d) || !isMap(d.owned)) return null;
  const unlocked: string[] = Array.isArray(d.unlocked) ? d.unlocked : [];
  const days = isMap(d.days) ? d.days : {};
  return {
    owned: counts(d.owned, CHANNEL_BY_ID),
    got: counts(d.got, CHANNEL_BY_ID),
    favs: [...new Set(ids(d.favs))],
    ach: counts(d.ach),
    stats: counts(d.stats) as Stats,
    days: { last: typeof days.last === "string" ? days.last : "", streak: count(days.streak), best: count(days.best), total: count(days.total) },
    draws: count(d.draws),
    points: count(d.points) + unlocked.reduce((n, u) => n + (REFUNDS[u] ?? 0), 0),
    unlocked: UNLOCK_IDS.filter((u) => unlocked.includes(u)),
    autoSkip: d.autoSkip === true && unlocked.includes("skip"),
    history: ids(d.history).slice(0, 30),
  };
}

export function loadSave(): SaveData {
  try {
    const save = parseSave(localStorage.getItem(SAVE_KEY));
    if (save) return save;
    // carry over cards collected in the first version; points start at zero
    const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null");
    if (old?.owned) {
      const map = LEGACY as Record<string, string>;
      const fresh = emptySave();
      for (const [id, n] of Object.entries(old.owned as Record<string, number>)) if (map[id]) fresh.owned[map[id]] = n;
      return fresh;
    }
  } catch {
    /* unreadable save: start fresh */
  }
  return emptySave();
}

export function persist(d: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}

export const nowSec = () => Math.floor(Date.now() / 1000);

export function bump(s: SaveData, by: Stats): SaveData {
  const stats = { ...s.stats };
  for (const [k, n] of Object.entries(by) as [StatKey, number][]) if (n) stats[k] = (stats[k] ?? 0) + n;
  return { ...s, stats };
}

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Count today's visit once. */
export function applyVisit(s: SaveData, now = new Date()): SaveData {
  const today = dayKey(now);
  if (s.days.last >= today) return s;
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const streak = s.days.last === dayKey(y) ? s.days.streak + 1 : 1;
  return { ...s, days: { last: today, streak, best: Math.max(s.days.best, streak), total: s.days.total + 1 } };
}

export function applyDraw(s: SaveData, cards: Channel[], cost: number, theme: PackTheme): SaveData {
  const owned = { ...s.owned };
  const got = { ...s.got };
  let fresh = 0;
  for (const c of cards) {
    if (!owned[c.id]) {
      fresh++;
      got[c.id] = nowSec();
    }
    owned[c.id] = (owned[c.id] ?? 0) + 1;
  }
  const n = cards.length;
  const tiers = cards.map((c) => rarityOf(c.subs));
  const ur = tiers.filter((r) => r === "UR").length;
  const gold = ur + tiers.filter((r) => r === "SSR").length;
  const free = theme !== "legend"; // luck only counts where SSR is not certain
  return bump(
    {
      ...s,
      owned,
      got,
      draws: s.draws + n,
      points: s.points - cost + n,
      history: [...cards.map((c) => c.id), ...s.history].slice(0, 30),
    },
    {
      five: +(n === 5),
      ten: +(n === 10),
      taiwan: theme === "taiwan" ? n : 0,
      legend: theme === "legend" ? n : 0,
      spent: cost,
      night: +(new Date().getHours() < 5),
      allNew: +(n === 10 && fresh === 10),
      noNew: +(n === 10 && fresh === 0),
      gold2: +(free && n === 5 && gold >= 2),
      gold3: +(free && n === 10 && gold >= 3),
      soloUR: +(free && n === 1 && ur === 1),
      twoUR: +(free && ur >= 2),
      twin: +(new Set(cards.map((c) => c.id)).size < n),
      earlyUR: +(free && ur > 0 && s.draws < 30),
    },
  );
}

export function applyUnlock(s: SaveData, id: UnlockId): SaveData {
  const cost = unlockCost(id);
  if (s.unlocked.includes(id) || s.points < cost) return s;
  return bump({ ...s, points: s.points - cost, unlocked: [...s.unlocked, id], autoSkip: id === "skip" ? true : s.autoSkip }, { spent: cost });
}

export function toggleFav(s: SaveData, id: string): SaveData {
  return { ...s, favs: s.favs.includes(id) ? s.favs.filter((f) => f !== id) : [id, ...s.favs] };
}

export function uniqueOwned(d: SaveData): number {
  return Object.keys(d.owned).length;
}

export function completionPct(d: SaveData): number {
  return Math.round((uniqueOwned(d) / TOTAL_CARDS) * 1000) / 10;
}
