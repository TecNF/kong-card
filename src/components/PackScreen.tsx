import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import confetti from "canvas-confetti";
import { Coins, Layers, Library, Lock, Package, Share2, SkipForward } from "lucide-react";
import { CAT_LIST, CHANNEL_BY_ID, RANKED, type Channel } from "../data/channels";
import {
  DRAW_COUNTS,
  RARITY_INFO,
  SPECIAL_PACKS,
  completionPct,
  drawCards,
  drawCost,
  drawUnlock,
  fmtWan,
  guaranteeFor,
  oddsFor,
  poolFor,
  rarityOf,
  requiredUnlock,
  uniqueOwned,
  unlockCost,
  type PackTheme,
  type SaveData,
  type UnlockId,
} from "../lib/gacha";
import { useLongPress } from "../lib/useLongPress";
import { SpeakerMark } from "./Logo";
import { Avatar, CardBack, CardFront } from "./CardFace";
import ChannelDetail from "./ChannelDetail";
import ShareDialog from "./ShareDialog";
import { PerRowControl } from "./PerRow";
import PackPicker, { type PackOption } from "./PackPicker";

type Phase = "idle" | "shaking" | "tearing" | "revealing" | "done";

interface Props {
  save: SaveData;
  perRow: number;
  onPerRow: (n: number) => void;
  onCommit: (cards: Channel[], cost: number, theme: PackTheme) => void;
  /** True while cards are still face down. */
  onOpening: (busy: boolean) => void;
  onUnlock: (id: UnlockId) => void;
  onToggleSkip: () => void;
  onGoCollection: () => void;
}

const T = { shake: 520, tear: 480, perCard: 850, burstToFlip: 480 };

const THEMES: { id: PackTheme; name: string; color: string }[] = [
  { id: "all", name: "香港綜合包", color: "#ff2e88" },
  ...CAT_LIST.map((c) => ({ id: c.id as PackTheme, name: `${c.name}包`, color: c.color })),
];

function themeInfo(theme: PackTheme): { name: string; color: string } {
  return SPECIAL_PACKS.find((p) => p.id === theme) ?? THEMES.find((t) => t.id === theme)!;
}

export default function PackScreen({ save, perRow, onPerRow, onCommit, onUnlock, onToggleSkip, onOpening, onGoCollection }: Props) {
  const [theme, setTheme] = useState<PackTheme>("all");
  const [phase, setPhase] = useState<Phase>("idle");
  const [cards, setCards] = useState<Channel[]>([]);
  const [flipped, setFlipped] = useState<boolean[]>([]);
  const [newFlags, setNewFlags] = useState<boolean[]>([]);
  const [flash, setFlash] = useState(false);
  const [detail, setDetail] = useState<Channel | null>(null);
  const [picked, setPicked] = useState<number>(1);
  const [sharing, setSharing] = useState(false);
  const round = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const has = (id: UnlockId) => save.unlocked.includes(id);
  const canSkip = has("skip");
  const fast = canSkip && save.autoSkip;
  const need = requiredUnlock(theme);
  const locked = need !== null && !has(need);
  const special = SPECIAL_PACKS.find((p) => p.id === theme);
  const busy = phase !== "idle" && phase !== "done";

  useEffect(() => onOpening(busy), [busy, onOpening]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const celebrate = (drawn: Channel[]) => {
    const tiers = drawn.map((c) => rarityOf(c.subs));
    const rar = tiers.includes("UR") ? "UR" : tiers.includes("SSR") ? "SSR" : null;
    if (!rar) return;
    const ur = rar === "UR";
    for (let i = 0; i < (ur ? 3 : 2); i++) {
      later(
        () =>
          confetti({
            particleCount: ur ? 90 : 55,
            spread: ur ? 100 : 75,
            startVelocity: ur ? 52 : 40,
            origin: { x: 0.5, y: 0.55 },
            colors: ur ? ["#ff2e88", "#ffc845", "#2ee6ff", "#c084fc", "#ffffff"] : ["#ffc845", "#ffe9a8", "#ff8a3d", "#ffffff"],
            ticks: 160,
            zIndex: 90,
            disableForReducedMotion: true,
          }),
        i * 220,
      );
    }
    if (ur) {
      setFlash(true);
      later(() => setFlash(false), 1000);
    }
  };

  const open = (count: number) => {
    const cost = drawCost(theme, count);
    const multi = drawUnlock(count);
    if (busy || locked || (multi && !has(multi)) || save.points < cost) return;
    setPicked(count);
    // after scrolling through a long result, bring the next one back into view
    if (stage.current && stage.current.getBoundingClientRect().top < (window.innerWidth < 640 ? 92 : 60)) stage.current.scrollIntoView({ block: "start" });
    clearTimers();
    setFlash(false);
    const drawn = drawCards(theme, count);
    const seen = new Set(Object.keys(save.owned));
    setNewFlags(
      drawn.map((c) => {
        const isNew = !seen.has(c.id);
        seen.add(c.id);
        return isNew;
      }),
    );
    setCards(drawn);
    round.current++;
    onCommit(drawn, cost, theme);

    if (fast) {
      setFlipped(drawn.map(() => true));
      setPhase("done");
      celebrate(drawn);
      return;
    }

    setFlipped(drawn.map(() => false));
    setPhase("shaking");
    const perCard = count >= 10 ? 450 : T.perCard;
    later(() => setPhase("tearing"), T.shake);
    later(() => {
      setPhase("revealing");
      drawn.forEach((c, i) => {
        later(() => {
          setFlipped((f) => f.map((v, j) => v || j === i));
          celebrate([c]);
        }, 400 + i * perCard + T.burstToFlip);
      });
      later(() => setPhase("done"), 400 + (drawn.length - 1) * perCard + 1200);
    }, T.shake + T.tear);
  };

  const skipAnim = () => {
    if (!canSkip) return;
    clearTimers();
    const hidden = cards.filter((_, i) => !flipped[i]);
    setFlash(false);
    setFlipped(cards.map(() => true));
    setPhase("done");
    celebrate(hidden);
  };

  const pick = (t: PackTheme) => {
    if (busy) return;
    clearTimers();
    setFlash(false);
    setTheme(t);
    setPhase("idle");
  };

  const packs: PackOption[] = [
    ...THEMES.map((t) => {
      const u = requiredUnlock(t.id);
      return { ...t, unlock: u !== null && !has(u) ? unlockCost(u) : undefined };
    }),
    ...SPECIAL_PACKS.map((p) => ({ id: p.id, name: p.name, color: p.color, perDraw: p.costPerDraw })),
  ].map((p) => ({ ...p, count: poolFor(p.id).length, face: facesFor(p.id)[0] }));

  const { name: themeName, color: themeColor } = themeInfo(theme);
  const poolCount = poolFor(theme).length;
  const odds = useMemo(() => oddsFor(theme), [theme]);
  const lastCost = drawCost(theme, picked);
  const packVisible = phase === "idle" || phase === "shaking" || phase === "tearing";

  // Lives outside the page flow with a fixed height: results of any size can
  // never move the buttons.
  const note =
    phase === "done"
      ? `${lastCost > 0 ? `−${lastCost} pts · ` : ""}+${cards.length} pts · 新卡 ${newFlags.filter(Boolean).length} 張`
      : locked && need
        ? `解鎖一次，永久可用${save.points < unlockCost(need) ? ` · 仲差 ${unlockCost(need) - save.points} pts` : ""}`
        : special
          ? special.tagline
          : `5 抽保底 ${guaranteeFor(5)} 或以上 · 10 抽保底 ${guaranteeFor(10)} 或以上`;

  const actionBar = createPortal(
    <div className="action-bar fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#0a0816]/95 px-3 pt-2">
      <p className={`h-5 truncate text-center text-xs leading-5 ${phase === "done" ? "font-bold text-pink-200" : "text-white/75"}`}>{note}</p>
      <div className="mx-auto mt-1 grid h-16 max-w-md grid-cols-3 gap-2 sm:gap-3">
        {locked && need ? (
          <button
            onClick={() => onUnlock(need)}
            disabled={save.points < unlockCost(need)}
            className="btn-primary col-span-3 flex items-center justify-center gap-2 rounded-2xl text-base font-black text-white"
          >
            <Coins size={18} /> 用 {unlockCost(need)} pts 解鎖{themeName}
          </button>
        ) : (
          DRAW_COUNTS.map((n) => {
            const multi = drawUnlock(n);
            const shut = multi !== null && !has(multi);
            const cost = shut ? unlockCost(multi) : drawCost(theme, n);
            const active = busy && n === picked;
            return (
              <button
                key={n}
                data-draw={n}
                data-locked={shut}
                onClick={() => (active ? skipAnim() : shut ? onUnlock(multi) : open(n))}
                disabled={busy ? !(active && canSkip) : cost > save.points}
                className={`${n === 1 ? "btn-primary" : "btn-ghost"} h-16 overflow-hidden rounded-2xl px-1 text-center text-white disabled:cursor-not-allowed disabled:opacity-55`}
              >
                <span className="flex h-6 items-center justify-center gap-1.5 whitespace-nowrap text-base font-black">
                  {active ? (
                    canSkip ? <><SkipForward size={16} /> 跳過</> : "開緊包…"
                  ) : (
                    <>{shut ? <Lock size={15} /> : n === 1 ? <Package size={17} /> : <Layers size={17} />} {n} 抽</>
                  )}
                </span>
                <span className={`block h-4 whitespace-nowrap text-xs font-bold leading-4 ${shut ? "text-amber-200" : "text-white/85"}`}>
                  {shut ? `${cost} pts 解鎖` : cost === 0 ? "免費" : `${cost.toLocaleString()} pts`}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>,
    document.body,
  );

  return (
    <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 pt-4 sm:pt-6">
      {detail && <ChannelDetail ch={detail} onClose={() => setDetail(null)} />}
      {sharing && <ShareDialog cards={cards} onClose={() => setSharing(false)} />}
      {flash && <div className="flash-overlay go" />}

      <div className="mb-4 sm:hidden">
        <PackPicker packs={packs} value={theme} points={save.points} disabled={busy} onPick={pick} />
      </div>
      <div className="mb-3 hidden flex-wrap items-center justify-center gap-2 sm:flex">
        {THEMES.map((t) => {
          const u = requiredUnlock(t.id);
          const shut = u !== null && !has(u);
          return (
            <ThemeChip
              key={t.id}
              active={theme === t.id}
              color={t.color}
              label={t.name}
              locked={shut}
              sub={shut ? `${unlockCost(u)} pts 解鎖` : `${poolFor(t.id).length.toLocaleString()} 張`}
              onClick={() => pick(t.id)}
            />
          );
        })}
      </div>
      <div className="mb-6 hidden flex-wrap items-center justify-center gap-2 sm:flex">
        {SPECIAL_PACKS.map((p) => (
          <ThemeChip key={p.id} active={theme === p.id} color={p.color} label={p.name} sub={`每抽 ${p.costPerDraw} pts`} onClick={() => pick(p.id)} />
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div ref={stage} className="relative flex min-h-[440px] scroll-mt-[104px] flex-col sm:scroll-mt-20 items-center rounded-3xl sm:min-h-[560px] border border-white/10 bg-white/[0.02] p-4 sm:p-6">
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
            <div className="absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-30 blur-3xl transition-colors duration-700" style={{ background: themeColor }} />
          </div>

          <div className="relative mb-3 flex w-full items-center justify-between gap-2">
            <span className="text-xs text-white/70">{phase === "done" ? "長按卡牌睇詳情" : ""}</span>
            <PerRowControl value={perRow} onChange={onPerRow} />
          </div>
          <div className="relative flex w-full flex-1 flex-col items-center justify-center">
          {packVisible && (
            <div className="relative w-56 sm:w-64" style={{ ["--pack-c" as string]: themeColor }}>
              <div className={`pack ${phase === "shaking" ? "shaking" : "pack-idle"} ${phase === "tearing" ? "torn" : ""} ${locked ? "locked" : ""}`}>
                {["top", "bottom"].map((half) => (
                  <div key={half} className={`pack-half ${half}`}>
                    <PackArt theme={theme} themeName={themeName} poolCount={poolCount} count={phase === "idle" ? 1 : cards.length} />
                  </div>
                ))}
                <div className="pack-sheen" />
              </div>
              {locked && (
                <div className="absolute inset-0 grid place-items-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-black/75 text-white">
                    <Lock size={28} />
                  </span>
                </div>
              )}
            </div>
          )}

          {!packVisible && (
            <div className="relative flex w-full flex-wrap items-start justify-center gap-x-2 gap-y-3 sm:gap-x-3">
              {cards.map((c, i) => {
                const rar = rarityOf(c.subs);
                return (
                  <div
                    key={`${round.current}-${i}`}
                    className={`rise-in min-w-0 ${cards.length === 1 ? "w-[62vw] max-w-[280px]" : "per-row max-w-[280px]"}`}
                    style={{ ["--n" as string]: perRow, animationDelay: fast ? "0s" : `${i * 0.08}s` }}
                  >
                    <HoldCard enabled={flipped[i]} label={`${c.name}，長按睇詳情`} onHold={() => setDetail(c)}>
                      {flipped[i] && <div className="burst go" style={{ ["--burst-c" as string]: RARITY_INFO[rar].glow }} />}
                      <div className="flip-scene relative w-full" style={{ aspectRatio: "5/7" }}>
                        <div className={`flip-inner ${flipped[i] ? "flipped" : ""}`}>
                          <div className="flip-face">
                            <CardBack />
                          </div>
                          <div className="flip-face back">
                            <CardFront ch={c} isNew={newFlags[i] && flipped[i]} />
                          </div>
                        </div>
                      </div>
                    </HoldCard>
                    {/* always two lines, so nothing shifts when the names appear */}
                    <div className={`mt-1.5 text-center text-[11px] leading-4 text-white/85 sm:text-xs ${flipped[i] ? "" : "invisible"}`}>
                      <div className="truncate" title={c.name}>
                        {c.name}
                      </div>
                      <div className="truncate text-white/65">
                        <b style={{ color: RARITY_INFO[rar].color }}>{rar}</b> {newFlags[i] ? "新卡" : `×${save.owned[c.id] ?? 1}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          </div>
          {phase === "done" && (
            <div className="relative mt-4 flex gap-2">
              <button onClick={() => setSharing(true)} className="btn-ghost flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white">
                <Share2 size={16} /> 分享
              </button>
              <button onClick={onGoCollection} className="btn-ghost flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white/85">
                <Library size={16} /> 睇圖鑑
              </button>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.05] p-5">
            <div className="flex items-end justify-between">
              <h2 className="flex items-center gap-2 text-sm font-black text-amber-100">
                <Coins size={16} /> 我的點數
              </h2>
              <span className="font-display text-2xl text-amber-200">
                {save.points} <span className="text-xs">pts</span>
              </span>
            </div>
            <p className="mt-1 text-xs text-white/60">每抽一張卡得 1 pt</p>
            <div className="mt-4">
              {canSkip ? (
                <button
                  role="switch"
                  aria-checked={fast}
                  onClick={onToggleSkip}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left ${fast ? "border-emerald-400/60 bg-emerald-400/10" : "border-white/15 bg-white/[0.04]"}`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${fast ? "bg-emerald-400 text-black" : "bg-white/20 text-white/60"}`}>
                    <SkipForward size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black">跳過動畫</span>
                    <span className="block text-[11px] text-white/65">{fast ? "每次直接睇結果" : "會播放開包動畫"}</span>
                  </span>
                  <span className={`text-xs font-black ${fast ? "text-emerald-300" : "text-white/60"}`}>{fast ? "已開啟" : "已關閉"}</span>
                </button>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-white/15 px-3 py-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/50">
                    <Lock size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black">跳過動畫</span>
                    <span className="block text-[11px] text-white/65">解鎖後隨時開關</span>
                  </span>
                  <button
                    onClick={() => onUnlock("skip")}
                    disabled={save.points < unlockCost("skip")}
                    className="shrink-0 rounded-full bg-amber-300 px-3 py-1.5 text-xs font-black text-black hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/55"
                    aria-label={`用 ${unlockCost("skip")} pts 解鎖跳過動畫`}
                  >
                    {unlockCost("skip")} pts
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="mb-3 flex items-center justify-between text-sm font-black text-white/85">
              <span>{themeName}機率</span>
              <span className="text-xs font-bold text-white/55">{poolCount.toLocaleString()} 張</span>
            </h2>
            <div className="space-y-1.5">
              {[...odds].reverse().map((o) => (
                <div key={o.rarity} className={`flex items-center gap-2 text-xs ${o.count ? "" : "opacity-35"}`}>
                  <span className="w-9 rounded px-1 text-center font-black text-black" style={{ background: RARITY_INFO[o.rarity].color }}>
                    {o.rarity}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full" style={{ width: `${o.pct}%`, background: RARITY_INFO[o.rarity].color }} />
                  </div>
                  <span className="w-12 text-right text-white/75">{o.pct ? `${o.pct.toFixed(1)}%` : "—"}</span>
                  <span className="w-14 text-right text-white/55">{o.count.toLocaleString()} 張</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="mb-2 flex items-center justify-between text-sm font-black text-white/85">
              <span>收藏進度</span>
              <span className="font-display text-xs text-pink-300">{completionPct(save)}%</span>
            </h2>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-pink-500 transition-all duration-700" style={{ width: `${completionPct(save)}%` }} />
            </div>
            <p className="mt-3 text-xs text-white/65">
              已收 {uniqueOwned(save).toLocaleString()} 款 · 累計抽咗 {save.draws.toLocaleString()} 次
            </p>
            {save.history.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {save.history.slice(0, 12).map((id, i) => {
                  const c = CHANNEL_BY_ID[id];
                  if (!c) return null;
                  return (
                    <span
                      key={id + i}
                      className="h-9 w-9 overflow-hidden rounded-full border-2"
                      style={{ borderColor: RARITY_INFO[rarityOf(c.subs)].color }}
                      title={`${c.name}（${fmtWan(c.subs)}訂閱）`}
                    >
                      <Avatar ch={c} className="h-full w-full object-cover" />
                    </span>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
      {actionBar}
    </div>
  );
}

function HoldCard({ enabled, label, onHold, children }: { enabled: boolean; label: string; onHold: () => void; children: ReactNode }) {
  const hold = useLongPress(onHold, enabled);
  return (
    <div className="hold-card relative" role="button" aria-label={label} aria-disabled={!enabled} tabIndex={enabled ? 0 : -1} {...hold}>
      {children}
    </div>
  );
}

function ThemeChip({ active, color, label, sub, locked, onClick }: { active: boolean; color: string; label: string; sub: string; locked?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`chip rounded-full px-3.5 py-1.5 text-left ${active ? "active" : ""}`} style={{ ["--chip-c" as string]: color }}>
      <span className="flex items-center gap-1 text-xs font-black leading-tight">
        {locked && <Lock size={11} />} {label}
      </span>
      <span className="block text-[10px] text-white/60">{sub}</span>
    </button>
  );
}

const packFaces = new Map<PackTheme, Channel[]>();
function facesFor(theme: PackTheme): Channel[] {
  let faces = packFaces.get(theme);
  if (!faces) {
    const pool = new Set(poolFor(theme).map((c) => c.id));
    faces = RANKED.filter((c) => pool.has(c.id)).slice(0, 9);
    packFaces.set(theme, faces);
  }
  return faces;
}

function PackArt({ theme, themeName, poolCount, count }: { theme: PackTheme; themeName: string; poolCount: number; count: number }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between py-5 text-center">
      <div className="pack-zigzag top" />
      <div
        className="flex items-center gap-1.5 font-display text-xl"
        style={{ background: "linear-gradient(180deg,#ffd76a,#ff2e88 70%,#a02eff)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
      >
        <SpeakerMark className="w-6 text-amber-200" />
        Kong-Card
      </div>
      <div className="pack-faces">
        {facesFor(theme).map((c) => (
          <Avatar key={c.id} ch={c} />
        ))}
      </div>
      <div>
        <div className="text-base font-black text-white">{themeName}</div>
        <div className="mt-0.5 text-[11px] text-white/70">
          {poolCount.toLocaleString()} 款 · 每次 {count} 張
        </div>
      </div>
      <div className="pack-zigzag bottom" />
    </div>
  );
}
