import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Play, X } from "lucide-react";
import { CARD_NO, CATEGORIES, REGION_NAME, TOTAL_CARDS, channelUrl, type Channel } from "../data/channels";
import { RARITY_INFO, fmtWan, rarityOf, starsOf } from "../lib/gacha";
import { loadTopVideos, thumbUrl, videoUrl, type TopVideo } from "../lib/videos";
import { CardFront } from "./CardFace";

export default function ChannelDetail({ ch, copies, onClose }: { ch: Channel; copies: number; onClose: () => void }) {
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
      before?.focus?.();
    };
  }, []);

  const rar = rarityOf(ch.subs);
  const facts: [string, string][] = [
    ["訂閱人數", fmtWan(ch.subs)],
    ["累積觀看", fmtWan(ch.views)],
    ["影片數量", ch.videos.toLocaleString()],
    ["等級", `${starsOf(ch.subs)} ★`],
    ["持有張數", copies ? `×${copies}` : "未入手"],
    ["Handle", ch.handle ? `@${ch.handle}` : "—"],
  ];

  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-[70] grid place-items-center p-3 sm:p-4" onClick={onClose}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={ch.name}
        tabIndex={-1}
        className="rise-in relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-3xl border border-white/12 bg-[#0d0a1c] p-5 outline-none sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} aria-label="關閉" className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-white/20">
          <X size={18} />
        </button>
        <div className="grid gap-5 md:grid-cols-[250px_minmax(0,1fr)] md:gap-6">
          <div className={`mx-auto w-full max-w-[210px] md:max-w-none ${copies ? "" : "silhouette"}`}>
            <CardFront ch={ch} />
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 pr-10 text-[11px]">
                <span className="rounded px-1.5 font-black text-black" style={{ background: RARITY_INFO[rar].color }}>
                  {rar}
                </span>
                <span className="font-bold" style={{ color: CATEGORIES[ch.cat].color }}>
                  {REGION_NAME[ch.region]} · {CATEGORIES[ch.cat].name}
                </span>
                <span className="text-white/55">
                  No.{String(CARD_NO[ch.id]).padStart(4, "0")}/{TOTAL_CARDS}
                </span>
              </div>
              <h3 className="font-serif-tc mt-2 text-2xl font-black [overflow-wrap:anywhere]">{ch.name}</h3>
            </div>
            <a
              href={channelUrl(ch)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-black text-white no-underline"
            >
              <ExternalLink size={16} /> 去 YouTube 睇頻道
            </a>
            <dl className="grid grid-cols-3 gap-2">
              {facts.map(([k, v]) => (
                <div key={k} className="min-w-0 rounded-xl border border-white/8 bg-white/[0.04] px-3 py-2">
                  <dt className="text-[11px] text-white/60">{k}</dt>
                  <dd className="truncate text-sm font-black text-white/90" title={v}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-sm leading-relaxed text-white/80 [overflow-wrap:anywhere]">{ch.desc}</p>
          </div>
        </div>
        <TopVideos key={ch.id} ch={ch} />
      </div>
    </div>,
    document.body,
  );
}

function TopVideos({ ch }: { ch: Channel }) {
  const [videos, setVideos] = useState<TopVideo[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    loadTopVideos(ch.id).then(
      (v) => live && setVideos(v),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [ch.id]);

  return (
    <section className="mt-6 border-t border-white/10 pt-5">
      <h4 className="mb-3 text-sm font-black text-white/90">最多人睇嘅影片</h4>
      {failed && <p className="text-sm text-white/65">影片資料載入唔到，可以直接去頻道睇。</p>}
      {videos?.length === 0 && <p className="text-sm text-white/65">呢個頻道暫時冇公開影片資料。</p>}
      {!failed && videos?.length !== 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {videos
            ? videos.map((v) => (
                <li key={v.id} className="min-w-0">
                  <a href={videoUrl(v)} target="_blank" rel="noreferrer noopener" className="group block text-white no-underline" title={v.title}>
                    <span className="relative block aspect-video overflow-hidden rounded-xl bg-white/10">
                      <img
                        src={thumbUrl(v)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.visibility = "hidden";
                        }}
                      />
                      <span className="absolute bottom-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/75 group-hover:bg-pink-600">
                        <Play size={13} fill="currentColor" />
                      </span>
                      {v.short && <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold">Shorts</span>}
                    </span>
                    <span className="mt-1.5 line-clamp-2 text-xs font-bold leading-snug [overflow-wrap:anywhere] group-hover:text-pink-200">{v.title}</span>
                    <span className="mt-0.5 block text-[11px] text-white/65">{fmtWan(v.views)} 次觀看</span>
                  </a>
                </li>
              ))
            : [0, 1, 2, 3].map((i) => <li key={i} className="aspect-video rounded-xl bg-white/[0.06]" />)}
        </ul>
      )}
    </section>
  );
}
