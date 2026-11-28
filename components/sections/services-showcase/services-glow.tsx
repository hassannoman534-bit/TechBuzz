"use client";

import { useEffect, useRef } from "react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

/*
 * Technique borrowed from components/ui/liquid-glass-navbar.tsx: a tiny raw
 * WebGL shader drawn on a fullscreen triangle (no R3F — this is a flat 2D
 * wash behind the grid, not a 3D object, so a second renderer would cost
 * more than it buys), paused off-screen via IntersectionObserver, dpr
 * capped at 1.5, torn down on unmount. See the webgl-component-references
 * skill for the fuller rationale.
 */
const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uFocusA;
uniform vec3 uFocusB;
uniform float uFocusT;

float blob(vec2 uv, vec2 c, float r) {
  return smoothstep(r, 0.0, length(uv - c));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.x *= uRes.x / max(uRes.y, 1.0);

  float t = uTime * 0.05;
  vec2 c1 = vec2(0.3 + 0.12 * sin(t * 1.3), 0.4 + 0.1 * cos(t * 0.9));
  vec2 c2 = vec2(0.72 + 0.1 * cos(t * 1.1), 0.58 + 0.12 * sin(t * 1.4));
  vec2 c3 = vec2(0.5 + 0.14 * sin(t * 0.7 + 2.0), 0.28 + 0.1 * cos(t * 1.6));

  vec3 brandA = vec3(0.482, 0.380, 1.0);
  vec3 brandC = vec3(0.133, 0.847, 1.0);
  vec3 brandB = vec3(0.357, 0.486, 1.0);

  vec3 col = vec3(0.012, 0.027, 0.071);
  col += blob(uv, c1, 0.5) * brandA * 0.09;
  col += blob(uv, c2, 0.46) * brandC * 0.07;
  col += blob(uv, c3, 0.42) * brandB * 0.06;

  float focusMix = smoothstep(0.0, 1.0, uv.x);
  vec3 focusCol = mix(uFocusA, uFocusB, focusMix);
  col += focusCol * (0.16 * uFocusT);

  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToVec3(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerp3 = (v: [number, number, number], target: [number, number, number], t: number): [number, number, number] => [
  lerp(v[0], target[0], t),
  lerp(v[1], target[1], t),
  lerp(v[2], target[2], t),
];

/**
 * Ambient shader backdrop for the /services grid: a slow brand-color flow
 * field that warms toward whichever service card's accent pair is hovered.
 * Reads data-accent-a/b off [data-svc] elements via one delegated listener
 * on the section (see service-card.tsx) rather than React state, so the
 * render loop never triggers a re-render — everything here lives in refs
 * and runs off requestAnimationFrame, per the project's WebGL rules.
 *
 * Renders a static CSS wash instead of mounting WebGL at all under reduced
 * motion, and renders nothing extra (the section's own #030712 background
 * stands alone) if WebGL itself isn't available.
 */
export function ServicesGlow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotionSafe();

  useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      alpha: false,
      antialias: false,
    }) as WebGLRenderingContext | null;
    if (!gl) return;

    const compile = (type: number, src: string): WebGLShader | null => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const u = {
      uRes: gl.getUniformLocation(program, "uRes"),
      uTime: gl.getUniformLocation(program, "uTime"),
      uFocusA: gl.getUniformLocation(program, "uFocusA"),
      uFocusB: gl.getUniformLocation(program, "uFocusB"),
      uFocusT: gl.getUniformLocation(program, "uFocusT"),
    };

    const DEFAULT_A: [number, number, number] = [0.482, 0.38, 1];
    const DEFAULT_B: [number, number, number] = [0.133, 0.847, 1];

    const state = {
      raf: 0,
      visible: false,
      start: performance.now(),
      focusT: 0,
      targetT: 0,
      focusA: DEFAULT_A,
      focusB: DEFAULT_B,
      targetA: DEFAULT_A,
      targetB: DEFAULT_B,
    };

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
        gl.viewport(0, 0, pw, ph);
      }
    };

    const tick = (now: number): void => {
      if (!state.visible) return;
      resize();
      state.focusT = lerp(state.focusT, state.targetT, 0.08);
      state.focusA = lerp3(state.focusA, state.targetA, 0.12);
      state.focusB = lerp3(state.focusB, state.targetB, 0.12);

      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, (now - state.start) / 1000);
      gl.uniform3f(u.uFocusA, state.focusA[0], state.focusA[1], state.focusA[2]);
      gl.uniform3f(u.uFocusB, state.focusB[0], state.focusB[1], state.focusB[2]);
      gl.uniform1f(u.uFocusT, state.focusT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      state.raf = requestAnimationFrame(tick);
    };

    const onEnter = (e: Event): void => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-svc]");
      if (!el) return;
      const a = el.dataset.accentA;
      const b = el.dataset.accentB;
      if (!a || !b) return;
      state.targetA = hexToVec3(a);
      state.targetB = hexToVec3(b);
      state.targetT = 1;
    };
    const onLeave = (): void => {
      state.targetT = 0;
    };

    const section = canvas.closest("section");
    section?.addEventListener("pointerover", onEnter);
    section?.addEventListener("pointerout", onLeave);

    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      if (state.visible) state.raf = requestAnimationFrame(tick);
      else cancelAnimationFrame(state.raf);
    });
    io.observe(canvas);

    window.addEventListener("resize", resize);
    resize();

    return () => {
      cancelAnimationFrame(state.raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      section?.removeEventListener("pointerover", onEnter);
      section?.removeEventListener("pointerout", onLeave);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [reduce]);

  if (reduce) {
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          background:
            "radial-gradient(60% 50% at 28% 35%, rgba(123,97,255,0.10), transparent 70%)," +
            "radial-gradient(55% 45% at 75% 62%, rgba(34,216,255,0.08), transparent 72%)," +
            "#030712",
        }}
      />
    );
  }

  return <canvas aria-hidden ref={canvasRef} className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />;
}
