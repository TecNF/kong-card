import { useEffect, useMemo, useState } from "react";
import { Layers, Library, Trophy, Info } from "lucide-react";
import PackScreen from "./components/PackScreen";
import Collection from "./components/Collection";
import Ranking from "./components/Ranking";
import About from "./components/About";
import { CHANNELS, TOTAL_CARDS } from "./data/channels";
import { applyDraw, applyUnlock, emptySave, loadSave, persist, rarityOf, uniqueOwned, type SaveData, type UnlockId } from "./lib/gacha";
import type { Channel } from "./data/channels";

type Tab = "draw" | "collection" | "ranking" | "about";

const TABS: { id: Tab; label: string; icon: typeof Layers }[] = [
  { id: "draw", label: "開包", icon: Layers },
  { id: "collection", label: "圖鑑", icon: Library },
  { id: "ranking", label: "排行", icon: Trophy },
  { id: "about", label: "關於", icon: Info },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("draw");
  const [save, setSave] = useState<SaveData>(() => loadSave());

  useEffect(() => {
    persist(save);
  }, [save]);

  const onCommit = (cards: Channel[], cost: number) => setSave((prev) => applyDraw(prev, cards, cost));
  const onUnlock = (id: UnlockId) => setSave((prev) => applyUnlock(prev, id));
  const onToggleSkip = () => setSave((prev) => ({ ...prev, autoSkip: !prev.autoSkip }));
  const onReset = () => setSave(emptySave());

  const counts = useMemo(() => {
    const ur = CHANNELS.filter((c) => rarityOf(c.subs) === "UR");
    const ownedUR = ur.filter((c) => save.owned[c.id]).length;
    return { ownedUR, totalUR: ur.length };
  }, [save.owned]);

  return (
    <div className="grid-bg min-h-screen overflow-x-clip">
      {/* header */}
      <header className="sticky top-0 z-50 border-b border-white/8 bg-[#0a0816]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button onClick={() => setTab("draw")} className="flex shrink-0 items-center gap-2 text-left sm:gap-3">
            <span
              className="font-serif-tc grid h-9 w-9 place-items-center rounded-xl text-lg font-black sm:h-11 sm:w-11 sm:text-xl"
              style={{
                background: "linear-gradient(135deg,#ff2e88,#7b2eff 60%,#2ee6ff)",
                boxShadow: "0 0 22px rgba(255,46,136,.45)",
              }}
            >
              咭
            </span>
            <span>
              <span className="block font-serif-tc text-lg font-black leading-tight tracking-wide">
                港咭 <span className="hidden font-display text-[10px] sm:inline tracking-[0.35em] text-pink-300">HK CARD</span>
              </span>
              <span className="hidden text-[10px] text-white/55 xl:block">非官方粉絲創作</span>
            </span>
          </button>

          <nav className="flex items-center gap-0.5 sm:gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className="tab-btn flex items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-2.5 py-2 text-xs font-black text-white/65 hover:text-white sm:px-4"
              >
                <t.icon size={14} className="hidden sm:block" />
                <span>{t.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="whitespace-nowrap rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1.5 font-black text-amber-200 sm:px-3">{save.points} pts</span>
            <span className="hidden whitespace-nowrap rounded-full border border-white/10 lg:inline bg-white/5 px-3 py-1.5 font-bold text-white/70">
              圖鑑 <b className="text-pink-300">{uniqueOwned(save)}</b>/{TOTAL_CARDS}
            </span>
            <span className="hidden whitespace-nowrap rounded-full border border-amber-300/25 lg:inline bg-amber-300/10 px-3 py-1.5 font-bold text-amber-200">
              UR {counts.ownedUR}/{counts.totalUR}
            </span>
          </div>
        </div>
      </header>

      {/* hero (draw tab only) */}
      {tab === "draw" && (
        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-8 text-center">
          <h1 className="font-serif-tc text-3xl font-black leading-tight sm:text-4xl">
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
          <p className="mt-2 text-sm text-white/55">
            {TOTAL_CARDS.toLocaleString()} 個港台頻道 · 訂閱越多越稀有 · 每抽一張得 1 pt，儲點數玩連抽同特別卡包
          </p>
        </div>
      )}

      <main>
        {tab === "draw" && <PackScreen save={save} onCommit={onCommit} onUnlock={onUnlock} onToggleSkip={onToggleSkip} onGoCollection={() => setTab("collection")} />}
        {tab === "collection" && <Collection save={save} />}
        {tab === "ranking" && <Ranking save={save} />}
        {tab === "about" && <About onReset={onReset} />}
      </main>

      <footer className="relative z-10 border-t border-white/8 py-6 text-center text-[11px] leading-relaxed text-white/35">
        港咭 HK CARD · 非官方粉絲創作，與 YouTube / Google 及各頻道無關 · 訂閱數為約數（2026年12月）· 收藏記錄僅存於你的瀏覽器
      </footer>
    </div>
  );
}
