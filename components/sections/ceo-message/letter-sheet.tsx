"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import * as THREE from "three";
import { LETTER_MOTION, SHEET } from "./belief-letter.config";
import { READER } from "./letter-reader.config";

/** The sheet's resting frame on screen, in CSS px relative to the canvas. */
export type RestFrame = { h: number; cx: number; cy: number };

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Hermite ramp between two edges. Zero below `a`, one above `b`, eased between. */
function smoothstep(a: number, b: number, v: number): number {
  if (b <= a) return v < a ? 0 : 1;
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * The sheet: one mesh, one texture, one draw call.
 *
 * Why WebGL and not CSS. A sheet of paper has to bend, and CSS can only apply a
 * flat projective transform to a flat box; there is no per vertex deformation,
 * so a CSS sheet can be tilted but never curled. On top of that, this page has
 * already been through the Chrome bug where text under a CSS perspective
 * renders half sheared, which is why the message block above is built from
 * affine transforms. Baking the letter into a texture sidesteps that entirely:
 * the type is rasterised once, upright, and from then on it is an image, and
 * images warp correctly.
 *
 * Lighting is modulation, not illumination. The stock is painted already lit,
 * and the shader only adds the part that has to respond to the bend: a wide
 * specular sheen and a gentle diffuse term. Paper lit from zero by a lambert
 * term goes grey, and grey paper looks like cardboard.
 */

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uCurl;
  uniform float uIdle;
  uniform float uIdleSpeed;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vCurve;

  void main() {
    vUv = uv;

    float W = ${SHEET.worldW.toFixed(4)};
    float H = ${SHEET.worldH.toFixed(4)};

    // Normalised sheet coordinates, 0 to 1, left to right and bottom to top.
    float u = position.x / W + 0.5;
    float v = position.y / H + 0.5;

    // Cylindrical curl about the vertical axis. Zero on the centre line, most
    // at the two vertical edges, which is how a held sheet actually falls.
    float cu = (u - 0.5);
    float curlZ = uCurl * cu * cu * 4.0;

    // Slow breathing across the stock, weighted to the top where paper is free.
    float phase = u * 3.1 + v * 1.7 + uTime * uIdleSpeed;
    float weight = 0.25 + 0.75 * v;
    float waveZ = uIdle * sin(phase) * weight;

    float z = curlZ + waveZ;

    // Analytic normal. Taking it from the derivatives of the displacement is
    // exact and costs two cosines, where recomputing it from neighbouring
    // vertices would need the geometry re-sent every frame.
    float dzdu = uCurl * 8.0 * cu + uIdle * cos(phase) * 3.1 * weight;
    float dzdv = uIdle * (cos(phase) * 1.7 * weight + sin(phase) * 0.75);
    vec3 n = normalize(vec3(-dzdu / W, -dzdv / H, 1.0));

    vNormal = normalize(normalMatrix * n);
    vCurve = abs(dzdu);

    vec3 displaced = vec3(position.x, position.y, position.z + z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLightDir;
  uniform float uSheenSpread;
  uniform float uSheenStrength;
  uniform float uGrain;
  uniform vec3 uStock;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vCurve;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uLightDir);
    // Orthographic enough at this focal length to treat the eye as straight on.
    vec3 V = vec3(0.0, 0.0, 1.0);

    vec3 base;
    if (gl_FrontFacing) {
      base = texture2D(uMap, vUv).rgb;
    } else {
      // The back of the sheet. Stock, with the ink showing faintly through it,
      // mirrored, because that is what you see when you turn a page over.
      vec3 through = texture2D(uMap, vec2(1.0 - vUv.x, vUv.y)).rgb;
      base = mix(uStock, through, 0.08) * 0.97;
      N = -N;
    }

    // Diffuse as modulation only: the stock is painted lit, this just answers
    // the bend. Floor at 0.82 so a curled edge darkens without going muddy.
    float lambert = max(dot(N, L), 0.0);
    float shade = 0.82 + 0.18 * lambert;

    // One broad sheen. Paper is not glossy, so the lobe is wide and weak.
    vec3 Hv = normalize(L + V);
    float spec = pow(max(dot(N, Hv), 0.0), uSheenSpread) * uSheenStrength;

    // Where the sheet bends hardest it loses a little light to itself.
    float selfShade = 1.0 - clamp(vCurve * 0.1, 0.0, 0.08);

    vec3 col = base * shade * selfShade + spec;

    // Fibre. Fine, warm, and low enough that it reads as stock, not as noise.
    float g = hash(vUv * 2048.0) - 0.5;
    col += vec3(g * uGrain, g * uGrain * 0.92, g * uGrain * 0.78);

    gl_FragColor = vec4(col, 1.0);
  }
`;

type SheetProps = {
  /** The letter, painted once by the section. Also shown as the stand-in, so the two can never differ. */
  paper: HTMLCanvasElement;
  /** Section scroll progress, read in the frame loop so it never re renders. */
  progress: MotionValue<number>;
  pointer: React.RefObject<{ x: number; y: number; active: boolean; hover: boolean }>;
  /**
   * Where the sheet sits when it is not being read. Measured from a placeholder
   * in the stage's own layout and refreshed on resize, never in the frame loop:
   * reading a rect per frame would force a layout at the exact moment the loop
   * is about to write transforms.
   */
  rest: React.RefObject<RestFrame | null>;
  /** 0 at rest, 1 fully in the reader. Driven by a spring outside React. */
  focus: MotionValue<number>;
  /** 0 on the first line, 1 on the last. The runway's scroll progress. */
  read: MotionValue<number>;
  /**
   * Fired once the sheet has actually been drawn, not merely mounted. The
   * section holds the static letter in the slot until this arrives.
   */
  onFirstFrame?: () => void;
};

/**
 * Written out rather than inferred. The config is `as const`, so inferring this
 * from the initial values types every uniform as the literal it started at and
 * the frame loop cannot assign to any of them.
 */
type Uniforms = {
  uMap: { value: THREE.Texture };
  uTime: { value: number };
  uCurl: { value: number };
  uIdle: { value: number };
  uIdleSpeed: { value: number };
  uLightDir: { value: THREE.Vector3 };
  uSheenSpread: { value: number };
  uSheenStrength: { value: number };
  uGrain: { value: number };
  uStock: { value: THREE.Color };
};

function Sheet({
  paper,
  progress,
  pointer,
  rest,
  focus,
  read,
  onFirstFrame,
}: SheetProps): React.ReactElement {
  const mesh = useRef<THREE.Mesh>(null);
  const { gl, viewport, size, invalidate, scene, camera } = useThree();

  /*
    The texture wraps the canvas the section painted, it does not paint one.

    The letter used to be painted here, synchronously, at the moment the sheet
    armed, which was while the visitor was scrolling toward it: a 1600 by 2262
    paint on the main thread right before the section arrived. And until the
    sheet drew, an HTML stand-in held the slot whose type was sized in rem
    while the sheet scales with the viewport, so the letter visibly changed
    size when they swapped.

    Now the section paints once, in idle time, and that one canvas is both the
    stand-in on screen and the source of this texture. The swap is between two
    views of the same pixels. `paper` is a stable element, so this memo runs
    once, and nothing can dispose the texture under a live material (the black
    sheet an effect based version once produced).
  */
  const texture = useMemo(() => {
    const tex = new THREE.CanvasTexture(paper);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    return tex;
  }, [paper, gl]);

  useEffect(() => () => texture.dispose(), [texture]);

  const uniforms = useMemo<Uniforms>(
    () => ({
      uMap: { value: texture },
      uTime: { value: 0 },
      uCurl: { value: 0 },
      uIdle: { value: LETTER_MOTION.idleAmp },
      uIdleSpeed: { value: LETTER_MOTION.idleSpeedS },
      uLightDir: { value: new THREE.Vector3(...LETTER_MOTION.lightDir).normalize() },
      uSheenSpread: { value: LETTER_MOTION.sheenSpread },
      uSheenStrength: { value: LETTER_MOTION.sheenStrength },
      uGrain: { value: LETTER_MOTION.grain },
      // The stock's own colour, which the shader tints the lit side with. Cool,
      // to match PAPER: a warm value here put the old cream back on a sheet
      // whose texture is now blue grey.
      uStock: { value: new THREE.Color("#e3e9f7") },
    }),
    [texture],
  );

  // One draw as soon as there is something to draw. Off screen the loop is on
  // demand, so without this the first frame waits for the section to arrive.
  useEffect(() => invalidate(), [invalidate, texture]);

  /*
    Pre-warm, before the sheet is ever on screen.

    The canvas is armed 40% of a viewport before the section arrives. Without
    this, the texture upload with its mipmap chain and the shader compile both
    landed on the first frame the visitor could actually see, which is the
    hitch on the first hover. initTexture uploads now, compile links the
    program now, and both happen while the section is still below the fold.
  */
  useLayoutEffect(() => {
    gl.initTexture(texture);
    gl.compile(scene, camera);
    invalidate();
  }, [camera, gl, invalidate, scene, texture]);

  /** Reading travel and the return, followed with inertia rather than pinned to the wheel. */
  const readSmooth = useRef(0);

  // Spring state lives in refs. A sheet that re rendered React on every frame
  // of its own settle would cost more than the shader it is driving.
  const rot = useRef<{ x: number; y: number }>({ x: LETTER_MOTION.restX, y: LETTER_MOTION.restY });
  const vel = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lift = useRef(0);

  /*
    One tick behind the first draw.

    useFrame runs before the renderer draws, so reporting on the very first
    tick would tell the section the sheet is up while the frame holding it is
    still being composited, and the static letter would start leaving a frame
    early. Counting to two costs nothing and means the handover happens over
    something that is definitely on screen.
  */
  const ticks = useRef(0);

  useFrame((state, rawDelta) => {
    const m = mesh.current;
    if (!m) return;

    if (ticks.current < 2) {
      ticks.current += 1;
      if (ticks.current === 2) onFirstFrame?.();
      else invalidate();
    }

    // A tab that was backgrounded hands back one enormous delta. Left
    // unclamped it throws the spring across its own travel in a single step.
    const dt = Math.min(rawDelta, 1 / 30);
    const p = pointer.current;

    const targetX = p?.active
      ? LETTER_MOTION.restX + p.y * LETTER_MOTION.dragRangeX
      : LETTER_MOTION.restX;
    const targetY = p?.active
      ? LETTER_MOTION.restY + p.x * LETTER_MOTION.dragRangeY
      : LETTER_MOTION.restY;

    const k = LETTER_MOTION.stiffness;
    const c = 2 * Math.sqrt(k) * LETTER_MOTION.damping;

    (["x", "y"] as const).forEach((axis) => {
      const target = axis === "x" ? targetX : targetY;
      const accel = k * (target - rot.current[axis]) - c * vel.current[axis];
      vel.current[axis] += accel * dt;
      rot.current[axis] += vel.current[axis] * dt;
    });

    rot.current.x = THREE.MathUtils.clamp(rot.current.x, -LETTER_MOTION.maxX, LETTER_MOTION.maxX);
    rot.current.y = THREE.MathUtils.clamp(rot.current.y, -LETTER_MOTION.maxY, LETTER_MOTION.maxY);

    // Scroll gives the sheet a small rise and turn as the section crosses, so
    // it is already in motion before anyone touches it.
    const sp = progress.get();
    const centred = (sp - 0.5) * 2;

    /*
      Framing.

      The canvas covers the whole pinned stage rather than the small portrait
      box the sheet used to live in, so where the sheet appears and how big it
      is are decided here instead of by CSS. That is deliberate: animating the
      box itself would resize the drawing buffer on every frame of the zoom,
      and scaling the canvas element with a CSS transform would stretch already
      rasterised pixels and soften the type. Moving the mesh inside a canvas
      that never changes size costs nothing and stays crisp at any scale.

      `wpp` is world units per CSS pixel on the plane the sheet sits on, which
      is what lets a world-space mesh be lined up with a DOM rect exactly.
    */
    const wpp = viewport.height / size.height;

    const box = rest.current;
    const restH = box ? box.h : size.height * 0.56;
    const restScale = (restH * wpp) / SHEET.worldH;
    const restX = box ? (box.cx - size.width * 0.5) * wpp : 0;
    const restY = box ? (size.height * 0.5 - box.cy) * wpp : 0;

    // The reading frame: as tall as fillH asks for, capped by the width the
    // stage can show, so the sheet's edges can never be clipped by it.
    const widthCap = READER.maxW * size.width * (SHEET.worldH / SHEET.worldW);
    const readH = Math.min(READER.fillH * size.height, widthCap);
    const readScale = (readH * wpp) / SHEET.worldH;
    // Half the sheet's overhang, plus a margin past the first and last line.
    const pan = Math.max(0, (readH - size.height) * 0.5 + READER.padH * size.height) * wpp;

    /*
      The read follows the scroll with inertia: a critically damped follow of
      the runway position. Lenis already smooths the page, but the sheet is
      several times larger than the page here, so the same scroll moves its
      lines much further, and following it directly read as steps. Frame rate
      independent: the gain is computed from dt.
    */
    const rTarget = clamp01(read.get());
    readSmooth.current += (rTarget - readSmooth.current) * (1 - Math.exp(-dt * READER.readFollow));
    const r = readSmooth.current;
    /*
      Reading progress, normalised over the part of the runway that is actually
      spent reading. The last stretch is the return, so mapping the travel over
      the whole runway left the foot of the sheet permanently out of reach: the
      signature was still 65px below the stage when the sheet started coming
      home. Normalising here means the last line lands exactly as the return
      begins.
    */
    const rr = READER.returnFrom > 0 ? clamp01(r / READER.returnFrom) : r;
    /*
      Focus tapers to zero over the last stretch of the runway. The sheet is
      therefore already back in its resting frame by the time the section
      unpins, so the hand off to the next section has nothing left to animate
      and never jumps. This is also what makes the whole read reversible: f and
      r are both pure functions of scroll position and a spring, so scrolling
      backwards runs the animation backwards with no state to unwind.
    */
    const f = clamp01(focus.get()) * (1 - smoothstep(READER.returnFrom, 1, r));
    const hold = 1 - f;

    m.scale.setScalar(restScale + (readScale - restScale) * f);
    /*
      The arc. On the way in and on the way home the sheet lifts toward the eye
      and leans back a touch, peaking halfway, so it travels on a curve like an
      object picked up rather than a picture being scaled. Zero at rest and zero
      while reading, so neither the resting frame nor the lines being read move.
    */
    const arc = Math.sin(Math.PI * f);
    m.position.x = restX * hold;
    /*
      Reading travel. At r = 0 the sheet is pushed down so its first line is at
      the top of the stage; at r = 1 it has risen by its whole overhang and the
      signature is at the bottom. Scrolling up lowers r, which sends the sheet
      back down, which is the direction paper would move if it were being slid
      under the eye.
    */
    m.position.y =
      (restY - centred * LETTER_MOTION.scrollRiseVh * READER.riseDamp * viewport.height * 0.5) * hold +
      (2 * rr - 1) * pan * f;

    // Square to the eye while reading. A letter being read is not held at an
    // angle, and the resting tilt costs real legibility at the top and bottom
    // of the sheet once it is this large.
    m.rotation.x = (rot.current.x + centred * LETTER_MOTION.scrollTurn * 0.35) * hold + arc * READER.arcTilt;
    m.rotation.y = (rot.current.y + centred * LETTER_MOTION.scrollTurn) * hold;

    const wantLift = p?.hover && f < 0.5 ? LETTER_MOTION.hoverLift : 0;
    lift.current += (wantLift - lift.current) * Math.min(1, dt * 7);
    m.position.z = lift.current * hold + arc * READER.arcLift;

    // Paper bends as it is lifted: curl tracks the turn away from rest.
    const turn = Math.abs(rot.current.y - LETTER_MOTION.restY) + Math.abs(rot.current.x - LETTER_MOTION.restX);
    uniforms.uCurl.value = turn * LETTER_MOTION.curlFromTurn * hold;
    uniforms.uTime.value = state.clock.elapsedTime;
    /*
      The idle wave is displacement in object space, so the mesh scale
      multiplies it: left alone, the sheet would ripple two and a half times
      harder in the reader than at rest and read as a flag rather than paper.
      Damping it keeps the surface alive without moving the lines being read.
    */
    uniforms.uIdle.value = LETTER_MOTION.idleAmp * (1 - READER.idleDamp * f);
    uniforms.uSheenStrength.value =
      LETTER_MOTION.sheenStrength * (1 + (p?.hover ? LETTER_MOTION.hoverSheen : 0) * hold);
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[SHEET.worldW, SHEET.worldH, SHEET.segX, SHEET.segY]} />
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export type LetterSheetProps = {
  /** The letter, painted once by the section. Also shown as the stand-in, so the two can never differ. */
  paper: HTMLCanvasElement;
  progress: MotionValue<number>;
  pointer: React.RefObject<{ x: number; y: number; active: boolean; hover: boolean }>;
  rest: React.RefObject<RestFrame | null>;
  focus: MotionValue<number>;
  read: MotionValue<number>;
  /** True only while the sheet is actually on screen. Drives the render loop. */
  onScreen: boolean;
  onLost?: () => void;
  /** Fired once the sheet has been drawn, so the static letter can stand down. */
  onFirstFrame?: () => void;
};

/**
 * Canvas host. Kept separate so the section can mount and unmount it on
 * visibility without the section itself re rendering.
 */
export function LetterSheet({
  paper,
  progress,
  pointer,
  rest,
  focus,
  read,
  onScreen,
  onLost,
  onFirstFrame,
}: LetterSheetProps): React.ReactElement {
  const hostRef = useRef<HTMLDivElement>(null);

  // A lost context on this page has history: the liquid headlines needed a
  // recovery path because Chrome never fired the restore event. Here the sheet
  // is replaceable by a static letter, so losing it just reports upward.
  useEffect(() => {
    const el = hostRef.current?.querySelector("canvas");
    if (!el || !onLost) return;
    const handle = (e: Event): void => {
      e.preventDefault();
      onLost();
    };
    el.addEventListener("webglcontextlost", handle);
    return () => el.removeEventListener("webglcontextlost", handle);
  }, [onLost]);

  return (
    <div ref={hostRef} className="h-full w-full">
      <Canvas
        /*
          The loop stops dead when the sheet is not on screen.

          R3F defaults to rendering every frame for as long as the canvas
          exists, so without this the sheet carried on shading itself for the
          whole rest of the page once the reader had scrolled past it. Measured
          over one scripted scroll at 4x throttle, that was the difference
          between 12.2s and 1.1s of main thread task time.

          Never, rather than unmounting: the context is kept, so coming back to
          the sheet costs nothing and there is no risk of thrashing a context
          on a page that has already had to be trimmed to two of them.
        */
        /*
          "demand", not "never", and this is the fix for the letter arriving
          seconds late.

          The canvas is mounted well before the section arrives, which is
          deliberate: it means the texture is painted and the context is warm by
          the time anyone reaches it. But at that moment the sheet is not on
          screen, and under "never" R3F does not render a single frame, so the
          canvas sat there blank with nothing to show and the slot under the
          heading was empty until the loop was started by something else.

          On demand it draws when it is asked to and not otherwise, so the first
          frame lands as soon as the stock is painted, off screen, at no
          recurring cost. The saving this gate exists for is untouched: scrolled
          past, the sheet still renders nothing at all.
        */
        frameloop={onScreen ? "always" : "demand"}
        // See READER.dprMax: the canvas covers the stage now, not a 420px box,
        // so the old ceiling of 2 bought grain nobody can see at four times the
        // fragments on a retina screen.
        dpr={[1, READER.dprMax]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        /*
          The camera no longer frames the sheet; the frame loop does, by scaling
          the mesh to whatever rect it has been asked to fill. What this
          distance still decides is how strong the perspective is, so it stays
          at 3.0: the sheet foreshortens exactly as it did before when it is
          turned, and a corner still cannot clip, because the sheet is sized in
          CSS pixels and capped against the stage rather than filling the frame.
        */
        camera={{ fov: 32, position: [0, 0, 3.0], near: 0.1, far: 20 }}
        style={{ touchAction: "pan-y" }}
      >
        <Sheet
          paper={paper}
          progress={progress}
          pointer={pointer}
          rest={rest}
          focus={focus}
          read={read}
          onFirstFrame={onFirstFrame}
        />
      </Canvas>
    </div>
  );
}
