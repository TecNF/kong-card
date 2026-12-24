import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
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
  completionPct,
  rarityOf,
  type Rarity,
  type SaveData,
} from "../lib/gacha";
import { CardFront } from "./CardFace";
import ChannelDetail from "./ChannelDetail";

const PAGE = 60;

interface Props {
  save: SaveData;
}

export default function Collection({ save }: Props) {
  const [q, setQ] = useState("");
  const [rarFilter, setRarFilter] = useState<Rarity | "ALL">("ALL");
  const [catFilter, setCatFilter] = useState<CatId | "ALL">("ALL");
  const [regionFilter, setRegionFilter] = useState<Region | "ALL">("ALL");
  const [view, setView] = useState<"all" | "owned" | "missing">("all");
  const [detail, setDetail] = useState<Channel | null>(null);

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return CHANNELS_SORTED.filter((c) => {
      if (rarFilter !== "ALL" && rarityOf(c.subs) !== rarFilter) return false;
      if (catFilter !== "ALL" && c.cat !== catFilter) return false;
      if (regionFilter !== "ALL" && c.region !== regionFilter) return false;
      if (view === "missing" && save.owned[c.id]) return false;
      if (view === "owned" && !save.owned[c.id]) return false;
      if (kw && !(c.name.toLowerCase().includes(kw) || (c.handle ?? "").toLowerCase().includes(kw))) return false;
      return true;
    });
  }, [q, rarFilter, catFilter, regionFilter, view, save.owned]);

  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [q, rarFilter, catFilter, regionFilter, view]);

  const ownedCount = (id: string) => save.owned[id] ?? 0;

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
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋頻道／handle…"
            className="w-56 rounded-full border border-white/12 bg-white/[0.05] py-2 pl-9 pr-3 text-xs outline-none placeholder:text-white/35 focus:border-pink-400/60"
          />
        </div>
      </div>

      {/* filters */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        <FilterChip active={rarFilter === "ALL"} color="#ff2e88" label="全部稀有度" onClick={() => setRarFilter("ALL")} />
        {RARITIES.slice().reverse().map((r) => (
          <FilterChip key={r} active={rarFilter === r} color={RARITY_INFO[r].color} label={r} onClick={() => setRarFilter(rarFilter === r ? "ALL" : r)} />
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <FilterChip active={catFilter === "ALL"} color="#2ee6ff" label="全屬性" onClick={() => setCatFilter("ALL")} />
        {CAT_LIST.map((c) => (
          <FilterChip key={c.id} active={catFilter === c.id} color={c.color} label={c.name} onClick={() => setCatFilter(catFilter === c.id ? "ALL" : c.id)} />
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {(["HK", "TW"] as const).map((r) => (
          <FilterChip key={r} active={regionFilter === r} color="#34d399" label={REGION_NAME[r]} onClick={() => setRegionFilter(regionFilter === r ? "ALL" : r)} />
        ))}
        <span className="mx-1 h-4 w-px bg-white/15" />
        <FilterChip active={view === "owned"} color="#ffc845" label="只睇已收" onClick={() => setView(view === "owned" ? "all" : "owned")} />
        <FilterChip active={view === "missing"} color="#ffc845" label="只睇未收" onClick={() => setView(view === "missing" ? "all" : "missing")} />
        <span className="ml-auto text-xs text-white/60">{list.length.toLocaleString()} 張</span>
      </div>

      {/* grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {list.slice(0, limit).map((c) => {
          const owned = ownedCount(c.id) > 0;
          const rar = rarityOf(c.subs);
          return (
            <button key={c.id} onClick={() => setDetail(c)} className="group relative text-left">
              <div className={`transition-transform duration-200 group-hover:-translate-y-1.5 ${owned ? "" : "silhouette"}`}>
                <CardFront ch={c} />
              </div>
              {!owned && (
                <div className="absolute inset-0 grid place-items-center">
                  <span className="font-display text-3xl text-white/60">?</span>
                </div>
              )}
              {owned && ownedCount(c.id) > 1 && (
                <span className="absolute -right-1.5 -top-1.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-purple-600 px-1 text-[10px] font-black text-white shadow-lg">
                  ×{ownedCount(c.id)}
                </span>
              )}
              <span
                className="absolute -left-1.5 -top-1.5 z-10 rounded px-1 text-[9px] font-black text-black/85 shadow"
                style={{ background: RARITY_INFO[rar].color }}
              >
                {rar}
              </span>
            </button>
          );
        })}
      </div>
      {list.length > limit && (
        <div className="mt-8 text-center">
          <button onClick={() => setLimit((n) => n + PAGE)} className="btn-ghost rounded-full px-6 py-3 text-sm font-black">
            再睇 {Math.min(PAGE, list.length - limit)} 張
          </button>
        </div>
      )}
      {list.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center text-sm text-white/45">
          冇符合條件嘅卡 · 調整下篩選啦
        </div>
      )}

      {detail && <ChannelDetail ch={detail} copies={ownedCount(detail.id)} onClose={() => setDetail(null)} />}
    </div>
  );
}

function FilterChip({ active, color, label, onClick }: { active: boolean; color: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`chip rounded-full px-3 py-1 text-[11px] font-black ${active ? "active" : ""}`} style={{ ["--chip-c" as string]: color }}>
      {label}
    </button>
  );
}
