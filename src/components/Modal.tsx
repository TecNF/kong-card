import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** Dialog that slides up from the bottom on phones and sits in the centre on wider screens. */
export default function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-[75] flex items-end sm:items-center sm:justify-center sm:p-4" onClick={onClose}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`sheet-in flex max-h-[90dvh] w-full flex-col rounded-t-3xl border-t border-white/15 bg-[#0d0a1c] outline-none sm:rounded-3xl sm:border ${wide ? "sm:max-w-lg" : "sm:max-w-sm"}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 py-1.5 pl-5 pr-2">
          <h2 className="text-base font-black">{title}</h2>
          <button onClick={onClose} aria-label="關閉" className="grid h-11 w-11 place-items-center rounded-full text-white/85 hover:bg-white/10">
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
