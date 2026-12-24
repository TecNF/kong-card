import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { setProgress, type CardSet } from "../lib/achievements";
import type { SaveData } from "../lib/gacha";

/** Progress for every category and region, with the points for the next milestone. */
export default function SetProgress({ save, onPick }: { save: SaveData; onPick: (set: CardSet) => void }) {
  const [open, setOpen] = useState(false);
  const sets = useMemo(() => setProgress(save), [save]);
  return (
    <section className="mb-4 rounded-2xl border border-white/12 bg-white/[0.03]">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left">
        <span className="text-sm font-black">套裝進度</span>
        <span className="flex items-center gap-1.5 text-xs text-white/75">
          儲到指定張數有 pts 獎勵 <ChevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && (
        <ul className="grid gap-x-6 px-2 pb-2 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((s) => (
            <li key={s.id}>
              <button onClick={() => onPick(s)} className="w-full rounded-xl px-2 py-2 text-left hover:bg-white/[0.06]">
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <b style={{ color: s.color }}>{s.name}</b>
                  <span className="text-xs tabular-nums text-white/80">
                    {s.n.toLocaleString()}/{s.total.toLocaleString()}
                  </span>
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/12">
                  <span className="block h-full rounded-full" style={{ width: `${(s.n / s.total) * 100}%`, background: s.color }} />
                </span>
                <span className="mt-1 block text-xs text-white/70">
                  {s.next ? (
                    <>
                      再收 {(s.next.goal - s.n).toLocaleString()} 款 <b className="text-amber-200">+{s.next.reward} pts</b>
                    </>
                  ) : (
                    "已經集齊"
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
