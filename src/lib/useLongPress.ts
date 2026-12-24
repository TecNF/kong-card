import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

const HOLD_MS = 450;
const MOVE_LIMIT = 10; // px; beyond this the finger is scrolling

/** Handlers that call `onHold` after a press is held still. Enter/Space work too. */
export function useLongPress(onHold: () => void, enabled: boolean) {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef({ x: 0, y: 0 });
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);

  if (!enabled) return {};
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY };
      cancel();
      timer.current = window.setTimeout(onHold, HOLD_MS);
    },
    onPointerMove: (e: PointerEvent) => {
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_LIMIT) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onHold();
      }
    },
  };
}
