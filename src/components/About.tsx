import type { CSSProperties } from "react";
import { RARITIES, RARITY_INFO, SPARE_VALUE } from "../lib/gacha";
import { ACHIEVEMENTS } from "../lib/achievements";
import { cloudReady } from "../lib/cloud";
import { useTheme, type ThemePref } from "../lib/theme";
import { CHANNELS, TOTAL_CARDS } from "../data/channels";
import { Info, Scale, ShieldAlert, Heart, Monitor, Moon, Sun, SunMoon } from "lucide-react";

const THEME_OPTIONS: { value: ThemePref; label: string; icon: typeof Moon }[] = [
  { value: "dark", label: "深色", icon: Moon },
  { value: "light", label: "淺色", icon: Sun },
  { value: "system", label: "跟隨系統", icon: Monitor },
];

const RANGE = { N: "1,000 – 1萬", R: "1萬 – 10萬", SR: "10萬 – 30萬", SSR: "30萬 – 100萬", UR: "100萬或以上" } as const;
const HK_COUNT = CHANNELS.filter((c) => c.region === "HK").length;

export default function About({ onReset }: { onReset: () => void }) {
  const theme = useTheme();
  return (
    <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-16 pt-6">
      <h2 className="font-serif-tc mb-6 text-2xl font-black tracking-wider">
        關於 Kong-Card <span className="font-display text-xs tracking-[0.3em] text-ink-45">ABOUT</span>
      </h2>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-line-10 bg-wash p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-black tracking-widest text-ink-85">
            <Scale size={15} className="text-amber-300" /> 稀有度標準（以訂閱人數計）
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] tracking-wider text-ink-45">
                <th className="pb-2">稀有度</th>
                <th className="pb-2">訂閱門檻</th>
                <th className="pb-2 text-right">每張卡機率</th>
              </tr>
            </thead>
            <tbody>
              {RARITIES.slice().reverse().map((r) => (
                <tr key={r} className="border-t border-line-8">
                  <td className="py-2">
                    <span className="rounded px-1.5 text-[11px] font-black text-black" style={{ background: RARITY_INFO[r].color }}>{r}</span>
                    <span className="ml-2 text-[11px] text-ink-45">{RARITY_INFO[r].label}</span>
                  </td>
                  <td className="py-2 text-ink-80">
                    {RANGE[r]}
                  </td>
                  <td className="py-2 text-right font-display text-xs" style={{ color: RARITY_INFO[r].color }}>
                    {RARITY_INFO[r].weight}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 rounded-xl bg-wash p-3 text-xs leading-relaxed text-ink-65">
            以上係香港綜合包嘅機率。冇齊全部稀有度嘅卡包會按比例重新計算，開包頁會顯示實際數字。5 抽保底一張 <b className="text-sky-300">R 或以上</b>，10 抽保底一張 <b className="text-purple-300">SR 或以上</b>。
          </p>
        </section>

        <section className="rounded-2xl border border-line-10 bg-wash p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-black tracking-widest text-ink-85">
            <Info size={15} className="text-cyan-300" /> 玩法說明
          </h3>
          <ul className="space-y-2.5 text-sm leading-relaxed text-ink-75">
            <li><b>開包</b>：香港綜合包免費開，每抽一張得 1 pt。</li>
            <li><b>連抽</b>：10 pts 解鎖 5 抽，50 pts 解鎖 10 抽。解鎖一次，永久可用。</li>
            <li><b>主題卡包</b>：動漫、生活旅行、知識財經等，每款 30 pts 解鎖一次，之後免費開。</li>
            <li><b>台灣包</b>：每抽 50 pts，每張 SR 或以上。<b>天王包</b>：每抽 100 pts，只出 SSR／UR。</li>
            <li><b>跳過動畫</b>：10 pts 解鎖，之後隨時開關。</li>
            <li><b>圖鑑</b>：全部 {TOTAL_CARDS.toLocaleString()} 張，抽到先會顯示卡面。預設顯示已收集嘅卡，每次載入 50 張。撳卡牌可以去頻道，同睇最多人睇嘅影片；開包結果長按卡牌都得。</li>
            <li><b>重複卡</b>：喺圖鑑換成點數，每張 {RARITIES.map((r) => `${r} ${SPARE_VALUE[r]}`).join("、")} pts。每款卡一定留返一張。</li>
            <li><b>成就</b>：{ACHIEVEMENTS.length} 個，分銅、銀、金、白金、鑽石五級。儲齊套裝嘅成就有 10 至 300 pts 獎勵。</li>
            {cloudReady && <li><b>帳戶</b>：唔登入都玩得。登入之後，其他裝置都可以打開同一個收藏。</li>}
          </ul>
          <button
            onClick={() => {
              if (confirm("確定要清空圖鑑、點數、成就同所有記錄？如果已登入，帳戶入面嘅收藏都會一齊清空。此操作無法還原。")) onReset();
            }}
            className="btn-ghost mt-4 rounded-full px-4 py-2 text-xs font-bold text-ink-70"
          >
            ♻️ 重置所有收藏記錄
          </button>
        </section>

        <section className="rounded-2xl border border-line-10 bg-wash p-5 md:col-span-2">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-black tracking-widest text-ink-85">
            <SunMoon size={15} className="text-pink-300" /> 外觀設定
          </h3>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map((o) => (
              <button
                key={o.value}
                onClick={() => theme.setPref(o.value)}
                aria-pressed={theme.pref === o.value}
                className={`chip flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-ink-80 ${theme.pref === o.value ? "active" : ""}`}
                style={{ "--chip-c": "#ff2e88" } as CSSProperties}
              >
                <o.icon size={15} /> {o.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-60">
            預設跟隨裝置嘅深淺色設定，揀完會記住喺呢部裝置。頁面右上角都有太陽／月亮按鈕可以即時切換。卡牌同卡包嘅設計維持深色，唔受呢個設定影響。
          </p>
        </section>

        <section className="rounded-2xl border border-line-10 bg-wash p-5 md:col-span-2">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-black tracking-widest text-ink-85">
            <ShieldAlert size={15} className="text-pink-300" /> 免責聲明 · 數據來源
          </h3>
          <div className="grid gap-4 text-xs leading-relaxed text-ink-60 md:grid-cols-2">
            <div>
              <p>
                「Kong-Card」係<b className="text-ink-80">非官方粉絲創作</b>，同 YouTube、Google 以及所有頻道、藝人、公司一概冇任何關聯，亦唔涉及任何盈利、廣告或課金。
              </p>
              <p className="mt-2">
                收錄 {TOTAL_CARDS.toLocaleString()} 個頻道：香港 {HK_COUNT.toLocaleString()} 個、台灣 {(TOTAL_CARDS - HK_COUNT).toLocaleString()} 個。名稱、訂閱數、觀看數同簡介嚟自 YouTube 公開頻道頁，收集於 <b className="text-ink-80">2026 年 12 月</b>，之後訂閱同觀看數每週分批更新；頻道名單亦參考 Wikidata 同添達 KOL 目錄。分類由程式按簡介判斷，可能有錯。
              </p>
            </div>
            <div>
              <p>
                卡框、卡背同卡包係本站設計。頻道頭像版權屬各頻道擁有人，只用嚟識別頻道。影片縮圖直接由 YouTube 載入。
              </p>
              <p className="mt-2">
                {cloudReady ? "訪客嘅收藏同點數只保存喺瀏覽器。登入之後，收藏、點數同電郵會存喺 Google Firebase，只用嚟登入同步，可以隨時喺帳戶頁刪除。" : "收藏同點數只保存喺你嘅瀏覽器，唔會上傳。"}頻道持有人可以要求移除自己嘅卡。
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-pink-200">
                <Heart size={12} /> 玩法概念致敬日本嘅「YouTuberガチャ」同各類集換式卡牌遊戲。
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
