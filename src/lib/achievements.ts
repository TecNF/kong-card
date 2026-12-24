import { CAT_LIST, CHANNELS, CHANNEL_BY_ID, RANKED, TOTAL_CARDS, type CatId, type Region } from "../data/channels";
import { RARITIES, nowSec, rarityOf, type Rarity, type SaveData } from "./gacha";

export type Rank = 0 | 1 | 2 | 3 | 4;
export const RANKS: { name: string; color: string }[] = [
  { name: "銅", color: "#d08a56" },
  { name: "銀", color: "#c3cedd" },
  { name: "金", color: "#fbbf24" },
  { name: "白金", color: "#5eead4" },
  { name: "鑽石", color: "#c4a1ff" },
];

export const GROUPS = {
  draw: "抽卡",
  collect: "收集",
  rarity: "稀有度",
  set: "套裝",
  pack: "卡包",
  points: "點數",
  luck: "運氣",
  explore: "探索",
} as const;
export type GroupId = keyof typeof GROUPS;

/** Everything about a save that achievements look at, worked out once. */
interface Facts {
  s: SaveData;
  unique: number;
  rarity: Record<Rarity, number>;
  cat: Record<CatId, number>;
  region: Record<Region, number>;
  mostCopies: number;
}

export interface Achievement {
  id: string;
  group: GroupId;
  rank: Rank;
  name: string;
  desc: string;
  goal: number;
  value: (f: Facts) => number;
  /** Points paid once, for set progress only. */
  reward?: number;
  secret?: boolean;
}

export const RARITY_TOTAL = Object.fromEntries(RARITIES.map((r) => [r, CHANNELS.filter((c) => rarityOf(c.subs) === r).length])) as Record<Rarity, number>;
export const CAT_TOTAL = Object.fromEntries(CAT_LIST.map((c) => [c.id, CHANNELS.filter((x) => x.cat === c.id).length])) as Record<CatId, number>;
export const REGION_TOTAL: Record<Region, number> = { HK: CHANNELS.filter((c) => c.region === "HK").length, TW: CHANNELS.filter((c) => c.region === "TW").length };

const TOP_HK = RANKED.filter((c) => c.region === "HK").slice(0, 10).map((c) => c.id);
const TOP_TW = RANKED.filter((c) => c.region === "TW").slice(0, 10).map((c) => c.id);
const have = (s: SaveData, ids: string[]) => ids.filter((id) => s.owned[id]).length;

type Step = [goal: number, rank: Rank, name: string];
const list: Achievement[] = [];
const series = (key: string, group: GroupId, desc: (n: string) => string, value: Achievement["value"], steps: Step[]) => {
  for (const [goal, rank, name] of steps) list.push({ id: `${key}-${goal}`, group, rank, name, desc: desc(goal.toLocaleString()), goal, value });
};
const once = (id: string, group: GroupId, rank: Rank, name: string, desc: string, value: Achievement["value"], goal = 1, secret = false) =>
  list.push({ id, group, rank, name, desc, goal, value, secret });

series("draws", "draw", (n) => `累計抽 ${n} 張卡`, (f) => f.s.draws, [
  [1, 0, "第一包"], [10, 0, "手指熱身"], [50, 0, "開始上癮"], [100, 1, "百抽達成"], [250, 1, "撕包機器"], [500, 1, "停唔到手"],
  [1000, 2, "千抽之路"], [2500, 2, "卡包工廠"], [5000, 3, "撕包宗師"], [10000, 4, "萬抽傳說"],
]);
series("five", "draw", (n) => `用 5 抽 ${n} 次`, (f) => f.s.stats.five ?? 0, [[1, 0, "一手五張"], [20, 1, "五張起跳"], [100, 2, "五抽常客"]]);
series("ten", "draw", (n) => `用 10 抽 ${n} 次`, (f) => f.s.stats.ten ?? 0, [[1, 0, "十連初體驗"], [10, 1, "十連愛好者"], [50, 2, "十連狂人"], [200, 3, "十連大師"], [500, 4, "十連之神"]]);

series("unique", "collect", (n) => `收集 ${n} 款唔同嘅卡`, (f) => f.unique, [
  [5, 0, "起步收藏"], [25, 0, "小小卡簿"], [50, 0, "半百收藏"], [100, 1, "百卡斬"], [250, 1, "卡簿滿瀉"], [500, 2, "收藏家"],
  [1000, 2, "千卡館長"], [1500, 3, "收藏大師"], [2000, 3, "博物館級"], [3000, 4, "傳說藏家"], [TOTAL_CARDS, 4, "圖鑑全開"],
]);
series("fav", "collect", (n) => `將 ${n} 張卡加入最愛`, (f) => f.s.favs.length, [[1, 0, "心頭好"], [10, 0, "十大至愛"], [50, 1, "博愛"]]);
series("copies", "collect", (n) => `同一張卡同時持有 ${n} 張`, (f) => f.mostCopies, [[3, 0, "又係你"], [5, 1, "有緣千里"], [10, 2, "命中註定"]]);
once("rainbow", "collect", 1, "彩虹收藏", "五種稀有度各有一張", (f) => RARITIES.filter((r) => f.rarity[r]).length, RARITIES.length);
once("allcats", "collect", 0, "樣樣都要", "九種屬性各有一張", (f) => CAT_LIST.filter((c) => f.cat[c.id]).length, CAT_LIST.length);
once("tophk", "collect", 4, "香港十大", "集齊香港訂閱最高嘅 10 個頻道", (f) => have(f.s, TOP_HK), 10);
once("toptw", "collect", 4, "台灣十大", "集齊台灣訂閱最高嘅 10 個頻道", (f) => have(f.s, TOP_TW), 10);

const rar = (r: Rarity, steps: Step[]) => series(`rar${r}`, "rarity", (n) => `收集 ${n} 款 ${r} 卡`, (f) => f.rarity[r], [...steps]);
rar("N", [[10, 0, "平凡之美"], [100, 0, "街坊之友"], [500, 1, "草根代言人"], [1000, 2, "群眾力量"], [RARITY_TOTAL.N, 4, "N 卡全制霸"]]);
rar("R", [[10, 0, "小有名氣"], [50, 0, "識貨之人"], [250, 1, "萬人迷"], [500, 2, "潛力發掘者"], [RARITY_TOTAL.R, 4, "R 卡全制霸"]]);
rar("SR", [[1, 0, "紫光乍現"], [10, 0, "十萬俱樂部"], [50, 1, "紫色收藏"], [250, 2, "紫氣東來"], [RARITY_TOTAL.SR, 4, "SR 卡全制霸"]]);
rar("SSR", [[1, 0, "見到金光"], [10, 1, "金碧輝煌"], [50, 2, "點石成金"], [150, 3, "黃金時代"], [RARITY_TOTAL.SSR, 4, "SSR 卡全制霸"]]);
rar("UR", [[1, 1, "百萬奇蹟"], [5, 2, "五大天王"], [20, 2, "星光大道"], [50, 3, "百萬殿堂"], [RARITY_TOTAL.UR, 4, "UR 卡全制霸"]]);

/** Set milestones: share of the set, points paid. Shared with the progress panel. */
const MILESTONES: { pct: number; rank: Rank; title: string; reward: number }[] = [
  { pct: 5, rank: 0, title: "入門", reward: 10 },
  { pct: 25, rank: 1, title: "愛好者", reward: 30 },
  { pct: 50, rank: 2, title: "達人", reward: 60 },
  { pct: 75, rank: 3, title: "大師", reward: 120 },
  { pct: 100, rank: 4, title: "全制霸", reward: 300 },
];
export interface CardSet {
  id: string;
  name: string;
  color: string;
  total: number;
  cat?: CatId;
  region?: Region;
}
export const SETS: CardSet[] = [
  ...CAT_LIST.map((c) => ({ id: c.id, name: c.name, color: c.color, total: CAT_TOTAL[c.id], cat: c.id })),
  { id: "HK", name: "香港頻道", color: "#fb7185", total: REGION_TOTAL.HK, region: "HK" },
  { id: "TW", name: "台灣頻道", color: "#34d399", total: REGION_TOTAL.TW, region: "TW" },
];
const setValue = (set: CardSet, f: Facts) => (set.cat ? f.cat[set.cat] : f.region[set.region!]);
for (const set of SETS) {
  for (const m of MILESTONES) {
    const goal = Math.ceil((set.total * m.pct) / 100);
    list.push({ id: `set-${set.id}-${m.pct}`, group: "set", rank: m.rank, name: `${set.name}${m.title}`, desc: `收集 ${goal.toLocaleString()} 款${set.name}卡（${m.pct}%）`, goal, value: (f) => setValue(set, f), reward: m.reward });
  }
}

const themes = (s: SaveData) => s.unlocked.filter((u) => u !== "skip" && u !== "draw5" && u !== "draw10").length;
series("themes", "pack", (n) => `解鎖 ${n} 款主題包`, (f) => themes(f.s), [[1, 0, "新口味"], [3, 0, "多元發展"], [6, 1, "口味廣泛"], [CAT_LIST.length, 2, "卡包舖老闆"]]);
once("skip", "pack", 0, "心急人", "解鎖跳過動畫", (f) => +f.s.unlocked.includes("skip"));
once("everything", "pack", 3, "全部解鎖", "解鎖所有功能同主題包", (f) => f.s.unlocked.length, CAT_LIST.length + 3);
series("taiwan", "pack", (n) => `喺台灣包抽 ${n} 張`, (f) => f.s.stats.taiwan ?? 0, [[1, 0, "飛去台灣"], [10, 1, "台灣常客"], [50, 2, "環島旅行"], [200, 3, "台灣通"]]);
series("legend", "pack", (n) => `喺天王包抽 ${n} 張`, (f) => f.s.stats.legend ?? 0, [[1, 1, "天王駕到"], [10, 2, "天王門生"], [50, 3, "天王經理人"], [200, 4, "造王者"]]);

series("hold", "points", (n) => `同時持有 ${n} pts`, (f) => f.s.points, [[50, 0, "有少少積蓄"], [200, 1, "小富由儉"], [500, 2, "儲蓄達人"], [1000, 3, "點數大亨"], [5000, 4, "富可敵國"]]);
series("spent", "points", (n) => `累計使用 ${n} pts`, (f) => f.s.stats.spent ?? 0, [[10, 0, "第一次消費"], [100, 0, "識使識食"], [500, 1, "豪客"], [2000, 2, "貴賓會員"], [10000, 4, "揮金如土"]]);
series("traded", "points", (n) => `將 ${n} 張重複卡換成點數`, (f) => f.s.stats.traded ?? 0, [[1, 0, "循環再用"], [50, 1, "環保先鋒"], [250, 2, "回收專家"], [1000, 3, "零浪費"]]);

const lucky = (id: Parameters<typeof stat>[0], rank: Rank, name: string, desc: string) => once(`luck-${id}`, "luck", rank, name, desc, stat(id), 1, true);
function stat(id: keyof SaveData["stats"]) {
  return (f: Facts) => f.s.stats[id] ?? 0;
}
lucky("soloUR", 3, "一擊即中", "單抽抽到 UR（天王包除外）");
lucky("earlyUR", 2, "新手運", "頭 30 抽之內抽到 UR（天王包除外）");
lucky("twoUR", 4, "雙喜臨門", "一次過抽到兩張 UR（天王包除外）");
lucky("gold2", 2, "金光閃閃", "5 抽入面有兩張 SSR 或以上（天王包除外）");
lucky("gold3", 3, "金到發光", "10 抽入面有三張 SSR 或以上（天王包除外）");
lucky("allNew", 0, "十全十美", "10 抽全部都係新卡");
lucky("noNew", 2, "似曾相識", "10 抽一張新卡都冇");
lucky("twin", 1, "孖生卡", "同一次抽到兩張一樣嘅卡");
lucky("night", 0, "夜貓子", "凌晨 12 點至 5 點開包");

series("days", "explore", (n) => `累計 ${n} 日嚟過`, (f) => f.s.days.total, [[2, 0, "再次見面"], [7, 0, "熟口熟面"], [30, 1, "老朋友"], [100, 2, "百日之約"], [365, 4, "一年之約"]]);
series("streak", "explore", (n) => `連續 ${n} 日嚟過`, (f) => f.s.days.best, [[3, 0, "三日連勝"], [7, 1, "全勤一週"], [14, 2, "兩週不斷"], [30, 3, "月度全勤"], [100, 4, "風雨不改"]]);
series("details", "explore", (n) => `睇 ${n} 次卡牌詳情`, (f) => f.s.stats.details ?? 0, [[1, 0, "好奇心"], [25, 0, "資料搜集"], [100, 1, "頻道研究員"], [500, 2, "行走百科"]]);
series("videos", "explore", (n) => `由卡牌打開 ${n} 次頻道或影片`, (f) => f.s.stats.videos ?? 0, [[1, 0, "去片"], [10, 0, "追片中"], [50, 1, "煲片王"], [200, 2, "演算法之友"]]);
series("shares", "explore", (n) => `分享或下載 ${n} 次抽卡圖`, (f) => f.s.stats.shares ?? 0, [[1, 0, "同你分享"], [10, 1, "宣傳大使"], [50, 2, "人肉廣告"]]);

export const ACHIEVEMENTS: readonly Achievement[] = list;
const BY_ID = new Map(list.map((a) => [a.id, a]));
export const achievementById = (id: string) => BY_ID.get(id);

export function factsOf(s: SaveData): Facts {
  const f: Facts = {
    s,
    unique: 0,
    rarity: { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 },
    cat: Object.fromEntries(CAT_LIST.map((c) => [c.id, 0])) as Record<CatId, number>,
    region: { HK: 0, TW: 0 },
    mostCopies: 0,
  };
  for (const id in s.owned) {
    const c = CHANNEL_BY_ID[id];
    if (!c) continue;
    f.unique++;
    f.rarity[rarityOf(c.subs)]++;
    f.cat[c.cat]++;
    f.region[c.region]++;
    if (s.owned[id] > f.mostCopies) f.mostCopies = s.owned[id];
  }
  return f;
}

/** Record newly earned achievements and pay their points. */
export function award(s: SaveData): SaveData {
  const f = factsOf(s);
  const fresh = list.filter((a) => !s.ach[a.id] && a.value(f) >= a.goal);
  if (!fresh.length) return s;
  const at = nowSec();
  return {
    ...s,
    ach: { ...s.ach, ...Object.fromEntries(fresh.map((a) => [a.id, at])) },
    points: s.points + fresh.reduce((n, a) => n + (a.reward ?? 0), 0),
  };
}

export function setProgress(s: SaveData) {
  const f = factsOf(s);
  return SETS.map((set) => {
    const n = setValue(set, f);
    const next = MILESTONES.find((m) => n < Math.ceil((set.total * m.pct) / 100));
    return { ...set, n, next: next && { goal: Math.ceil((set.total * next.pct) / 100), reward: next.reward } };
  });
}
