'use client'

import * as React from "react";

import { sameOriginImageUrl } from "./imageSrc.ts";
import { toneForSurface, type Rgba } from "./surfaceTone.ts";

/*
 * Dithered image: redraws a photo as 1-bit pixels (ink or paper), so tone comes from dot density,
 * like an old Mac or Game Boy screen. Runs on a canvas in the browser; any CORS-enabled image works.
 * If the image can't be read (no CORS), it falls back to the plain photo.
 *  - Default: Floyd–Steinberg at 1px, mint on black, hover reveals the photo (the house style).
 *  - tone "auto" (default) picks the dots from the block around the image: white on a mint block,
 *    mint on a white one (and on black), so the dots never match the block (surfaceTone.ts).
 *  - algorithm: "floyd-steinberg" (fine grain, default), "atkinson" (crisp, high contrast), "bayer" (regular crosshatch)
 *  - mode "mono": ink on paper. mode "color": lit pixels keep the photo's own color (on black).
 *  - reveal (on by default): hovering swaps to the real photo with a stepped fade (6 hard steps, 0.6s).
 * Sanity and Unsplash images load through Next's image optimizer, on the site's own origin
 * (imageSrc.ts), so the canvas can read them on localhost and Vercel previews too.
 */

/**
 * A photo redrawn as a 1px Floyd–Steinberg stipple on black: white dots on a mint block, mint
 * dots elsewhere. Hover reveals the real photo.
 */
export interface DitheredImageProps {
  /** Image URL. Must allow CORS (Sanity CDN and Unsplash images go through the same-origin optimizer); otherwise the plain photo shows. */
  src: string;
  /** Alt text, read as the image's name (role="img"). Empty (the default): decorative, hidden from screen readers. */
  alt?: string;
  /** CSS width. Default "100%". */
  width?: number | string;
  /** CSS height. Default 320. */
  height?: number | string;
  /** Size of one dither pixel in CSS px. Default 1 (fine stipple, the house style); 2–3 grainier, 4–5 chunky. */
  pixelSize?: number;
  /** "floyd-steinberg" (default, fine grain), "atkinson" (crisp), "bayer" (regular crosshatch). */
  algorithm?: DitherAlgorithm;
  /** Dot color: "auto" (default) is white on a mint block and mint on a white or black one; or "mint" or "white". */
  tone?: "auto" | "mint" | "white";
  /** Custom dot color; overrides tone. */
  ink?: string;
  /** Background color. Default var(--black). */
  paper?: string;
  /** "mono": ink on paper. "color": lit pixels keep the photo's hue. */
  mode?: "mono" | "color";
  /** Midtone curve after auto-levels. Above 1 darkens (sparser ink). Default 1.6, or 1 with invert. */
  gamma?: number;
  /** 0–1. Fades the edges to the paper color so bright backdrops don't flood the frame. Default 0.7, or 0 with invert. */
  vignette?: number;
  /** Where exposure is measured: "center" (default, the face in a portrait) or "full" (the whole image). */
  levelsFrom?: "center" | "full";
  /** Local contrast, 0–2. Keeps facial features against bright or dark backdrops. Default 0.8. */
  detail?: number;
  /** Contrast multiplier. Default 1.1. */
  contrast?: number;
  /** Brightness offset, -0.5 to 0.5. Default 0. */
  brightness?: number;
  /** Swap light and dark (use for dark ink on light paper). */
  invert?: boolean;
  /** Hovering (or touching) reveals the real photo with a stepped fade: 6 hard steps over 0.6s. Default true. */
  reveal?: boolean;
  /** Show the photo now, e.g. while a parent card is hovered. Uses the same stepped fade. */
  revealed?: boolean;
  /** Corner radius. Photos use var(--radius-photo). */
  radius?: number | string;
  /** Crop focus, like object-position. Default "50% 50%". */
  position?: string;
  style?: React.CSSProperties;
}

export type DitherAlgorithm = "atkinson" | "floyd-steinberg" | "bayer";

type Rgb = [number, number, number];

const BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];

/**
 * Resolves any CSS color (including var(--token)) to RGB by letting the browser compute it. The
 * probe goes inside `scope`, the image's own element, so it sees whatever the tokens resolve to
 * there.
 */
function hex(c: string, scope: HTMLElement): Rgb {
  const el = document.createElement("span");
  el.style.color = c; scope.appendChild(el);
  const m = getComputedStyle(el).color.match(/\d+/g); el.remove();
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [0, 0, 0];
}

/**
 * The backgrounds from `el`'s parent up to the root, as RGBA. A 1×1 canvas turns whatever the
 * browser computes (rgb(), color(srgb …), oklch()…) into bytes.
 */
function ancestorBackgrounds(el: HTMLElement): Rgba[] {
  const out: Rgba[] = [];
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return out;
  for (let n = el.parentElement; n; n = n.parentElement) {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = getComputedStyle(n).backgroundColor;
    probe.fillRect(0, 0, 1, 1);
    const d = probe.getImageData(0, 0, 1, 1).data;
    out.push([d[0], d[1], d[2], d[3]]);
  }
  return out;
}

function dither(lum: Float32Array, w: number, h: number, algorithm: DitherAlgorithm): Uint8Array {
  const out = new Uint8Array(w * h);
  if (algorithm === "bayer") {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      out[i] = lum[i] > (BAYER[(y % 8) * 8 + (x % 8)] + 0.5) / 64 ? 1 : 0;
    }
    return out;
  }
  const buf = Float32Array.from(lum);
  const k: Array<[number, number, number]> = algorithm === "floyd-steinberg"
    ? [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]]
    : [[1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = buf[i], n = v > 0.5 ? 1 : 0, err = v - n;
    out[i] = n;
    for (const [dx, dy, f] of k) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy < h) buf[yy * w + xx] += err * f;
    }
  }
  return out;
}

const TONES = { mint: "var(--mint)", white: "var(--white)" };

export function DitheredImage({
  src, alt = "", width = "100%", height = 320, pixelSize = 1, algorithm = "floyd-steinberg",
  tone = "auto", ink: inkProp, paper = "var(--black)", mode = "mono", contrast = 1.1, brightness = 0, gamma, vignette, detail = 0.8, levelsFrom = "center",
  invert = false, reveal = true, revealed, radius = 0, position = "50% 50%", style,
}: DitheredImageProps) {
  // "auto" is resolved when drawing, from the blocks around the image.
  const ink = inkProp || (tone === "auto" ? "auto" : TONES[tone] || TONES.mint);
  const url = sameOriginImageUrl(src);
  const wrap = React.useRef<HTMLDivElement>(null);
  const cvs = React.useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  // Reveal: hover or touch swaps the dither for the photo with a stepped fade (6 hard steps, 0.6s).
  const swap = (to: boolean) => setHover(to);
  // `revealed` lets a parent (a card) show the photo when the whole card is hovered.
  const showPhoto = !!revealed || hover;
  // The same on the server and in the browser (no hydration mismatch). With reduced motion the
  // global rule in tokens.css cuts it to 0ms, so the photo swaps at once.
  const fade = "opacity 600ms steps(6)";

  React.useEffect(() => {
    let cancelled = false;
    const img = new Image();
    const draw = () => {
      const el = wrap.current, c = cvs.current;
      if (!el || !c || !img.naturalWidth) return;
      const W = el.clientWidth, H = el.clientHeight;
      const cols = Math.max(1, Math.floor(W / pixelSize)), rows = Math.max(1, Math.floor(H / pixelSize));
      const off = document.createElement("canvas");
      off.width = cols; off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;
      const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
      const [px, py] = position.split(" ").map((p) => parseFloat(p) / 100);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      o.drawImage(img, (cols - dw) * px, (rows - dh) * py, dw, dh);
      let data: Uint8ClampedArray;
      try { data = o.getImageData(0, 0, cols, rows).data; } catch { setFailed(true); return; }
      const n = cols * rows, lum = new Float32Array(n);
      for (let i = 0; i < n; i++) lum[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
      // Local contrast: push each pixel away from its neighborhood average so faces keep their features
      // against much brighter or darker backgrounds.
      if (detail > 0) {
        const r = Math.max(2, Math.round(Math.min(cols, rows) / 10));
        const tmp = new Float32Array(n), blur = new Float32Array(n);
        for (let y = 0; y < rows; y++) { let acc = 0, cnt = 0; for (let x = -r; x < cols; x++) { if (x + r < cols) { acc += lum[y * cols + x + r]; cnt++; } if (x - r - 1 >= 0) { acc -= lum[y * cols + x - r - 1]; cnt--; } if (x >= 0) tmp[y * cols + x] = acc / cnt; } }
        for (let x = 0; x < cols; x++) { let acc = 0, cnt = 0; for (let y = -r; y < rows; y++) { if (y + r < rows) { acc += tmp[(y + r) * cols + x]; cnt++; } if (y - r - 1 >= 0) { acc -= tmp[(y - r - 1) * cols + x]; cnt--; } if (y >= 0) blur[y * cols + x] = acc / cnt; } }
        for (let i = 0; i < n; i++) lum[i] = lum[i] + detail * (lum[i] - blur[i]);
      }
      // Auto-levels: stretch the 2nd–98th percentile to full range so flat photos still get detail.
      // Levels come from the middle of the frame by default (where a portrait's face is), so a bright
      // wall or dark shirt doesn't decide the exposure.
      let sample = lum;
      if (levelsFrom === "center") {
        const xs = Math.floor(cols * 0.3), xe = Math.ceil(cols * 0.7), ys = Math.floor(rows * 0.2), ye = Math.ceil(rows * 0.6);
        sample = new Float32Array((xe - xs) * (ye - ys));
        let k = 0;
        for (let y = ys; y < ye; y++) for (let x = xs; x < xe; x++) sample[k++] = lum[y * cols + x];
      }
      const sorted = Float32Array.from(sample).sort(), m = sorted.length;
      const lo = sorted[Math.floor(m * 0.02)], hi = sorted[Math.floor(m * 0.98)], span = Math.max(hi - lo, 0.05);
      // Lit pixels are the ink, so on a dark paper a gamma above 1 keeps them sparse, like a screen glowing in the dark.
      const g = gamma != null ? gamma : invert ? 1 : 1.6;
      // Vignette fades the edges toward the paper so bright backdrops don't flood the frame.
      const vg = vignette != null ? vignette : invert ? 0 : 0.7;
      for (let i = 0; i < n; i++) {
        let v = Math.min(1, Math.max(0, (lum[i] - lo) / span));
        v = Math.pow(v, g);
        if (vg > 0) {
          const x = (i % cols) / cols - 0.5, y = Math.floor(i / cols) / rows - 0.45;
          v *= 1 - vg * Math.min(1, Math.pow(Math.sqrt(x * x + y * y) / 0.62, 2.2));
        }
        v = (v - 0.5) * contrast + 0.5 + brightness;
        lum[i] = invert ? 1 - v : v;
      }
      const bits = dither(lum, cols, rows, algorithm);
      const dots = ink === "auto" ? TONES[toneForSurface(ancestorBackgrounds(el))] : ink;
      const [ir, ig, ib] = hex(dots, el), [pr, pg, pb] = hex(paper, el);
      const outImg = o.createImageData(cols, rows);
      for (let i = 0; i < bits.length; i++) {
        let r = pr, g = pg, b = pb;
        if (bits[i]) {
          if (mode === "color") {
            const sr = data[i * 4], sg = data[i * 4 + 1], sb = data[i * 4 + 2], mx = Math.max(sr, sg, sb, 1);
            r = Math.min(255, (sr / mx) * 255); g = Math.min(255, (sg / mx) * 255); b = Math.min(255, (sb / mx) * 255);
          } else { r = ir; g = ig; b = ib; }
        }
        outImg.data[i * 4] = r; outImg.data[i * 4 + 1] = g; outImg.data[i * 4 + 2] = b; outImg.data[i * 4 + 3] = 255;
      }
      o.putImageData(outImg, 0, 0);
      c.width = cols; c.height = rows;
      const ctx = c.getContext("2d");
      if (ctx) ctx.drawImage(off, 0, 0);
    };
    img.crossOrigin = "anonymous";
    img.onload = () => { if (!cancelled) draw(); };
    img.onerror = () => { if (!cancelled) setFailed(true); };
    img.src = url;
    const ro = new ResizeObserver(draw);
    if (wrap.current) ro.observe(wrap.current);
    return () => { cancelled = true; ro.disconnect(); };
  }, [url, pixelSize, algorithm, ink, paper, mode, contrast, brightness, gamma, vignette, detail, levelsFrom, invert, position]);

  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };
  return (
    <div
      ref={wrap}
      // With alt text it's an image named by it; with none (or "") it's decorative, so it's hidden
      // from screen readers like an <img alt="">.
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      onMouseEnter={() => reveal && swap(true)}
      onMouseLeave={() => reveal && swap(false)}
      onTouchStart={() => reveal && swap(true)}
      onTouchEnd={() => reveal && swap(false)}
      style={{ position: "relative", width, height, overflow: "hidden", borderRadius: radius, backgroundColor: paper, flexShrink: 0, cursor: reveal ? "pointer" : "default", ...style }}
    >
      {!failed && <canvas ref={cvs} aria-hidden="true" style={{ ...fill, imageRendering: "pixelated", opacity: reveal && showPhoto ? 0 : 1, transition: fade }}></canvas>}
      {(failed || reveal) && (
        // The photo under the dither (and the fallback when the canvas can't read it): a plain
        // <img> at the same URL the canvas reads, so it comes from the browser cache.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" aria-hidden="true" style={{ ...fill, objectFit: "cover", objectPosition: position, opacity: failed || showPhoto ? 1 : 0, transition: fade }} />
      )}
    </div>
  );
}
