import type { Result, Tone } from "./results.config";
import { MARKETS } from "./results.config";

/**
 * Paints one result as a poster for the Arc Gallery: the headline number set huge, the
 * label under it, two supporting figures and the market. Drawn on a 2D canvas in the
 * browser and handed to the gallery as a data URL, so there are no image files to keep
 * in step with the numbers. A result with real photography (Sultan) is painted over it.
 */

export const POSTER_W = 1480;
export const POSTER_H = 1000; // 1.48, the gallery's default ratio

const TONES: Record<Tone, { a: string; b: string; ink: string; base: string }> = {
  ion: { a: "#22d8ff", b: "#5b7cff", ink: "#c9f4ff", base: "#04080f" },
  violet: { a: "#7b61ff", b: "#22d8ff", ink: "#ddd6ff", base: "#05040f" },
  aurora: { a: "#2cf5b0", b: "#22d8ff", ink: "#cffff0", base: "#030a09" },
  gold: { a: "#d8b26a", b: "#8a5a1e", ink: "#f6e7c6", base: "#0a0805" },
};

function cssFont(variable: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

let grainTile: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 180;
  const g = c.getContext("2d")!;
  const img = g.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 14;
  }
  g.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fitText(g: CanvasRenderingContext2D, text: string, weight: number, family: string, max: number, start: number): number {
  let size = start;
  g.font = `${weight} ${size}px ${family}`;
  while (g.measureText(text).width > max && size > 40) {
    size -= 6;
    g.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

export async function paintPoster(r: Result, index: number): Promise<string> {
  const display = cssFont("--font-outfit", "Arial");
  const text = cssFont("--font-inter-tight", "Arial");
  await Promise.all([
    document.fonts.load(`700 200px ${display}`),
    document.fonts.load(`500 40px ${text}`),
  ]).catch(() => undefined);

  const W = POSTER_W;
  const H = POSTER_H;
  const tone = TONES[r.tone ?? "ion"];
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  // Ground
  g.fillStyle = tone.base;
  g.fillRect(0, 0, W, H);

  const photo = r.photo ? await loadImage(r.photo) : null;
  if (photo) {
    const s = Math.max(W / photo.naturalWidth, H / photo.naturalHeight);
    const pw = photo.naturalWidth * s;
    const ph = photo.naturalHeight * s;
    g.drawImage(photo, (W - pw) / 2, (H - ph) / 2, pw, ph);
    const shade = g.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "rgba(3,7,18,0.35)");
    shade.addColorStop(0.45, "rgba(3,7,18,0.55)");
    shade.addColorStop(1, "rgba(3,7,18,0.94)");
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
  } else {
    const glow = g.createRadialGradient(W * 0.82, H * 0.08, 0, W * 0.82, H * 0.08, W * 0.85);
    glow.addColorStop(0, `${tone.a}8c`);
    glow.addColorStop(0.35, `${tone.b}33`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
    const low = g.createRadialGradient(W * 0.1, H * 1.05, 0, W * 0.1, H * 1.05, W * 0.6);
    low.addColorStop(0, `${tone.b}30`);
    low.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = low;
    g.fillRect(0, 0, W, H);

    // Hairline grid, fading toward the top left
    g.save();
    g.strokeStyle = "rgba(255,255,255,0.05)";
    g.lineWidth = 1;
    for (let x = 0; x <= W; x += 74) {
      g.globalAlpha = 0.25 + 0.75 * (x / W);
      g.beginPath();
      g.moveTo(x + 0.5, 0);
      g.lineTo(x + 0.5, H);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (let y = 0; y <= H; y += 74) {
      g.beginPath();
      g.moveTo(0, y + 0.5);
      g.lineTo(W, y + 0.5);
      g.stroke();
    }
    g.restore();
  }

  g.fillStyle = g.createPattern(grain(), "repeat")!;
  g.fillRect(0, 0, W, H);

  // The gallery shows the middle 87% of each picture (1.15 overscan) and drifts it sideways a
  // little as it crosses the screen, so everything sits inside a generous safe area.
  const pad = Math.round(W * 0.13);
  const padY = Math.round(H * 0.11);
  const market = r.market ? MARKETS[r.market].short : "";

  // Top row: channel on the left, index and market on the right
  g.textBaseline = "top";
  g.font = `500 32px ${text}`;
  g.fillStyle = "rgba(255,255,255,0.62)";
  g.fillText(r.channel.toUpperCase(), pad, padY, (W - pad * 2) * 0.72);
  g.textAlign = "right";
  g.fillText(`${String(index + 1).padStart(2, "0")}  ·  ${market}`, W - pad, padY);
  g.textAlign = "left";

  // Hairline under the top row
  g.fillStyle = "rgba(255,255,255,0.14)";
  g.fillRect(pad, padY + 56, W - pad * 2, 1);

  // The headline number
  const value = r.headline.value;
  const size = fitText(g, value, 700, display, W - pad * 2, 300);
  g.textBaseline = "alphabetic";
  const base = H - padY - 150;
  const fill = g.createLinearGradient(0, base - size, 0, base);
  fill.addColorStop(0, "#ffffff");
  fill.addColorStop(1, tone.ink);
  g.fillStyle = fill;
  g.font = `700 ${size}px ${display}`;
  g.fillText(value, pad - size * 0.04, base);

  // Label under it
  g.font = `500 44px ${text}`;
  g.fillStyle = "rgba(255,255,255,0.8)";
  g.fillText(r.headline.label, pad, base + 66, W - pad * 2);

  // One supporting figure, bottom row
  const m = r.metrics[0];
  if (m) {
    g.fillStyle = tone.a;
    g.fillRect(pad, H - padY - 32, 12, 12);
    g.font = `600 40px ${text}`;
    g.fillStyle = "rgba(255,255,255,0.94)";
    g.fillText(m.value, pad + 30, H - padY - 16);
    const vw = g.measureText(m.value).width;
    g.font = `400 36px ${text}`;
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.fillText(m.label, pad + 30 + vw + 16, H - padY - 16);
  }

  return c.toDataURL("image/jpeg", 0.9);
}
