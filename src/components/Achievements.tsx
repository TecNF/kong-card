import { useMemo, useState } from "react";
import { Boxes, Check, CircleQuestionMark, Clover, Coins, Compass, Gem, Layers, Library, Package, type LucideIcon } from "lucide-react";
import { ACHIEVEMENTS, GROUPS, RANKS, factsOf, type Achievement, type GroupId, type Rank } from "../lib/achievements";
import type { SaveData } from "../lib/gacha";

const ICON: Record<GroupId, LucideIcon> = { draw: Layers, collect: Library, rarity: Gem, set: Boxes, pack: Package, points: Coins, luck: Clover, explore: Compass };

export function Medal({ a, on, size = 52 }: { a: Achievement; on: boolean; size?: number }) {
  const Icon = a.secret && !on ? CircleQuestionMark : ICON[a.group];
  const c = RANKS[a.rank].color;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size, color: on ? "#120d22" : "rgba(255,255,255,.55)" }}>
      <svg viewBox="0 0 52 52" className="absolute inset-0" aria-hidden="true">
        <path d="M26 3 46 14.500v23L26 49 6 37.500v-23z" fill={on ? c : "#1a1530"} stroke={c} strokeOpacity={on ? 1 : 0.55} strokeWidth="2.500" strokeLinejoin="round" />
        {on && <path d="M26 8.500 41.200 17.200v17.600L26 43.500 10.800 34.800V17.200z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.500" />}
      </svg>
      <Icon size={size * 0.4} className="relative" strokeWidth={2.300} />
    </span>
  );
}

type Show = "all" | "done" | "todo";

export default function Achievements({ save }: { save: SaveData }) {
  const [group, setGroup] = useState<GroupId | "all">("all");
  const [show, setShow] = useState<Show>("all");
  const facts = useMemo(() => factsOf(save), [save]);
  const done = ACHIEVEMENTS.filter((a) => save.ach[a.id]);

  const rows = ACHIEVEMENTS.filter((a) => (group === "all" || a.group === group) && (show === "all" || !!save.ach[a.id] === (show === "done")));

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-16 pt-6">
      <h2 className="font-serif-tc text-2xl font-black tracking-wider">成就</h2>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-sm text-white/75">
          已達成 <b className="text-lg text-amber-200">{done.length}</b> / {ACHIEVEMENTS.length}
        </p>
        <p className="font-display text-sm text-amber-200">{Math.floor((done.length / ACHIEVEMENTS.length) * 100)}%</p>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-amber-300" style={{ width: `${(done.length / ACHIEVEMENTS.length) * 100}%` }} />
      </div>
      <ul className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-3">
        {RANKS.map((r, i) => (
          <li key={r.name} className="rounded-xl border border-white/10 bg-white/[0.03] py-2 text-center">
            <b className="block text-sm" style={{ color: r.color }}>{r.name}</b>
            <span className="text-xs tabular-nums text-white/75">
              {done.filter((a) => a.rank === i).length}/{ACHIEVEMENTS.filter((a) => a.rank === (i as Rank)).length}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex gap-1.5">
        {([["all", "全部"], ["done", "已達成"], ["todo", "未達成"]] as [Show, string][]).map(([k, label]) => (
          <Chip key={k} on={show === k} color="#ffc845" onClick={() => setShow(k)}>{label}</Chip>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Chip on={group === "all"} onClick={() => setGroup("all")}>全部類別</Chip>
        {(Object.keys(GROUPS) as GroupId[]).map((g) => (
          <Chip key={g} on={group === g} onClick={() => setGroup(g)}>{GROUPS[g]}</Chip>
        ))}
      </div>

      <ul className="mt-5 grid gap-2.5 md:grid-cols-2">
        {rows.map((a) => {
          const at = save.ach[a.id];
          const hidden = a.secret && !at;
          const v = Math.min(a.value(facts), a.goal);
          return (
            <li key={a.id} data-ach={a.id} className={`ach-row flex items-center gap-3 rounded-2xl border p-3 ${at ? "border-white/20 bg-white/[0.07]" : "border-white/10 bg-white/[0.02]"}`}>
              <Medal a={a} on={!!at} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="truncate text-[15px] font-black">{hidden ? "隱藏成就" : a.name}</h3>
                  <span className="shrink-0 text-xs font-black" style={{ color: RANKS[a.rank].color }}>{RANKS[a.rank].name}</span>
                </div>
                <p className="text-xs leading-relaxed text-white/75">{hidden ? "達成之後先會揭曉" : a.desc}</p>
                {at ? (
                  <p className="mt-1 flex items-center gap-1 text-xs font-bold text-emerald-300">
                    <Check size={13} /> {new Date(at * 1000).toLocaleDateString("zh-HK")}
                    {a.reward ? <span className="text-amber-200">· 已得 {a.reward} pts</span> : null}
                  </p>
                ) : (
                  !hidden && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                        <div className="h-full rounded-full" style={{ width: `${(v / a.goal) * 100}%`, background: RANKS[a.rank].color }} />
                      </div>
                      <span className="text-xs tabular-nums text-white/75">{v.toLocaleString()}/{a.goal.toLocaleString()}</span>
                      {a.reward ? <span className="text-xs font-bold text-amber-200">+{a.reward} pts</span> : null}
                    </div>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length === 0 && <p className="rounded-2xl border border-dashed border-white/20 py-12 text-center text-sm text-white/70">呢度暫時未有成就</p>}
    </div>
  );
}

function Chip({ on, color = "#ff2e88", onClick, children }: { on: boolean; color?: string; onClick: () => void; children: string }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`chip rounded-full px-3.5 py-2 text-xs font-black ${on ? "active" : ""}`} style={{ ["--chip-c" as string]: color }}>
      {children}
    </button>
  );
}
