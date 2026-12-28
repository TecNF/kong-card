import { useState } from "react";
import {
  Drama,
  Gamepad2,
  Mic2,
  Clapperboard,
  Soup,
  Plane,
  Lightbulb,
  Newspaper,
  Star,
  Wand2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CATEGORIES, CARD_NO, REGION_NAME, TOTAL_CARDS, avatarUrl, type Channel } from "../data/channels";
import { SpeakerMark } from "./Logo";
import { RARITY_INFO, fmtWan, rarityOf, starsOf } from "../lib/gacha";

const ICONS: Record<string, LucideIcon> = {
  Drama,
  Gamepad2,
  Mic2,
  Clapperboard,
  Soup,
  Plane,
  Lightbulb,
  Newspaper,
  Wand2,
};

function firstGlyph(ch: Channel): string {
  const s = ch.name.trim();
  const c0 = Array.from(s)[0];
  return /[a-zA-Z]/.test(c0) ? c0.toUpperCase() : c0;
}

/** Channel headshot, falling back to the first letter of the name. */
export function Avatar({ ch, className = "" }: { ch: Channel; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={`avatar-fallback ${className}`}>{firstGlyph(ch)}</span>;
  return <img src={avatarUrl(ch)} alt="" loading="lazy" decoding="async" className={className} onError={() => setFailed(true)} />;
}

const SPARKLE_POS = [
  { top: "8%", left: "12%", delay: "0s" },
  { top: "18%", left: "82%", delay: "0.7s" },
  { top: "52%", left: "8%", delay: "1.3s" },
  { top: "70%", left: "88%", delay: "0.4s" },
  { top: "86%", left: "20%", delay: "1.8s" },
  { top: "36%", left: "70%", delay: "1s" },
];

export function CardFront({ ch, isNew, still }: { ch: Channel; isNew?: boolean; still?: boolean }) {
  const rar = rarityOf(ch.subs);
  const info = RARITY_INFO[rar];
  const cat = CATEGORIES[ch.cat];
  const Icon = ICONS[cat.icon] ?? Drama;
  const stars = starsOf(ch.subs);
  const no = CARD_NO[ch.id];
  const popPct = Math.min(100, Math.round((Math.log10(Math.max(ch.subs, 1)) / 7) * 100));

  return (
    <div className={`card r-${rar}${still ? " still" : ""}`} style={{ ["--cat-c" as string]: cat.color }}>
      {isNew && <div className="new-badge">NEW!</div>}
      <div className="card-frame">
        <div className="card-head">
          <div style={{ minWidth: 0 }}>
            <div className="card-name">{ch.name}</div>
          </div>
          <span className="rar-chip" style={{ background: `linear-gradient(135deg, ${info.color}, #fff6)` }}>
            {rar}
          </span>
        </div>

        <div className="card-art">
          <div className="art-ring" />
          <div className="art-photo"><Avatar key={ch.id} ch={ch} /></div>
          <Icon className="art-ghost" strokeWidth={1.4} />
          {rar === "UR" && <div className="holo holo-rainbow" />}
          {rar === "SSR" && <div className="holo holo-gold" />}
          {rar === "SR" && <div className="holo holo-soft" />}
          {!still && (rar === "SSR" || rar === "UR") &&
            SPARKLE_POS.map((p, i) => (
              <span
                key={i}
                className="sparkle"
                style={{ top: p.top, left: p.left, animationDelay: p.delay }}
              />
            ))}
        </div>

        <div className="card-stats">
          <span className="stars" aria-label={`level ${stars}`}>
            <Star size="1em" fill="currentColor" strokeWidth={0} style={{ display: "inline", verticalAlign: "-0.1em" }} />
            ×{stars}
          </span>
          <span style={{ color: "var(--dim)", fontSize: "2.7cqw" }}>人氣</span>
          <span style={{ fontWeight: 900, color: info.color, fontSize: "3.6cqw", fontFamily: "'Zen Dots',sans-serif" }}>
            {fmtWan(ch.subs)}
          </span>
          <div className="pop-bar">
            <div className="pop-fill" style={{ width: `${popPct}%`, background: `linear-gradient(90deg, ${cat.color}, #ffffff33)` }} />
          </div>
        </div>

        <div className="card-type">【{cat.name}·{REGION_NAME[ch.region]}頻道】</div>

        <div className="card-effect"><span>{ch.desc}</span></div>

        <div className="card-foot">
          <span>
            No.{String(no).padStart(4, "0")}/{TOTAL_CARDS}
          </span>
          <span className="card-handle">{ch.handle ? "@" + ch.handle : "Kong-Card"}</span>
        </div>
      </div>
    </div>
  );
}

export function CardBack() {
  return (
    <div className="card-back-face">
      <div className="card-back-logo">
        <SpeakerMark className="mark" />
        <div className="small">港卡</div>
        <div className="tiny">KONG-CARD</div>
      </div>
    </div>
  );
}
