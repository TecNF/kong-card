import { CATEGORIES, REGION_NAME, avatarUrl, type Channel } from "../data/channels";
import { RARITIES, RARITY_INFO, fmtWan, rarityOf } from "./gacha";

const W = 1080;
const H = 1350;
const SANS = '"Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif';
const BRAND = '"Zen Dots", sans-serif';

const loadImg = (src: string) =>
  new Promise<HTMLImageElement | null>((done) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => done(null);
    i.src = src;
  });

function fit(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  const chars = [...text];
  while (chars.length && g.measureText(chars.join("") + "…").width > max) chars.pop();
  return chars.join("").trimEnd() + "…";
}

function drawSpeaker(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.save();
  g.translate(x, y);
  g.scale(size / 64, size / 64);
  const bg = g.createLinearGradient(0, 0, 64, 64);
  bg.addColorStop(0, "#ff2e88");
  bg.addColorStop(0.6, "#7b2eff");
  bg.addColorStop(1, "#2ee6ff");
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, 64, 64, 16);
  g.fill();
  g.fillStyle = g.strokeStyle = "#fff";
  g.lineJoin = g.lineCap = "round";
  g.lineWidth = 4;
  const body = new Path2D("M12 26h8l12-10v32L20 38h-8z");
  g.fill(body);
  g.stroke(body);
  g.lineWidth = 4.5;
  g.stroke(new Path2D("M40.5 24.5a10.6 10.6 0 0 1 0 15M47 17.5a20.5 20.5 0 0 1 0 29"));
  g.restore();
}

function drawCard(g: CanvasRenderingContext2D, c: Channel, img: HTMLImageElement | null, x: number, y: number, w: number) {
  const h = w * 1.4;
  const u = w / 100;
  const rar = RARITY_INFO[rarityOf(c.subs)];
  const cat = CATEGORIES[c.cat];
  g.save();
  g.shadowColor = rar.glow;
  g.shadowBlur = 9 * u;
  g.fillStyle = "#171226";
  g.beginPath();
  g.roundRect(x, y, w, h, 6 * u);
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 1.6 * u;
  g.strokeStyle = rar.color;
  g.stroke();

  // art
  const ay = y + 17 * u;
  const ah = 84 * u;
  const art = g.createRadialGradient(x + w / 2, ay, 0, x + w / 2, ay, ah);
  art.addColorStop(0, cat.color);
  art.addColorStop(0.75, "#14102a");
  g.fillStyle = art;
  g.beginPath();
  g.roundRect(x + 4 * u, ay, w - 8 * u, ah, 3 * u);
  g.fill();
  const r = 31 * u;
  const cx = x + w / 2;
  const cy = ay + ah / 2;
  g.beginPath();
  g.arc(cx, cy, r + 1.4 * u, 0, 7);
  g.fillStyle = "#fff";
  g.fill();
  g.beginPath();
  g.arc(cx, cy, r, 0, 7);
  g.save();
  g.clip();
  g.fillStyle = "#2a2440";
  g.fill();
  if (img) g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  g.restore();

  // name and rarity
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.font = `900 ${7.6 * u}px ${SANS}`;
  g.fillStyle = "#fff";
  g.fillText(fit(g, c.name, 68 * u), x + 5 * u, y + 9.200 * u);
  g.fillStyle = rar.color;
  g.beginPath();
  g.roundRect(x + 77 * u, y + 4.500 * u, 18 * u, 9.500 * u, 2 * u);
  g.fill();
  g.fillStyle = "#0a0812";
  g.textAlign = "center";
  g.font = `900 ${6.500 * u}px ${SANS}`;
  g.fillText(rar.id, x + 86 * u, y + 9.500 * u);

  g.fillStyle = rar.color;
  g.font = `900 ${11.500 * u}px ${SANS}`;
  g.fillText(fmtWan(c.subs), cx, y + 113 * u);
  g.fillStyle = "rgba(255,255,255,.75)";
  g.font = `700 ${7 * u}px ${SANS}`;
  g.fillText(`${REGION_NAME[c.region]} · ${cat.name}`, cx, y + 127 * u);
  g.restore();
}

const ROWS: Record<number, number[]> = { 1: [1], 5: [3, 2], 10: [3, 4, 3] };

/** Picture of a draw, 1080 × 1350 (the tall size used by Instagram and Threads). */
export async function drawResultImage(cards: Channel[]): Promise<Blob> {
  const best = cards.reduce((a, b) => (RARITIES.indexOf(rarityOf(b.subs)) > RARITIES.indexOf(rarityOf(a.subs)) ? b : a));
  const top = rarityOf(best.subs);
  const title = cards.length === 1 ? `我抽到 ${top} 卡` : `${cards.length} 抽最高 ${top}`;
  const words = title + "香港台灣非官方粉絲創作" + cards.map((c) => c.name + CATEGORIES[c.cat].name).join("");
  const [imgs] = await Promise.all([
    Promise.all(cards.map((c) => loadImg(avatarUrl(c)))),
    Promise.race([
      Promise.all([document.fonts.load(`40px ${BRAND}`, "Kong-Card"), document.fonts.load(`900 40px ${SANS}`, words), document.fonts.load(`700 40px ${SANS}`, words)]).catch(() => null),
      new Promise((r) => setTimeout(r, 2500)),
    ]),
  ]);

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#0a0816";
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 560, 0, W / 2, 560, 760);
  glow.addColorStop(0, RARITY_INFO[top].glow.replace(/[\d.]+\)$/, ".34)"));
  glow.addColorStop(1, "transparent");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  drawSpeaker(g, 56, 48, 84);
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillStyle = "#fff";
  g.font = `40px ${BRAND}`;
  g.fillText("Kong-Card", 162, 91);
  g.textAlign = "right";
  g.font = `900 46px ${SANS}`;
  g.fillStyle = RARITY_INFO[top].color;
  g.fillText(title, W - 56, 91);

  const rows = ROWS[cards.length] ?? [cards.length];
  const perRow = Math.max(...rows);
  const gap = 26;
  const area = { top: 178, h: 1056 };
  const w = Math.min((W - 112 - gap * (perRow - 1)) / perRow, (area.h - gap * (rows.length - 1)) / rows.length / 1.4, 640);
  const h = w * 1.4;
  let y = area.top + (area.h - h * rows.length - gap * (rows.length - 1)) / 2;
  let i = 0;
  for (const n of rows) {
    let x = (W - w * n - gap * (n - 1)) / 2;
    for (let k = 0; k < n; k++, i++, x += w + gap) drawCard(g, cards[i], imgs[i], x, y, w);
    y += h + gap;
  }

  g.textAlign = "center";
  g.fillStyle = "rgba(255,255,255,.8)";
  g.font = `700 28px ${SANS}`;
  const site = /^https?:/.test(location.protocol) ? (location.host + location.pathname).replace(/\/(index\.html)?$/, "") : "";
  g.fillText(fit(g, [site, "非官方粉絲創作"].filter(Boolean).join(" · "), W - 112), W / 2, H - 56);

  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), "image/png"));
}
