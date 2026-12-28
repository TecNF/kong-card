import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleUser, Info, Layers, Library, Medal, Moon, Sun, Trophy } from "lucide-react";
import PackScreen from "./components/PackScreen";
import Collection from "./components/Collection";
import Ranking from "./components/Ranking";
import { usePerRow } from "./components/PerRow";
import { SpeakerMark } from "./components/Logo";
import About from "./components/About";
import Achievements from "./components/Achievements";
import AchievementToast from "./components/AchievementToast";
import AccountDialog from "./components/AccountDialog";
import { award } from "./lib/achievements";
import { cloudReady } from "./lib/cloud";
import { GameContext, type Game } from "./lib/game";
import { ThemeContext, useThemeState } from "./lib/theme";
import { useCloud } from "./lib/useCloud";
import { useLeavePrompt } from "./lib/useLeavePrompt";
import { CHANNELS, TOTAL_CARDS } from "./data/channels";
import { SAVE_KEY, applyDraw, applyTrade, applyUnlock, applyVisit, bump, emptySave, loadSave, persist, rarityOf, toggleFav, uniqueOwned, type PackTheme, type SaveData, type UnlockId } from "./lib/gacha";
import type { Channel } from "./data/channels";

type Tab = "draw" | "collection" | "achievements" | "ranking" | "about";

const TABS: { id: Tab; label: string; icon: typeof Layers }[] = [
  { id: "draw", label: "開包", icon: Layers },
  { id: "collection", label: "圖鑑", icon: Library },
  { id: "achievements", label: "成就", icon: Medal },
  { id: "ranking", label: "排行", icon: Trophy },
  { id: "about", label: "關於", icon: Info },
];

/* TEMPORARY preview picker for card-back designs — remove before merge:
   the winning variant gets folded into the base card-back CSS. */
function BackPicker() {
  const [back, setBack] = useState(() => {
    try { return localStorage.getItem("hkcard.back.v1") ?? "a"; } catch { return "a"; }
  });
  useEffect(() => {
    document.documentElement.dataset.back = back;
    try { localStorage.setItem("hkcard.back.v1", back); } catch { /* ignore */ }
  }, [back]);
  const opts = [["a", "A 經典"], ["b", "B 霓虹"], ["c", "C 燙金"]] as const;
  return (
    <div className="fixed bottom-3 right-3 z-[90] flex items-center gap-1 rounded-full border border-line-20 bg-panel/90 p-1 shadow-2xl backdrop-blur">
      <span className="px-1.5 text-[10px] font-bold text-ink-55">卡背</span>
      {opts.map(([v, label]) => (
        <button
          key={v}
          onClick={() => setBack(v)}
          aria-pressed={back === v}
          className={`rounded-full px-2.5 py-1 text-[11px] font-black ${back === v ? "bg-pink-500 text-white" : "text-ink-70 hover:bg-wash-strong"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const theme = useThemeState();
  const [tab, setTab] = useState<Tab>("draw");
  const [perRow, setPerRow] = usePerRow();
  const [save, setSave] = useState<SaveData>(() => loadSave());

  useEffect(() => {
    persist(save);
  }, [save]);

  /** Change the save, then hand out any achievement it earned. */
  const play = useCallback((fn: (s: SaveData) => SaveData) => setSave((prev) => award(fn(prev))), []);

  // count today's visit, also when the page stays open past midnight
  useEffect(() => {
    const visit = () => document.visibilityState === "visible" && play(applyVisit);
    visit();
    document.addEventListener("visibilitychange", visit);
    return () => document.removeEventListener("visibilitychange", visit);
  }, [play]);

  // another tab of this browser changed the save
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === SAVE_KEY && e.newValue && setSave(loadSave());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // each page opens at its top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  const cloud = useCloud(save, setSave);
  const [dialog, setDialog] = useState<"account" | "leaving" | null>(null);
  const [opening, setOpening] = useState(false);
  const [playedHere, setPlayedHere] = useState(false);
  const [asked, setAsked] = useState(false);
  useLeavePrompt(cloudReady && !cloud.account && playedHere && !asked, () => {
    setDialog((d) => d ?? "leaving");
  });
  const closeDialog = () => {
    if (dialog === "leaving") setAsked(true);
    setDialog(null);
  };

  const game = useMemo<Game>(
    () => ({
      save,
      toggleFav: (id) => play((s) => toggleFav(s, id)),
      trade: (ids) => play((s) => applyTrade(s, ids)),
      count: (k) => play((s) => bump(s, { [k]: 1 })),
    }),
    [save, play],
  );

  const onCommit = (cards: Channel[], cost: number, theme: PackTheme) => {
    setPlayedHere(true);
    play((prev) => applyDraw(prev, cards, cost, theme));
  };
  const onUnlock = (id: UnlockId) => play((prev) => applyUnlock(prev, id));
  const onToggleSkip = () => setSave((prev) => ({ ...prev, autoSkip: !prev.autoSkip }));
  const onReset = () => setSave(emptySave());

  const counts = useMemo(() => {
    const ur = CHANNELS.filter((c) => rarityOf(c.subs) === "UR");
    const ownedUR = ur.filter((c) => save.owned[c.id]).length;
    return { ownedUR, totalUR: ur.length };
  }, [save.owned]);

  return (
    <ThemeContext.Provider value={theme}>
    <GameContext.Provider value={game}>
    <div className="grid-bg min-h-screen overflow-x-clip">
      {/* header */}
      <header className="sticky top-0 z-50 border-b border-line-8 bg-panel-85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-2 sm:flex-nowrap sm:py-3">
          <button onClick={() => setTab("draw")} className="flex shrink-0 items-center gap-2 text-left sm:gap-3">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white sm:h-11 sm:w-11"
              style={{
                background: "linear-gradient(135deg,#ff2e88,#7b2eff 60%,#2ee6ff)",
                boxShadow: "0 0 22px rgba(255,46,136,.45)",
              }}
            >
              <SpeakerMark className="w-6 sm:w-7" />
            </span>
            <span>
              <span className="block whitespace-nowrap font-display text-base leading-tight sm:text-lg">
                Kong-Card
              </span>
              <span className="hidden text-[10px] text-ink-55 xl:block">非官方粉絲創作</span>
            </span>
          </button>

          <nav className="order-last flex w-full items-center gap-1 sm:order-none sm:w-auto sm:gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className="tab-btn flex flex-1 items-center justify-center gap-1.5 sm:flex-none whitespace-nowrap rounded-full border border-transparent px-2 py-2 text-xs font-black text-ink-65 hover:text-ink sm:px-3 lg:px-4"
              >
                <t.icon size={14} className="hidden sm:block" />
                <span>{t.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="min-w-[72px] whitespace-nowrap rounded-full border border-amber-300/30 text-center tabular-nums bg-amber-300/10 px-2.5 py-1.5 font-black text-amber-200 sm:px-3">{save.points} pts</span>
            <span className="hidden min-w-[112px] whitespace-nowrap rounded-full border border-line-10 text-center lg:inline bg-wash px-3 py-1.5 font-bold text-ink-70">
              圖鑑 <b className="text-pink-300">{uniqueOwned(save)}</b>/{TOTAL_CARDS}
            </span>
            <span className="hidden whitespace-nowrap rounded-full border border-amber-300/25 lg:inline bg-amber-300/10 px-3 py-1.5 font-bold text-amber-200">
              UR {counts.ownedUR}/{counts.totalUR}
            </span>
            <button
              onClick={theme.toggle}
              aria-label={theme.resolved === "dark" ? "切換至淺色模式" : "切換至深色模式"}
              title={theme.resolved === "dark" ? "切換至淺色模式" : "切換至深色模式"}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line-20 text-ink-85 hover:bg-wash-strong"
            >
              {theme.resolved === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {(cloudReady || import.meta.env.DEV) && (
              <button
                onClick={() => setDialog("account")}
                aria-label={cloud.account ? `我的帳戶${cloud.state === "error" ? "，未同步" : ""}` : "登入"}
                className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full border ${cloud.account ? "border-emerald-400/60 text-emerald-200" : "border-line-20 text-ink-85"} hover:bg-wash-strong`}
              >
                <CircleUser size={20} />
                {cloud.state === "error" && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-panel bg-amber-300" />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* hero (draw tab only) */}
      {tab === "draw" && (
        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-4 text-center sm:pt-8">
          <h1 className="font-serif-tc text-[22px] font-black leading-tight sm:text-4xl">
            撕開卡包，
            <span
              style={{
                background: "linear-gradient(90deg,#ff2e88,#ffc845 50%,#2ee6ff)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              發掘你未見過嘅 YouTuber
            </span>
          </h1>
          <p className="mt-2 hidden text-sm text-ink-65 sm:block">
            {TOTAL_CARDS.toLocaleString()} 個港台頻道 · 訂閱越多越稀有 · 每抽一張得 1 pt，儲點數玩連抽同特別卡包
          </p>
        </div>
      )}

      <main>
        {tab === "draw" && <PackScreen save={save} perRow={perRow} onPerRow={setPerRow} onCommit={onCommit} onUnlock={onUnlock} onToggleSkip={onToggleSkip} onOpening={setOpening} onGoCollection={() => setTab("collection")} />}
        {tab === "collection" && <Collection save={save} perRow={perRow} onPerRow={setPerRow} />}
        {tab === "achievements" && <Achievements save={save} />}
        {tab === "ranking" && <Ranking save={save} />}
        {tab === "about" && <About onReset={onReset} />}
      </main>

      <footer className="relative z-10 border-t border-line-8 pt-6 pb-32 text-center text-[11px] leading-relaxed text-ink-35">
        Kong-Card · 非官方粉絲創作，與 YouTube / Google 及各頻道無關 · 訂閱數為約數（2026年12月）· {cloud.account ? "收藏已同步到你的帳戶" : "收藏記錄僅存於你的瀏覽器"}
      </footer>
      <AchievementToast
        save={save}
        hold={opening && tab === "draw"}
        onOpen={() => setTab("achievements")}
      />
      {dialog && <AccountDialog cloud={cloud} save={save} leaving={dialog === "leaving"} onClose={closeDialog} />}
      <BackPicker />
    </div>
    </GameContext.Provider>
    </ThemeContext.Provider>
  );
}
