// Draws a 1080×1920 shareable match card onto a canvas, entirely client-side.
import { asset } from "./asset";
import { kitNumber } from "@/components/site/Kit";

export interface ShareData {
  label: string;
  home: { id: string; slug: string; name: string };
  away: { id: string; slug: string; name: string };
  homeScore: number;
  awayScore: number;
  statusLine: string;        // e.g. "FULL TIME" / "LIVE 34'"
  scorers: string[];         // formatted, e.g. "Omar S. 11', 24'"
}

const W = 1080, H = 1920;
const C = { ground: "#04202f", panel: "#0a3247", orange: "#f59c24", ink: "#1c3447", text: "#fffef2", muted: "#a9c6d8", paper: "#fffef2" };

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
const pad2 = (n: number) => String(n).padStart(2, "0");

export async function drawMatchCard(canvas: HTMLCanvasElement, d: ShareData) {
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = C.ground; c.fillRect(0, 0, W, H);

  // header band
  c.fillStyle = C.orange; c.fillRect(0, 0, W, 210);
  c.fillStyle = C.ink; c.textAlign = "center";
  c.font = "900 64px Poppins, Arial, sans-serif"; c.fillText("HAGMA x LAMA", W / 2, 110);
  c.font = "700 30px Poppins, Arial, sans-serif"; c.fillText("VOLUME 2 · RAMADAN 2027", W / 2, 162);

  // label
  c.fillStyle = C.muted; c.font = "600 36px Poppins, Arial, sans-serif"; c.fillText(d.label, W / 2, 320);

  // kits
  const [kh, ka] = await Promise.all([loadImg(asset(`kits/kit${pad2(kitNumber(d.home))}.svg`)), loadImg(asset(`kits/kit${pad2(kitNumber(d.away))}.svg`))]);
  drawKit(c, kh, 250, 520, 230);
  drawKit(c, ka, 830, 520, 230);

  // team names
  c.fillStyle = C.text; c.font = "900 46px Poppins, Arial, sans-serif";
  wrapCentre(c, d.home.name, 250, 700, 360, 50);
  wrapCentre(c, d.away.name, 830, 700, 360, 50);

  // score
  c.fillStyle = C.text; c.font = "900 150px Poppins, Arial, sans-serif";
  c.fillText(`${d.homeScore}  -  ${d.awayScore}`, W / 2, 560);

  // status pill
  const pill = d.statusLine; c.font = "800 34px Poppins, Arial, sans-serif";
  const pw = c.measureText(pill).width + 64;
  c.fillStyle = d.statusLine.toUpperCase().startsWith("LIVE") ? "#a81f27" : C.panel;
  roundRect(c, W / 2 - pw / 2, 800, pw, 70, 35); c.fill();
  c.fillStyle = C.text; c.fillText(pill, W / 2, 847);

  // scorers
  c.textAlign = "left"; c.fillStyle = C.muted; c.font = "700 32px Poppins, Arial, sans-serif";
  c.fillText("SCORERS", 120, 1020);
  c.fillStyle = C.text; c.font = "600 38px Poppins, Arial, sans-serif";
  let y = 1090;
  for (const s of d.scorers.slice(0, 10)) { c.fillText("⚽  " + s, 120, y); y += 62; }
  if (d.scorers.length === 0) { c.fillStyle = C.muted; c.fillText("—", 120, y); }

  // footer
  c.textAlign = "center";
  c.fillStyle = C.orange; c.font = "900 56px Alexandria, Poppins, Arial, sans-serif"; c.fillText("لمتنا بتكبر", W / 2, H - 150);
  c.fillStyle = C.muted; c.font = "600 34px Poppins, Arial, sans-serif"; c.fillText("@hagmaxlama", W / 2, H - 90);
}

function drawKit(c: CanvasRenderingContext2D, img: HTMLImageElement | null, cx: number, cy: number, d: number) {
  c.save(); c.beginPath(); c.arc(cx, cy, d / 2, 0, Math.PI * 2); c.closePath();
  c.fillStyle = C.paper; c.fill();
  if (img) { const s = d * 0.72; c.drawImage(img, cx - s / 2, cy - s / 2, s, s); }
  c.restore();
}
function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function wrapCentre(c: CanvasRenderingContext2D, text: string, cx: number, y: number, maxW: number, lh: number) {
  const words = text.split(" "); const lines: string[] = []; let line = "";
  for (const w of words) { const test = line ? `${line} ${w}` : w; if (c.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => c.fillText(l, cx, y + i * lh));
}

export async function matchCardBlob(d: ShareData): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  await drawMatchCard(canvas, d);
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png"));
}
