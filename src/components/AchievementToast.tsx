import { useEffect, useRef, useState } from "react";
import { RANKS, achievementById } from "../lib/achievements";
import { nowSec, type SaveData } from "../lib/gacha";
import { Medal } from "./Achievements";

/** Announces new achievements, held back while a pack is opening so the result is not given away. */
export default function AchievementToast({ save, hold, onOpen }: { save: SaveData; hold: boolean; onOpen: () => void }) {
  const seen = useRef(save.ach);
  const [queue, setQueue] = useState<string[]>([]);

  useEffect(() => {
    if (save.ach === seen.current) return;
    // older ones arrived from the account, not from play in this browser
    const fresh = Object.keys(save.ach).filter((id) => !seen.current[id] && achievementById(id) && nowSec() - save.ach[id] < 20);
    seen.current = save.ach;
    if (fresh.length) setQueue((q) => [...q, ...fresh]);
  }, [save]);

  const showing = !hold && queue.length > 0;
  useEffect(() => {
    if (!showing) return;
    const t = window.setTimeout(() => setQueue([]), 4500);
    return () => window.clearTimeout(t);
  }, [showing, queue]);

  if (!showing) return <div role="status" className="sr-only" />;
  // the best one leads; the rest are counted
  const all = queue.map((id) => achievementById(id)!).sort((a, b) => b.rank - a.rank);
  const a = all[0];
  const pts = all.reduce((n, x) => n + (x.reward ?? 0), 0);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 top-[100px] z-[60] flex justify-center sm:inset-x-auto sm:right-5 sm:top-[84px]">
      <button
        onClick={() => {
          setQueue([]);
          onOpen();
        }}
        className="toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border bg-[#15102a] p-3 text-left shadow-2xl sm:w-80"
        style={{ borderColor: RANKS[a.rank].color }}
      >
        <Medal a={a} on size={46} />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold" style={{ color: RANKS[a.rank].color }}>{RANKS[a.rank].name}成就達成</span>
          <span className="block truncate text-base font-black">{a.name}</span>
          <span className="block truncate text-xs text-white/80">
            {all.length > 1 ? `仲有另外 ${all.length - 1} 個成就` : a.desc}
            {pts ? ` · +${pts} pts` : ""}
          </span>
        </span>
      </button>
    </div>
  );
}
