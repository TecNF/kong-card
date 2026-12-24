import { useState } from "react";
import { Avatar } from "./CardFace";
import { CATEGORIES, CHANNELS, REGION_NAME, channelUrl, type Channel, type Region } from "../data/channels";
import { RARITY_INFO, fmtWan, rarityOf, type SaveData } from "../lib/gacha";
import { ExternalLink, Trophy } from "lucide-react";

const SORTED = [...CHANNELS].sort((a, b) => b.subs - a.subs);
const MAX_SUBS = SORTED[0]?.subs ?? 1;

export default function Ranking({ save }: { save: SaveData }) {
  const [region, setRegion] = useState<Region>("HK");
  const [limit, setLimit] = useState(100);
  const list = SORTED.filter((c) => c.region === region);
  return (
    <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-16 pt-6">
      <div className="mb-5">
        <h2 className="font-serif-tc text-2xl font-black tracking-wider">
          訂閱排行榜 <span className="font-display text-xs tracking-[0.3em] text-white/45">RANKING</span>
        </h2>
        <p className="mt-1 text-xs text-white/55">
          {REGION_NAME[region]} {list.length.toLocaleString()} 個收錄頻道，按訂閱人數排序（2026年12月）
        </p>
        <div className="mt-3 flex gap-2">
          {(["HK", "TW"] as const).map((r) => (
            <button
              key={r}
              aria-pressed={region === r}
              onClick={() => {
                setRegion(r);
                setLimit(100);
              }}
              className={`chip rounded-full px-4 py-1.5 text-xs font-black ${region === r ? "active" : ""}`}
            >
              {REGION_NAME[r]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10">
        {list.slice(0, limit).map((c, i) => (
          <RankRow key={c.id} ch={c} rank={i + 1} owned={!!save.owned[c.id]} copies={save.owned[c.id] ?? 0} />
        ))}
      </div>
      {list.length > limit && (
        <div className="mt-6 text-center">
          <button onClick={() => setLimit((n) => n + 100)} className="btn-ghost rounded-full px-6 py-3 text-sm font-black">
            再睇 100 個
          </button>
        </div>
      )}
    </div>
  );
}

function RankRow({ ch, rank, owned, copies }: { ch: Channel; rank: number; owned: boolean; copies: number }) {
  const rar = rarityOf(ch.subs);
  const cat = CATEGORIES[ch.cat];
  const pct = Math.round((ch.subs / MAX_SUBS) * 100);
  return (
    <div
      className="flex items-center gap-3 border-b border-white/6 bg-white/[0.02] px-4 py-2.5 transition-colors last:border-b-0 hover:bg-white/[0.06]"
      style={{ opacity: owned ? 1 : 0.72 }}
    >
      <span className={`w-9 shrink-0 text-right font-display text-sm ${rank <= 3 ? "text-amber-300" : "text-white/40"}`}>
        {rank <= 3 ? <Trophy size={15} className="ml-auto mb-0.5 text-amber-300" /> : null}
        {rank}
      </span>
      <span className="w-10 shrink-0 rounded px-1 py-0.5 text-center text-[10px] font-black text-black" style={{ background: RARITY_INFO[rar].color }}>
        {rar}
      </span>
      <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full">
        <Avatar ch={ch} className="h-full w-full object-cover" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold">
          {ch.name}
          {copies > 1 && <span className="ml-1.5 rounded-full bg-pink-500/25 px-1.5 text-[10px] font-black text-pink-200">×{copies}</span>}
        </div>
        <div className="mt-1 h-1 w-full max-w-64 overflow-hidden rounded-full bg-white/8">
          <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 1.5)}%`, background: `linear-gradient(90deg, ${cat.color}, ${RARITY_INFO[rar].color})` }} />
        </div>
      </div>
      <span className="hidden w-16 shrink-0 text-center text-[11px] text-white/40 sm:block">{cat.name}</span>
      <span className="w-20 shrink-0 text-right font-display text-xs" style={{ color: RARITY_INFO[rar].color }}>
        {fmtWan(ch.subs)}
      </span>
      <a
        href={channelUrl(ch)}
        target="_blank"
        rel="noreferrer noopener"
        className="shrink-0 rounded-full p-1.5 text-white/40 hover:bg-white/10 hover:text-pink-300"
        title="去 YouTube"
      >
        <ExternalLink size={14} />
      </a>
    </div>
  );
}
