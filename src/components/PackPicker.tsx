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

const MENU_ID = "pack-picker-menu";

/** Pack selector for all devices: bottom sheet on phones, dropdown menu on larger screens. */
export default function PackPicker({ packs, value, points, disabled, onPick }: { packs: PackOption[]; value: PackTheme; points: number; disabled: boolean; onPick: (id: PackTheme) => void }) {
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const current = packs.find((p) => p.id === value)!;
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const sync = () => setWide(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);

    if (wide) {
      // Dropdown: light dismiss on any tap/click outside the trigger or menu.
      const onOutside = (e: PointerEvent) => {
        const t = e.target as Node;
        if (!panel.current?.contains(t) && !trigger.current?.contains(t)) setOpen(false);
      };
      document.addEventListener("pointerdown", onOutside);
      return () => {
        window.removeEventListener("keydown", onKey);
        document.removeEventListener("pointerdown", onOutside);
      };
    }

    // Phone sheet: modal backdrop, scroll lock, and close if the screen becomes wide.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const mq = window.matchMedia("(min-width: 640px)");
    const onWide = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = overflow;
      mq.removeEventListener("change", onWide);
      window.removeEventListener("keydown", onKey);
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open, wide]);

  const select = (id: PackTheme) => {
    onPick(id);
    close();
  };

  const menu = (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pl-5 pr-2 sm:px-4">
        <h2 className="text-base font-black">揀卡包</h2>
        <span className="flex items-center gap-1">
          <span className="text-sm font-bold text-amber-200">{points} pts</span>
          <button onClick={close} aria-label="關閉" className="grid h-11 w-11 place-items-center rounded-full text-white/85 hover:bg-white/10">
            <X size={20} />
          </button>
        </span>
      </div>
      <PackList packs={packs} value={value} points={points} onPick={select} />
    </>
  );

  return (
    <div className="relative w-full">
      <button
        ref={trigger}
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? MENU_ID : undefined}
        aria-label={`揀卡包，而家係${current.name}`}
        className="flex w-full items-center gap-3 rounded-2xl border bg-white/[0.05] px-3 py-2.5 text-left hover:bg-white/[0.09] disabled:opacity-60"
        style={{ borderColor: `${current.color}99` }}
      >
        <Face pack={current} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-black">{current.name}</span>
          <span className="block text-xs text-white/70">{status(current)}</span>
        </span>
        <span className="flex items-center gap-1 text-sm font-bold text-white/85">
          轉包 <ChevronDown size={18} className={open ? "rotate-180 transition-transform" : "transition-transform"} />
        </span>
      </button>

      {open && wide && (
        <div
          id={MENU_ID}
          ref={panel}
          role="dialog"
          aria-modal="false"
          aria-label="揀卡包"
          className="absolute inset-x-0 top-full z-[60] mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#0d0a1c] shadow-2xl shadow-black/60"
        >
          {menu}
        </div>
      )}

      {open && !wide &&
        createPortal(
          <div className="modal-backdrop fixed inset-0 z-[70] flex items-end" onClick={close}>
            <div
              id={MENU_ID}
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label="揀卡包"
              tabIndex={-1}
              className="sheet-in flex max-h-[82dvh] w-full flex-col rounded-t-3xl border-t border-white/15 bg-[#0d0a1c] outline-none"
              onClick={(e) => e.stopPropagation()}
            >
              {menu}
            </div>
          </div>,
          document.body,
        )}
    </div>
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

function PackList({ packs, value, points, onPick }: { packs: PackOption[]; value: PackTheme; points: number; onPick: (id: PackTheme) => void }) {
  const groups = [
    { title: "可以免費抽", items: packs.filter((p) => !p.unlock && !p.perDraw) },
    { title: "每抽用點數", items: packs.filter((p) => p.perDraw) },
    { title: "未解鎖", items: packs.filter((p) => p.unlock) },
  ].filter((g) => g.items.length);

  return (
    <div className="overflow-y-auto overscroll-contain px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-h-[min(70dvh,460px)] sm:pb-3">
      {groups.map((g) => (
        <section key={g.title} className="mb-3">
          <h3 className="px-2 pb-1 text-xs font-bold text-white/65">{g.title}</h3>
          <ul>
            {g.items.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => onPick(p.id)}
                  aria-current={p.id === value}
                  className={`flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-white/[0.08] active:bg-white/10 ${p.id === value ? "bg-white/[0.08]" : ""}`}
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
  );
}
