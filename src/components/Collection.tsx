import { memo, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Coins, Heart, Search, SlidersHorizontal } from "lucide-react";
import {
  CAT_LIST,
  CHANNELS,
  REGION_NAME,
  TOTAL_CARDS,
  type CatId,
  type Channel,
  type Region,
} from "../data/channels";

const CHANNELS_SORTED = [...CHANNELS].sort((a, b) => b.subs - a.subs);
import {
  RARITIES,
  RARITY_INFO,
  SPARE_VALUE,
  completionPct,
  rarityOf,
  type Rarity,
  sparesOf,
  type SaveData,
} from "../lib/gacha";
import { useGame } from "../lib/game";
import { CardFront } from "./CardFace";
import { PerRowControl } from "./PerRow";
import ChannelDetail from "./ChannelDetail";
import Modal from "./Modal";
import SetProgress from "./SetProgress";

const PAGE = 50;

type View = "owned" | "missing" | "all" | "fav";
type Sort = "rare" | "new" | "copies" | "name";
const VIEWS: [View, string][] = [["owned", "已收"], ["missing", "未收"], ["all", "全部"], ["fav", "最愛"]];
const SORTS: [Sort, string][] = [["rare", "稀有度"], ["new", "最新抽到"], ["copies", "重複最多"], ["name", "名稱"]];

interface Props {
  save: SaveData;
  perRow: number;
  onPerRow: (n: number) => void;
}

export default function Collection({ save, perRow, onPerRow }: Props) {
  const [q, setQ] = useState("");
  const [rarFilter, setRarFilter] = useState<Rarity | "ALL">("ALL");
  const [catFilter, setCatFilter] = useState<CatId | "ALL">("ALL");
  const [regionFilter, setRegionFilter] = useState<Region | "ALL">("ALL");
  const [view, setView] = useState<View>("owned");
  const [sort, setSort] = useState<Sort>("rare");
  const [filtering, setFiltering] = useState(false);
  const [trading, setTrading] = useState(false);
  const { trade } = useGame();
  const [detail, setDetail] = useState<Channel | null>(null);

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const favs = new Set(save.favs);
    const out = CHANNELS_SORTED.filter((c) => {
      if (rarFilter !== "ALL" && rarityOf(c.subs) !== rarFilter) return false;
      if (catFilter !== "ALL" && c.cat !== catFilter) return false;
      if (regionFilter !== "ALL" && c.region !== regionFilter) return false;
      if (view === "missing" && save.owned[c.id]) return false;
      if (view === "owned" && !save.owned[c.id]) return false;
      if (view === "fav" && !favs.has(c.id)) return false;
      if (kw && !(c.name.toLowerCase().includes(kw) || (c.handle ?? "").toLowerCase().includes(kw))) return false;
      return true;
    });
    // sorting is stable, so ties keep the rarest first
    if (sort === "new") out.sort((a, b) => (save.got[b.id] ?? 0) - (save.got[a.id] ?? 0));
    if (sort === "copies") out.sort((a, b) => (save.owned[b.id] ?? 0) - (save.owned[a.id] ?? 0));
    if (sort === "name") out.sort((a, b) => a.name.localeCompare(b.name, "zh-HK"));
    return out;
  }, [q, rarFilter, catFilter, regionFilter, view, sort, save.owned, save.got, save.favs]);
  const spare = useMemo(() => sparesOf(save), [save]);
  const active = +(rarFilter !== "ALL") + +(catFilter !== "ALL") + +(regionFilter !== "ALL");
  const clear = () => {
    setRarFilter("ALL");
    setCatFilter("ALL");
    setRegionFilter("ALL");
  };

  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [q, rarFilter, catFilter, regionFilter, view, sort]);

  // draw the first cards at once, then the rest without blocking taps or scrolling
  const ready = useDeferredValue(limit, 20);

  // whole rows only, so the last row is never left half empty
  const shown = Math.ceil(ready / perRow) * perRow;

  const ownedCount = (id: string) => save.owned[id] ?? 0;

  const filters = (
    <>
      <div className="flex flex-wrap gap-1.5">
        <FilterChip active={rarFilter === "ALL"} color="#ff2e88" label="全部稀有度" onClick={() => setRarFilter("ALL")} />
        {RARITIES.slice().reverse().map((r) => (
          <FilterChip key={r} active={rarFilter === r} color={RARITY_INFO[r].color} label={r} onClick={() => setRarFilter(rarFilter === r ? "ALL" : r)} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <FilterChip active={catFilter === "ALL"} color="#2ee6ff" label="全屬性" onClick={() => setCatFilter("ALL")} />
        {CAT_LIST.map((c) => (
          <FilterChip key={c.id} active={catFilter === c.id} color={c.color} label={c.name} onClick={() => setCatFilter(catFilter === c.id ? "ALL" : c.id)} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <FilterChip active={regionFilter === "ALL"} color="#34d399" label="全部地區" onClick={() => setRegionFilter("ALL")} />
        {(["HK", "TW"] as const).map((r) => (
          <FilterChip key={r} active={regionFilter === r} color="#34d399" label={REGION_NAME[r]} onClick={() => setRegionFilter(regionFilter === r ? "ALL" : r)} />
        ))}
      </div>
    </>
  );

  return (
    <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 pt-6">
      {/* header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif-tc text-2xl font-black tracking-wider">圖鑑 <span className="font-display text-xs tracking-[0.3em] text-white/45">COLLECTION</span></h2>
          <p className="mt-1 text-xs text-white/55">
            已收集 <b className="text-pink-300">{Object.keys(save.owned).length}</b> / {TOTAL_CARDS} 張（{completionPct(save)}%）· 點擊卡片睇詳情
          </p>
        </div>
      </div>

      <SetProgress
        save={save}
        onPick={(set) => {
          clear();
          if (set.cat) setCatFilter(set.cat);
          if (set.region) setRegionFilter(set.region);
        }}
      />

      {spare.cards > 0 && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] px-4 py-2.5">
          <p className="text-sm">
            <b>{spare.cards.toLocaleString()} 張重複卡</b> <span className="whitespace-nowrap text-white/75">可以換 {spare.points.toLocaleString()} pts</span>
          </p>
          <button onClick={() => setTrading(true)} className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-amber-300 px-4 text-sm font-black text-black hover:bg-amber-200">
            <Coins size={15} /> 換點數
          </button>
        </div>
      )}

      <div className="mb-3 grid grid-cols-4 gap-1 rounded-full border border-white/15 p-1 sm:max-w-md">
        {VIEWS.map(([k, label]) => (
          <button key={k} onClick={() => setView(k)} aria-pressed={view === k} className={`h-10 rounded-full text-sm font-black ${view === k ? "bg-pink-500/30 text-white" : "text-white/75 hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mb-3 flex gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="搜尋頻道"
            placeholder="搜尋頻道"
            className="h-11 w-full rounded-full border border-white/15 bg-white/[0.05] pl-10 pr-3 text-base outline-none placeholder:text-white/55 focus:border-pink-400 sm:text-sm"
          />
        </div>
        <button onClick={() => setFiltering(true)} aria-haspopup="dialog" className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold sm:hidden ${active ? "border-pink-400 bg-pink-500/20" : "border-white/15"}`}>
          <SlidersHorizontal size={16} /> 篩選{active ? ` ${active}` : ""}
        </button>
      </div>
      <div className="mb-4 hidden space-y-2.5 sm:block">{filters}</div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-white/75">
          {list.length.toLocaleString()} 張
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="排序" className="h-10 rounded-full border border-white/15 bg-[#14102a] px-3 text-sm font-bold text-white">
            {SORTS.map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>
        <PerRowControl value={perRow} onChange={onPerRow} />
      </div>
      <div className="grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
        {list.slice(0, shown).map((c) => (
          <GridCard key={c.id} ch={c} fav={save.favs.includes(c.id)} copies={ownedCount(c.id)} onOpen={setDetail} />
        ))}
      </div>
      {list.length > shown && (
        <div className="mt-8 text-center">
          <button onClick={() => setLimit((n) => n + PAGE)} className="btn-ghost rounded-full px-6 py-3 text-sm font-black">
            載入多 {Math.min(PAGE, list.length - shown)} 張
          </button>
        </div>
      )}
      {list.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center text-sm text-white/45">
          {view === "owned" && Object.keys(save.owned).length === 0 ? "你仲未有卡 · 去「開包」抽第一張啦" : view === "fav" && !active && !q ? "撳入卡牌再撳「加入最愛」，就會喺呢度見到" : "冇符合條件嘅卡 · 調整下篩選啦"}
        </div>
      )}

      {filtering && (
        <Modal title="篩選" onClose={() => setFiltering(false)}>
          <div className="filter-sheet space-y-5">{filters}</div>
          <div className="mt-6 flex gap-2">
            <button onClick={clear} disabled={!active} className="btn-ghost h-12 flex-1 rounded-xl text-sm font-bold disabled:opacity-50">清除</button>
            <button onClick={() => setFiltering(false)} className="btn-primary h-12 flex-[2] rounded-xl text-base font-black text-white">睇 {list.length.toLocaleString()} 張</button>
          </div>
        </Modal>
      )}
      {trading && (
        <Modal title="重複卡換點數" onClose={() => setTrading(false)}>
          <p className="text-sm leading-relaxed text-white/85">
            將 <b>{spare.cards.toLocaleString()} 張</b>重複卡換成 <b className="text-amber-200">{spare.points.toLocaleString()} pts</b>。每款卡都會留返一張，圖鑑唔會少咗。
          </p>
          <ul className="mt-4 grid grid-cols-5 gap-1.5 text-center">
            {RARITIES.slice().reverse().map((r) => (
              <li key={r} className="rounded-xl border border-white/12 py-2">
                <b className="block text-sm" style={{ color: RARITY_INFO[r].color }}>{r}</b>
                <span className="text-xs text-white/80">{SPARE_VALUE[r]} pts</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex gap-2">
            <button onClick={() => setTrading(false)} className="btn-ghost h-12 flex-1 rounded-xl text-sm font-bold">取消</button>
            <button
              onClick={() => {
                trade();
                setTrading(false);
              }}
              className="btn-primary h-12 flex-[2] rounded-xl text-base font-black text-white"
            >
              換 {spare.points.toLocaleString()} pts
            </button>
          </div>
        </Modal>
      )}
      {detail && <ChannelDetail ch={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

/** One grid cell. Memoised so "load more" and opening a card do not redraw the cards already there. */
const GridCard = memo(function GridCard({ ch, copies, fav, onOpen }: { ch: Channel; fav: boolean; copies: number; onOpen: (ch: Channel) => void }) {
  const rar = rarityOf(ch.subs);
  return (
    <button onClick={() => onOpen(ch)} aria-label={copies ? ch.name : "未收集"} className="group relative text-left">
      <div className="transition-transform duration-200 group-hover:-translate-y-1.5">
        {copies > 0 ? <CardFront ch={ch} still /> : <div className="card-missing">?</div>}
      </div>
      {copies > 1 && (
        <span className="absolute -right-1.5 -top-1.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-purple-600 px-1 text-[10px] font-black text-white shadow-lg">
          ×{copies}
        </span>
      )}
      <span className="absolute -left-1.5 -top-1.5 z-10 rounded px-1 text-[9px] font-black text-black/85 shadow" style={{ background: RARITY_INFO[rar].color }}>
        {rar}
      </span>
      {fav && (
        <span className="absolute -bottom-1 -right-1 z-10 grid h-5 w-5 place-items-center rounded-full bg-pink-500 text-white" aria-label="最愛">
          <Heart size={11} fill="currentColor" />
        </span>
      )}
    </button>
  );
});

function FilterChip({ active, color, label, onClick }: { active: boolean; color: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`chip rounded-full px-3 py-1 text-[11px] font-black ${active ? "active" : ""}`} style={{ ["--chip-c" as string]: color }}>
      {label}
    </button>
  );
}
