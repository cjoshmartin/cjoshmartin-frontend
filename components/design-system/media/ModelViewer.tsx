'use client'

import * as React from "react";
import type * as Three from "three";

import { silhouette, smoothEdges } from "./silhouette.ts";

/*
 * 3D model viewer as an old CRT terminal. From app/components/STLFileArea.tsx, restyled:
 *  1. Scrolls into view → the tube powers on (a dot, then the frame grows out in echoing rings).
 *  2. The STL loads in the background (lazily, only once visible) while boot text types out and
 *     a segmented LOADING bar fills with real download progress.
 *  3. The model appears as a glowing wireframe and spins slowly. The bar becomes a ROTATION dial:
 *     dragging the model or the bar stops the spin; dragging the bar turns the model, and turning
 *     the model moves the bar. The [spinning] / [paused] label shows which it is; clicking it
 *     toggles the spin.
 * three.js (the site's own npm copy) is loaded with a dynamic import on first view.
 */

/**
 * STL model viewer styled as a CRT terminal: powers on when scrolled into view, types boot text
 * while the model loads, then shows a glowing wireframe with a draggable rotation bar.
 */
export interface ModelViewerProps {
  /** URL of an .stl file (ASCII or binary). Must allow CORS. Loaded only once the viewer is visible. */
  src: string;
  /** File name shown in the boot text. Default: taken from src. */
  name?: string;
  /** Screen height in px. Default 440. */
  height?: number;
  /** Mesh scale. Default: fit the model to the screen. */
  scale?: number;
  /** Phosphor color: "mint" (default) or "white". Colors the tube glow, boot text, bar and wireframe. */
  tone?: "mint" | "white";
  /** Custom phosphor color; overrides tone. */
  ink?: string;
  /** Auto-spin speed in radians per frame. Default 0.004 (about 26s per turn). */
  speed?: number;
  /** Italic line under the screen. */
  caption?: string;
}

type Phase = "off" | "powering" | "boot" | "ready" | "error";

type Drag = { kind: "model"; x: number; y: number } | { kind: "bar" };

/** Animation state the render loop and the pointer handlers share, kept out of React state. */
interface ViewerState {
  spinning: boolean;
  angle: number;
  tilt: number;
  drag: Drag | null;
  last: number;
  resumeAt: number | null;
  reduce: boolean;
  mode?: "off" | "ready";
  prevA?: number;
  wrap?: { t: number; from: number; back: boolean } | null;
}

const TAU = Math.PI * 2;
/**
 * An edge is drawn where its two faces meet at this many degrees or more. At 15° the shallow creases
 * and the rounded parts lost their lines; at 5° every facet of a fillet is drawn, as solid hatching.
 * Smooth edges below it are drawn only while they are on the outline (silhouette.ts).
 */
const CREASE_ANGLE = 10;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const dots = (label: string, status: string, w = 40) => label + " " + ".".repeat(Math.max(3, w - label.length)) + " " + status;
function resolveColor(el: HTMLElement, c: string): number {
  const s = document.createElement("span");
  s.style.color = c; el.appendChild(s);
  const m = getComputedStyle(s).color.match(/\d+/g); s.remove();
  return m ? (Number(m[0]) << 16) | (Number(m[1]) << 8) | Number(m[2]) : 0x85ffa7;
}
const KEYFRAMES = `
@keyframes crt-grow { 0% { transform: scale(.26,.2); opacity: 0 } 10% { opacity: 1 } 100% { transform: scale(1,1); opacity: 1 } }
@keyframes crt-echo { 0% { transform: scale(.26,.2); opacity: 0 } 15% { opacity: .7 } 100% { transform: scale(.9,.9); opacity: 0 } }
@keyframes crt-dash { 0% { opacity: 0; transform: scaleX(.2) } 15% { opacity: 1; transform: scaleX(1) } 45% { opacity: 1 } 70% { opacity: 0 } 100% { opacity: 0 } }
@keyframes crt-in { 0% { opacity: 0 } 30% { opacity: .8 } 40% { opacity: .3 } 60% { opacity: 1 } 100% { opacity: 1 } }
@keyframes crt-blink { 50% { opacity: 0 } }
@keyframes crt-flicker { 0%, 100% { opacity: .97 } 50% { opacity: 1 } }
`;

const TONES = { mint: "var(--mint)", white: "var(--white)" };

export function ModelViewer({ src, name, height = 440, scale, tone = "mint", ink: inkProp, speed = 0.004, caption = "(drag the model or the bar to turn it)" }: ModelViewerProps) {
  const ink = inkProp || TONES[tone] || TONES.mint;
  const root = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const fill = React.useRef<HTMLDivElement>(null);
  const readout = React.useRef<HTMLSpanElement>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const ghost = React.useRef<HTMLDivElement>(null);
  const st = React.useRef<ViewerState>({ spinning: true, angle: 0, tilt: -0.25, drag: null, last: 0, resumeAt: null, reduce: false });
  const [phase, setPhase] = React.useState<Phase>("off"); // off → powering → boot → ready | error
  const [lines, setLines] = React.useState<string[]>([]);
  const [spinning, setSpinning] = React.useState(true);
  const file = name || decodeURIComponent((src || "").split("/").pop()?.split("?")[0] || "model.stl");

  const stop =() => { Object.assign(st.current, { spinning: false, last: performance.now(), resumeAt: null }); setSpinning(false); };

  React.useEffect(() => {
    let cancelled = false;
    let raf: number | undefined;
    let renderer: Three.WebGLRenderer | undefined;
    let ro: ResizeObserver | undefined;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const push = (l: string) => { if (!cancelled) setLines((v) => [...v, l]); };
    const replaceLast = (l: string) => { if (!cancelled) setLines((v) => [...v.slice(0, -1), l]); };
    // Writes the bar's fill and readout straight to the DOM: it changes every frame.
    const setBarFrom = (frac: number, text: string) => {
      if (fill.current) fill.current.style.width = Math.max(0, Math.min(1, frac)) * 100 + "%";
      if (readout.current) readout.current.textContent = text;
    };

    async function load(onProgress: (fraction: number) => void): Promise<{ THREE: typeof Three; geom: Three.BufferGeometry }> {
      const [THREE, { STLLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/STLLoader.js")]);
      const res = await fetch(src);
      if (!res.ok) throw new Error(res.status + " " + src);
      if (!res.body) throw new Error("no response body: " + src);
      const total = +(res.headers.get("content-length") || 0) || 0;
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        onProgress(total ? got / total : 1 - 1 / (1 + got / 200000));
      }
      const buf = new Uint8Array(got); let o = 0;
      for (const c of chunks) { buf.set(c, o); o += c.length; }
      return { THREE, geom: new STLLoader().parse(buf.buffer) };
    }

    async function run() {
      let loadFrac = 0;
      const loading = load((f) => { loadFrac = f; });
      // Handled below, where the result is awaited; this keeps an early failure from being reported as unhandled.
      loading.catch(() => {});
      setPhase("powering");
      await sleep(reduce ? 0 : 1100);
      if (cancelled) return;
      setPhase("boot");
      const tick = () => { if (!cancelled && st.current.mode !== "ready") { setBarFrom(loadFrac, Math.round(loadFrac * 100) + "%"); requestAnimationFrame(tick); } };
      tick();
      const gap = reduce ? 0 : 200;
      push("CJM-BIOS v2.40  (C) Reprogrammed Software");
      push("");
      await sleep(gap); push(dots("CPU: IBM Plex Mono @ 14px", "OK"));
      await sleep(gap); push(dots("Memory Test: 4194304K", "OK"));
      const hasGL = !!document.createElement("canvas").getContext("webgl");
      await sleep(gap); push(dots("Detecting WebGL", hasGL ? "OK" : "FAILED"));
      await sleep(gap); push("Fetching " + file + " ...");
      let THREE: typeof Three, geom: Three.BufferGeometry;
      try {
        if (!hasGL) throw new Error("no WebGL");
        ({ THREE, geom } = await loading);
      } catch (e) {
        console.error("ModelViewer: could not load " + src, e);
        replaceLast(dots("Fetching " + file, "FAILED"));
        push("(the 3D model could not be loaded)");
        if (!cancelled) setPhase("error");
        return;
      }
      if (cancelled) return;
      loadFrac = 1;
      replaceLast(dots("Fetching " + file, "OK"));
      await sleep(gap); push(dots("Parsing STL", "OK"));
      await sleep(gap); push("Triangles: " + (geom.index ? geom.index.count : geom.attributes.position.count) / 3);
      await sleep(gap); push("Starting model-viewer.service ...");
      await sleep(reduce ? 0 : 350);
      if (cancelled) return;

      const el = stage.current;
      if (!el || !root.current) return;
      const color = resolveColor(root.current, ink);
      // Phosphor look: render at a low resolution and let it upscale soft, keep the last frames
      // as fading trails (preserveDrawingBuffer + a translucent black wipe), and flicker slightly.
      const gl = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
      renderer = gl;
      gl.setPixelRatio(0.85);
      gl.autoClear = false;
      gl.setClearColor(0x000000, 0);
      Object.assign(gl.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
      el.appendChild(gl.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(10, 1, 0.1, 100000);
      camera.position.set(350, 100, 0);
      camera.lookAt(0, 0, 0);
      geom.center();
      geom.computeBoundingSphere();
      const group = new THREE.Group();
      // A black body hides the back edges, so the wireframe reads like a solid object. It is pushed
      // well back (offset 4, not 1), or it covers the edges along the outline and they break up.
      group.add(new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 })));
      const lineMat = new THREE.LineBasicMaterial({ color, transparent: true });
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom, CREASE_ANGLE), lineMat));
      // The outline of the rounded sides, which have no creases to draw: the smooth edges between a
      // face turned to the camera and one turned away, found again every frame as the model turns.
      const smooth = smoothEdges(geom.attributes.position.array, CREASE_ANGLE);
      const outline = new Float32Array(smooth.count * 6);
      const outlineAttr = new THREE.BufferAttribute(outline, 3).setUsage(THREE.DynamicDrawUsage);
      const outlineGeom = new THREE.BufferGeometry();
      outlineGeom.setAttribute("position", outlineAttr);
      outlineGeom.setDrawRange(0, 0);
      const outlineLines = new THREE.LineSegments(outlineGeom, lineMat);
      // Its points change every frame, so its bounding sphere would go stale.
      outlineLines.frustumCulled = false;
      group.add(outlineLines);
      const eye = new THREE.Vector3();
      const wipeScene = new THREE.Scene(), wipeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      wipeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 })));
      group.scale.setScalar(scale != null ? scale : 15 / Math.max(geom.boundingSphere ? geom.boundingSphere.radius : 0, 0.0001));
      // Fit the camera's depth range tightly around the model. With the old 0.1–100000 range the
      // depth buffer couldn't tell an edge from the black body just behind it, so lines on faces
      // seen almost edge-on (the key holder at 180° and 352°) broke up into dots.
      const radius = (geom.boundingSphere ? geom.boundingSphere.radius : 0) * group.scale.x;
      const distance = camera.position.length();
      camera.near = Math.max(distance - 2 * radius, distance / 100);
      camera.far = distance + 2 * radius;
      scene.add(group);
      const size = () => {
        const w = el.clientWidth, h = el.clientHeight;
        gl.setSize(w, h, false);
        camera.aspect = w / Math.max(h, 1);
        camera.updateProjectionMatrix();
      };
      size();
      ro = new ResizeObserver(size);
      ro.observe(el);
      st.current.reduce = reduce;
      if (reduce) { st.current.spinning = false; setSpinning(false); }
      st.current.mode = "ready";
      setPhase("ready");
      const loop = () => {
        const s = st.current, now = performance.now();
        // Idle for 10s after a stop: the bar blinks, the model glitches, then the spin resumes.
        if (!s.spinning && !s.drag && !s.reduce) {
          if (s.resumeAt == null && now - s.last > 10000) s.resumeAt = now + 1600;
          if (s.resumeAt != null) {
            const left = s.resumeAt - now;
            if (bar.current) bar.current.style.opacity = String(left > 400 ? (Math.floor(now / 200) % 2 ? 0.2 : 1) : 1);
            group.visible = left > 400 || Math.floor(now / 45) % 2 === 0;
            if (left <= 0) { group.visible = true; s.resumeAt = null; s.spinning = true; setSpinning(true); }
          }
        } else if (s.resumeAt != null || !group.visible) {
          s.resumeAt = null; group.visible = true;
          if (bar.current) bar.current.style.opacity = "1";
        }
        if (s.spinning) s.angle = (s.angle + speed) % TAU;
        group.rotation.set(s.tilt, s.angle, 0);
        group.updateMatrixWorld();
        group.worldToLocal(eye.copy(camera.position));
        outlineGeom.setDrawRange(0, silhouette(smooth, eye, outline));
        outlineAttr.needsUpdate = true;
        const a = ((s.angle % TAU) + TAU) % TAU;
        // Wrapping past 360°/0°: the old fill drops out in stepped flickers (like a CRT redraw)
        // while the border flares, so the jump reads as a deliberate carriage return.
        if (s.prevA != null && Math.abs(a - s.prevA) > Math.PI) s.wrap = { t: now, from: s.prevA / TAU, back: a > s.prevA };
        s.prevA = a;
        const w = s.wrap, age = w ? now - w.t : 0;
        if (ghost.current && bar.current) {
          if (w && age < 420) {
            const step = Math.floor(age / 60);
            // Both directions: the fill blinks in and out. Going forward, the old full fill also drops out behind it.
            if (fill.current) fill.current.style.opacity = step % 2 ? "0.1" : "1";
            ghost.current.style.width = "calc((100% - 4px) * " + w.from + ")";
            ghost.current.style.opacity = String(w.back ? 0 : step % 2 ? 0.15 : Math.max(0, 1 - step / 7));
            bar.current.style.boxShadow = "0 0 " + (14 - step * 1.5) + "px " + ink + ", inset 0 0 8px color-mix(in srgb, " + ink + " 50%, transparent)";
          } else if (w) {
            s.wrap = null;
            if (fill.current) fill.current.style.opacity = "1";
            ghost.current.style.opacity = "0";
            bar.current.style.boxShadow = "0 0 6px " + ink;
          }
        }
        setBarFrom(a / TAU, String(Math.round((a / TAU) * 360) % 360).padStart(3, "0") + "°");
        lineMat.opacity = 0.78 + Math.random() * 0.22;
        if (Math.random() < 0.02) el.style.transform = "translateX(" + (Math.random() < 0.5 ? -1 : 1) + "px)";
        else if (el.style.transform) el.style.transform = "";
        gl.render(wipeScene, wipeCam);
        gl.clearDepth();
        gl.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      loop();
    }

    st.current.mode = "off";
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    return () => {
      cancelled = true;
      io.disconnect();
      if (raf != null) cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      if (renderer) { renderer.dispose(); renderer.domElement.remove(); }
      setPhase("off"); setLines([]);
    };
  }, [src, scale, ink, speed, file]);

  // Drag the model left/right to turn it around Y. The tilt stays fixed.
  const onStageDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "ready") return;
    stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    st.current.drag = { kind: "model", x: e.clientX, y: e.clientY };
  };
  // Drag the bar: its position sets the angle.
  const barTo = (e: React.PointerEvent<HTMLDivElement>, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    st.current.angle = Math.max(0, Math.min(0.9999, (e.clientX - r.left) / r.width)) * TAU;
  };
  const onBarDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "ready") return;
    stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    st.current.drag = { kind: "bar" };
    barTo(e, e.currentTarget);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = st.current.drag;
    if (!d) return;
    if (d.kind === "bar") return barTo(e, e.currentTarget);
    st.current.angle += (e.clientX - d.x) * 0.01;
    d.x = e.clientX;
    st.current.last = performance.now();
  };
  const onUp = () => { st.current.drag = null; st.current.last = performance.now(); };
  // Leaving the viewer resumes the spin right away (after the quick glitch).
  const onLeave = () => {
    const s = st.current;
    if (phase === "ready" && !s.spinning && !s.drag && !s.reduce) s.resumeAt = Math.min(s.resumeAt ?? Infinity, performance.now() + 400);
  };
  const toggle = () => { const v = !st.current.spinning; Object.assign(st.current, { spinning: v, last: performance.now(), resumeAt: null }); setSpinning(v); };

  const on = phase !== "off";
  const glow = "0 0 6px " + ink;
  const radius = "26px / 34px";
  const frame: React.CSSProperties = { position: "absolute", inset: 0, borderRadius: radius, border: "2px solid " + ink, pointerEvents: "none" };
  return (
    <div>
      <style>{KEYFRAMES}</style>
      <div ref={root} onPointerLeave={onLeave} style={{ position: "relative", height, borderRadius: radius, backgroundColor: "#000", overflow: "hidden", color: ink, fontFamily: "var(--font-mono)" }}>
        {/* Tube edge: faint when off, glowing once powered */}
        <div style={{ ...frame, borderColor: on ? ink : "var(--gray-2)", boxShadow: on ? "0 0 12px color-mix(in srgb, " + ink + " 55%, transparent), inset 0 0 14px color-mix(in srgb, " + ink + " 35%, transparent)" : "none", animation: phase === "powering" ? "crt-grow 900ms cubic-bezier(.2,.75,.25,1) both" : "none", zIndex: 3 }}></div>
        {phase === "powering" && <>
          <div style={{ ...frame, animation: "crt-echo 900ms 120ms cubic-bezier(.2,.75,.25,1) both", zIndex: 3 }}></div>
          <div style={{ ...frame, animation: "crt-echo 900ms 240ms cubic-bezier(.2,.75,.25,1) both", zIndex: 3 }}></div>
          <div style={{ position: "absolute", left: "46%", width: "8%", top: "50%", height: 3, marginTop: -1, borderRadius: 2, border: "1px solid " + ink, boxShadow: glow, animation: "crt-dash 900ms ease-out both", zIndex: 3 }}></div>
        </>}
        {(phase === "boot" || phase === "ready" || phase === "error") && (
          <div style={{ position: "absolute", inset: 0, animation: "crt-in 450ms steps(6) both, crt-flicker 120ms 450ms infinite" }}>
            <div
              ref={stage}
              onPointerDown={onStageDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              style={{ position: "absolute", inset: 0, cursor: phase === "ready" ? "grab" : "default", touchAction: "pan-y", filter: "blur(0.4px) drop-shadow(0 0 1.5px " + ink + ") drop-shadow(0 0 6px color-mix(in srgb, " + ink + " 55%, transparent))" }}
            ></div>
            <pre aria-live="polite" style={{ position: "absolute", top: 18, left: 24, right: 24, margin: 0, fontSize: 12, lineHeight: 1.4, whiteSpace: "pre-wrap", textShadow: glow, pointerEvents: "none", opacity: phase === "ready" ? 0.75 : 1 }}>
              {lines.join("\n")}
              {phase !== "error" && <span style={{ animation: "crt-blink 1s steps(1) infinite" }}>{"\n"}█</span>}
            </pre>
            <div style={{ position: "absolute", left: 24, right: 24, bottom: 18, display: "flex", flexDirection: "column", gap: 4, fontSize: 12, textShadow: glow }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                <span>{phase === "ready" ? "ROTATION" : "LOADING"}</span>
                <span style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                  {/* The state, not the action: "[pause]" while it turned read as "paused". The title says what a click does. */}
                  {phase === "ready" && <button type="button" onClick={toggle} title={spinning ? "Pause the spin" : "Spin the model"} style={{ font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, cursor: "pointer", textShadow: "inherit" }}>[{spinning ? "spinning" : "paused"}]</button>}
                  <span ref={readout}>0%</span>
                </span>
              </div>
              <div
                ref={bar}
                role={phase === "ready" ? "slider" : "progressbar"}
                aria-label={phase === "ready" ? "Model rotation" : "Loading model"}
                onPointerDown={onBarDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                style={{ position: "relative", height: 16, padding: 2, border: "1px solid " + ink, boxShadow: glow, cursor: phase === "ready" ? "ew-resize" : "default", touchAction: "none" }}
              >
                <div ref={ghost} aria-hidden="true" style={{ position: "absolute", top: 2, bottom: 2, left: 2, width: 0, opacity: 0, background: "repeating-linear-gradient(90deg, " + ink + " 0 7px, transparent 7px 9px)", pointerEvents: "none" }}></div>
                <div ref={fill} style={{ height: "100%", width: 0, background: "repeating-linear-gradient(90deg, " + ink + " 0 7px, transparent 7px 9px)", boxShadow: glow }}></div>
              </div>
            </div>
          </div>
        )}
        {/* Glass: scanlines and a dark vignette */}
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: radius, pointerEvents: "none", zIndex: 2, background: "repeating-linear-gradient(0deg, rgb(0 0 0 / .28) 0 1px, transparent 1px 3px), radial-gradient(ellipse at center, transparent 55%, rgb(0 0 0 / .75) 100%)" }}></div>
      </div>
      <p style={{ marginTop: "0.5rem", marginBottom: 0 }}><i>{phase === "error" ? "(the 3D model could not be loaded)" : caption}</i></p>
    </div>
  );
}
