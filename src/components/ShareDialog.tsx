import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Channel } from "../data/channels";
import { drawResultImage } from "../lib/shareImage";
import { useGame } from "../lib/game";
import Modal from "./Modal";

export default function ShareDialog({ cards, onClose }: { cards: Channel[]; onClose: () => void }) {
  const { count } = useGame();
  const [pic, setPic] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    let url = "";
    drawResultImage(cards).then(
      (b) => {
        if (!live) return;
        url = URL.createObjectURL(b);
        setPic({ file: new File([b], "kong-card.png", { type: "image/png" }), url });
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [cards]);

  const canShare = !!pic && !!navigator.canShare?.({ files: [pic.file] });
  const share = async () => {
    try {
      await navigator.share({ files: [pic!.file], text: `我喺 Kong-Card 開咗包！ ${location.href.split(/[?#]/)[0]}` });
      count("shares");
    } catch {
      /* closed by the player */
    }
  };

  return (
    <Modal title="分享抽卡結果" onClose={onClose}>
      <div className="mx-auto grid aspect-[4/5] max-h-[56dvh] place-items-center overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04]">
        {pic ? <img src={pic.url} alt="抽卡結果圖片" className="h-full w-full object-contain" /> : <p className="text-sm text-white/75">{failed ? "整唔到圖片，請再試。" : "整緊圖片…"}</p>}
      </div>
      <div className="mt-4 flex gap-2">
        {canShare && (
          <button onClick={share} className="btn-primary flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-base font-black text-white">
            <Share2 size={18} /> 分享
          </button>
        )}
        <a
          href={pic?.url}
          download="kong-card.png"
          aria-disabled={!pic}
          onClick={() => pic && count("shares")}
          className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-base font-black text-white ${canShare ? "btn-ghost" : "btn-primary"} ${pic ? "" : "pointer-events-none opacity-50"}`}
        >
          <Download size={18} /> 下載
        </a>
      </div>
    </Modal>
  );
}
