import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Lock, X } from "lucide-react";
import type { Channel } from "../data/channels";
import type { PackTheme } from "../lib/gacha";
import { Avatar } from "./CardFace";

export interface PackOption {
  id: PackTheme;
  name: string;
  color: string;
  count: number;
  face: Channel;
  /** Points for a one-time unlock that is still needed. */
  unlock?: number;
  /** Points charged on every card. */
  perDraw?: number;
}

/** Phone pack selector: one button that opens a bottom sheet. */
export default function PackPicker({ packs, value, points, disabled, onPick }: { packs: PackOption[]; value: PackTheme; points: number; disabled: boolean; onPick: (id: PackTheme) => void }) {
  const [open, setOpen] = useState(false);
  const current = packs.find((p) => p.id === value)!;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-label={`揀卡包，而家係${current.name}`}
        className="flex w-full items-center gap-3 rounded-2xl border bg-white/[0.05] px-3 py-2.5 text-left disabled:opacity-60"
        style={{ borderColor: `${current.color}99` }}
      >
        <Face pack={current} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-black">{current.name}</span>
          <span className="block text-xs text-white/70">{status(current)}</span>
        </span>
        <span className="flex items-center gap-1 text-sm font-bold text-white/85">
          轉包 <ChevronDown size={18} />
        </span>
      </button>
      {open && (
        <Sheet
          packs={packs}
          value={value}
          points={points}
          onClose={() => setOpen(false)}
          onPick={(id) => {
            onPick(id);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function status(p: PackOption): string {
  const n = `${p.count.toLocaleString()} 張`;
  if (p.unlock) return `${n} · ${p.unlock} pts 解鎖`;
  if (p.perDraw) return `${n} · 每抽 ${p.perDraw} pts`;
  return `${n} · 免費抽`;
}

function Face({ pack }: { pack: PackOption }) {
  return (
    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2" style={{ borderColor: pack.color }}>
      <Avatar key={pack.id} ch={pack.face} className={`h-full w-full object-cover ${pack.unlock ? "brightness-50 grayscale" : ""}`} />
    </span>
  );
}

function Sheet({ packs, value, points, onClose, onPick }: { packs: PackOption[]; value: PackTheme; points: number; onClose: () => void; onPick: (id: PackTheme) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    // the sheet is phone-only: close it if the screen becomes wide
    const wide = window.matchMedia("(min-width: 640px)");
    const onWide = () => wide.matches && close.current();
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const groups = [
    { title: "可以免費抽", items: packs.filter((p) => !p.unlock && !p.perDraw) },
    { title: "每抽用點數", items: packs.filter((p) => p.perDraw) },
    { title: "未解鎖", items: packs.filter((p) => p.unlock) },
  ].filter((g) => g.items.length);

  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-[70] flex items-end" onClick={onClose}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="揀卡包"
        tabIndex={-1}
        className="sheet-in flex max-h-[82dvh] w-full flex-col rounded-t-3xl border-t border-white/15 bg-[#0d0a1c] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pl-5 pr-2">
          <h2 className="text-base font-black">揀卡包</h2>
          <span className="flex items-center gap-1">
            <span className="text-sm font-black text-amber-200">{points} pts</span>
            <button onClick={onClose} aria-label="關閉" className="grid h-11 w-11 place-items-center rounded-full text-white/85">
              <X size={20} />
            </button>
          </span>
        </div>
        <div className="overflow-y-auto overscroll-contain px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {groups.map((g) => (
            <section key={g.title} className="mb-3">
              <h3 className="px-2 pb-1 text-xs font-bold text-white/65">{g.title}</h3>
              <ul>
                {g.items.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => onPick(p.id)}
                      aria-current={p.id === value}
                      className={`flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left active:bg-white/10 ${p.id === value ? "bg-white/[0.08]" : ""}`}
                    >
                      <Face pack={p} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-black">{p.name}</span>
                        <span className="block text-xs text-white/65">{p.count.toLocaleString()} 張</span>
                      </span>
                      {p.unlock && (
                        <span className={`flex items-center gap-1 text-sm font-bold ${points >= p.unlock ? "text-amber-200" : "text-white/65"}`}>
                          <Lock size={13} /> {p.unlock} pts
                        </span>
                      )}
                      {p.perDraw && <span className="text-sm font-bold text-amber-200">{p.perDraw} pts</span>}
                      {p.id === value && <Check size={18} className="shrink-0 text-emerald-300" aria-label="已揀" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
