import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

const KEY = "hkcard.perRow";
const MIN = 2;
const MAX = 8;
const DEFAULT = 5;

/** Cards per row, shared by the draw results and the collection. */
export function usePerRow(): [number, (n: number) => void] {
  const [n, setN] = useState(() => {
    try {
      const v = Number(localStorage.getItem(KEY));
      return Number.isInteger(v) && v >= MIN && v <= MAX ? v : DEFAULT;
    } catch {
      return DEFAULT;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(n));
    } catch {
      /* ignore */
    }
  }, [n]);
  return [n, (v) => setN(Math.min(MAX, Math.max(MIN, v)))];
}

export function PerRowControl({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const btn = "grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-wash-strong disabled:opacity-30";
  return (
    <div role="group" aria-label="每行卡牌數目" className="flex items-center rounded-full border border-line-15 bg-wash pl-3 text-xs font-bold text-ink-80">
      每行
      <button className={btn} onClick={() => onChange(value - 1)} disabled={value <= MIN} aria-label="每行少一張">
        <Minus size={15} />
      </button>
      <span className="w-8 text-center text-sm font-black text-ink" aria-live="polite">
        {value} 張
      </span>
      <button className={btn} onClick={() => onChange(value + 1)} disabled={value >= MAX} aria-label="每行多一張">
        <Plus size={15} />
      </button>
    </div>
  );
}
