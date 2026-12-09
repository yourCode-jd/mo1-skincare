import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  Object3D,
  Mesh,
  LatheGeometry,
  PlaneGeometry,
  CircleGeometry,
  TextureLoader,
  MathUtils,
  Color,
  Vector2,
  Vector3,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MeshBasicMaterial,
  CanvasTexture,
  DirectionalLight,
  PMREMGenerator,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  DoubleSide,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Vita Fresca dropper bottle, modelled from lathe profiles so it stays sharp
 * at any size and can truly turn. Proportions are measured from the Figma
 * product image (/assets/products/vita-fresca.png).
 *
 * Units: body radius 0.6, total height 4.66. The bottle's own origin is its
 * base; `root` re-centres it.
 *
 * The scene owns no animation. It reads three plain state objects every frame:
 *   intro   — load entrance        (hero.js)
 *   scroll  — scrubbed story state (hero.js, ScrollTrigger)
 *   pointer — hover parallax       (hero.js)
 */

const H = 4.66; // full bottle height
const LOGO_PATHS = [
  "M30.252 0.0773759C33.6178 0.0773759 36.4855 1.26223 38.8542 3.63099C41.223 5.99975 42.4075 8.86736 42.4075 12.2329V38.0196H36.194V12.2329C36.194 10.602 35.6177 9.20404 34.4657 8.0391C33.3134 6.87384 31.9085 6.29153 30.252 6.29153C28.6211 6.29153 27.2232 6.87384 26.0582 8.0391C24.893 9.20404 24.3107 10.602 24.3107 12.2329V38.0196H18.0968V12.2329C18.0968 10.602 17.5145 9.20404 16.3493 8.0391C15.1843 6.87384 13.7864 6.29153 12.1555 6.29153C10.5243 6.29153 9.12603 6.87384 7.96109 8.0391C6.79584 9.20404 6.21353 10.602 6.21353 12.2329V38.0196H0V12.2329C0 8.86767 1.19023 5.99975 3.57258 3.63099C5.95462 1.26223 8.81559 0.0773759 12.1555 0.0773759C13.9416 0.0773759 15.6177 0.440609 17.1845 1.16486C18.7506 1.89006 20.0903 2.87354 21.2041 4.11625C22.3428 2.87354 23.6892 1.89006 25.2426 1.16486C26.7958 0.440609 28.4662 0.0773759 30.252 0.0773759Z",
  "M66.0581 0C69.5533 0 72.738 0.861137 75.6116 2.58246C78.4855 4.30474 80.7828 6.60205 82.5051 9.47567C84.2264 12.3496 85.0876 15.534 85.0876 19.0291C85.0876 22.5242 84.2264 25.7089 82.5051 28.5825C80.7828 31.4565 78.4855 33.7478 75.6116 35.4565C72.738 37.1651 69.5659 38.0193 66.097 38.0193C62.6019 38.0193 59.4109 37.1651 56.524 35.4565C53.6368 33.7478 51.3395 31.4501 49.6308 28.5629C47.9221 25.6767 47.0679 22.4853 47.0679 18.9905C47.0679 15.521 47.9221 12.3496 49.6308 9.47567C51.3395 6.60205 53.6308 4.30474 56.5044 2.58246C59.3786 0.861137 62.563 0 66.0581 0ZM66.097 31.8061C69.6174 31.8061 72.6273 30.5574 75.1263 28.0584C77.6247 25.5606 78.874 22.5508 78.874 19.0291C78.874 15.5087 77.6177 12.4925 75.1067 9.98052C72.5954 7.46951 69.5786 6.21353 66.0581 6.21353C62.5371 6.21353 59.5272 7.46319 57.0288 9.96124C54.5302 12.4599 53.2814 15.4695 53.2814 18.9905C53.2814 22.5378 54.5302 25.5603 57.0288 28.0581C59.5272 30.5574 62.5497 31.8061 66.097 31.8061Z",
  "M89.7476 6.21353V0H100V38.0193H93.7861V6.21321L89.7476 6.21353Z",
];

/* ---------- Profile helpers ---------- */

// Quarter-arc points from angle a0 to a1 around (cx, cy).
function arc(cx, cy, r, a0, a1, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push(new Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return out;
}

// Resample a polyline evenly by arc length, so lathe UVs (index based) are
// undistorted and the label texture keeps its proportions.
function resample(pts, step) {
  const out = [pts[0].clone()];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = a.distanceTo(b);
    let d = step - carry;
    while (d <= seg) {
      out.push(a.clone().lerp(b, d / seg));
      d += step;
    }
    carry = seg - (d - step);
  }
  out.push(pts[pts.length - 1].clone());
  return out;
}

const pathLength = (pts) => pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0);

/* ---------- Label texture: frosted glass + MO1 mark (oil is a shader level) ---------- */

function makeBodyTexture(profile, maxAniso) {
  const W = 2048;
  const Hc = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = Hc;
  const g = c.getContext("2d");

  // arc-length position (0 = base, 1 = neck) → canvas y (flipY: top = neck)
  const total = pathLength(profile);
  const yOfHeight = (h) => {
    let acc = 0;
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1];
      const b = profile[i];
      if (b.y >= h && a.x > 0.3) return Hc * (1 - (acc + (h - a.y)) / total);
      acc += a.distanceTo(b);
    }
    return 0;
  };

  g.fillStyle = "#f4f3ef";
  g.fillRect(0, 0, W, Hc);

  // MO1 mark, centred on the front (u = 0.5), ~0.5 units wide
  const circumference = 2 * Math.PI * 0.6;
  const markW = (0.5 / circumference) * W;
  const s = markW / 100;
  const cy = yOfHeight(2.62);
  g.save();
  // lathe v is stretched to the full profile length; compensate vertically
  const sy = (Hc / total) / (W / circumference);
  g.translate(W / 2 - markW / 2, cy - (38 * s * sy) / 2);
  g.scale(s, s * sy);
  g.fillStyle = "#a19f8c";
  LOGO_PATHS.forEach((d) => g.fill(new Path2D(d)));
  g.restore();

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(40, 34, 28, 0.55)");
  r.addColorStop(0.45, "rgba(40, 34, 28, 0.22)");
  r.addColorStop(1, "rgba(40, 34, 28, 0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

/* ---------- Scene ---------- */

export function createBottleScene(canvas, { intro, scroll, pointer, onLanding, onFrame, allowSoftware = false }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      // No GPU (software rasteriser) → refuse, and the page shows the product
      // image instead of burning the CPU every frame.
      failIfMajorPerformanceCaveat: !allowSoftware,
    });
  } catch {
    return null;
  }

  // Some browsers don't flag software rasterisers as a "major caveat":
  // check the renderer name too (SwiftShader, llvmpipe, Microsoft Basic Render).
  if (!allowSoftware) {
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) {
      renderer.dispose();
      renderer.forceContextLoss();
      return null;
    }
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 1.1, 16);
  camera.lookAt(0, 0, 0);

  const key = new DirectionalLight(0xfff4e6, 1.4);
  key.position.set(-4, 6, 6);
  const rim = new DirectionalLight(0xe8f0ff, 0.9);
  rim.position.set(5, 3, -4);
  scene.add(key, rim);
  const KEY_COOL = new Color(0xfff4e6);
  const KEY_WARM = new Color(0xffd2a0);

  /* --- bottle body --- */
  const bodyPts = resample(
    [
      new Vector2(0, 0),
      new Vector2(0.52, 0),
      ...arc(0.52, 0.08, 0.08, -Math.PI / 2, 0),
      new Vector2(0.6, 3.1),
      ...arc(0.42, 3.1, 0.18, 0, Math.PI / 2.6, 10),
      new Vector2(0.4, 3.36),
      new Vector2(0.4, 3.42),
      new Vector2(0, 3.42),
    ],
    0.03
  );
  const bodyGeo = new LatheGeometry(bodyPts, 96, Math.PI); // phiStart π → u 0.5 faces the camera
  const bodyMat = new MeshPhysicalMaterial({
    map: makeBodyTexture(bodyPts, renderer.capabilities.getMaxAnisotropy()),
    roughness: 0.42,
    clearcoat: 0.7,
    clearcoatRoughness: 0.28,
    sheen: 0.4,
    sheenColor: 0xffffff,
    sheenRoughness: 0.6,
  });
  // Oil seen through the frosted glass: a level in lathe-v space, so it can
  // rise without touching the texture. `scroll.oil` is in ml (0–50).
  const bodyLen = pathLength(bodyPts);
  const vOfHeight = (h) => {
    let acc = 0;
    for (let i = 1; i < bodyPts.length; i++) {
      const a = bodyPts[i - 1];
      const b = bodyPts[i];
      if (b.y >= h && a.x > 0.3) return (acc + (h - a.y)) / bodyLen;
      acc += a.distanceTo(b);
    }
    return 1;
  };
  const ML_H0 = 0.06; // 0 ml
  const ML_H50 = 2.96; // 50 ml — just below the shoulder
  const mlToHeight = (ml) => ML_H0 + (ml / 50) * (ML_H50 - ML_H0);
  const uLevel = { value: vOfHeight(mlToHeight(scroll.oil ?? 20)) };
  bodyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uLevel = uLevel;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uLevel;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float oilMask = 1.0 - smoothstep(uLevel - 0.006, uLevel + 0.006, vMapUv.y);
        float nearTop = smoothstep(uLevel - 0.3, uLevel, vMapUv.y);
        // golden oil behind frosted glass: richer at depth, lighter at the surface
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.9, 0.76, 0.54), oilMask * (1.0 - nearTop * 0.35));
        // meniscus: a fine darker line with a bright lip just above it
        float d = vMapUv.y - uLevel;
        diffuseColor.rgb *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.006, abs(d + 0.004)));
        diffuseColor.rgb += 0.06 * (1.0 - smoothstep(0.0, 0.01, abs(d - 0.008)));`
      );
  };
  const body = new Mesh(bodyGeo, bodyMat);

  // the neck opening, seen once the dropper is out
  const mouth = new Mesh(new CircleGeometry(0.33, 40), new MeshStandardMaterial({ color: 0x2b2a27, roughness: 0.5 }));
  mouth.rotation.x = -Math.PI / 2;
  mouth.position.y = 3.425;
  body.add(mouth);

  /* --- cap: collar + rubber bulb + glass pipette (one rigid group) --- */
  const black = new MeshStandardMaterial({ color: 0x15191b, roughness: 0.32, metalness: 0.25 });
  const rubber = new MeshStandardMaterial({ color: 0x111416, roughness: 0.62, metalness: 0 });

  const collar = new Mesh(
    new LatheGeometry(
      [
        new Vector2(0, 3.36),
        new Vector2(0.395, 3.36),
        ...arc(0.395, 3.385, 0.025, -Math.PI / 2, 0, 4),
        new Vector2(0.42, 3.95),
        ...arc(0.395, 3.955, 0.025, 0, Math.PI / 2, 4),
        new Vector2(0, 3.98),
      ],
      64
    ),
    black
  );

  const bulb = new Mesh(
    new LatheGeometry(
      [
        new Vector2(0, 3.98),
        new Vector2(0.215, 3.98),
        new Vector2(0.215, 4.05),
        new Vector2(0.172, 4.1),
        new Vector2(0.172, 4.48),
        ...arc(0, 4.48, 0.172, 0, Math.PI / 2, 10),
      ],
      48
    ),
    rubber
  );

  const glass = new MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1,
    side: DoubleSide,
    depthWrite: false,
  });
  const pipette = new Mesh(
    new LatheGeometry(
      [new Vector2(0.018, 0.22), new Vector2(0.05, 0.42), new Vector2(0.058, 0.6), new Vector2(0.058, 3.36)],
      24
    ),
    glass
  );
  const oilMat = new MeshPhysicalMaterial({ color: 0xe0b462, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.92 });
  const oilInPipette = new Mesh(
    new LatheGeometry([new Vector2(0.012, 0.24), new Vector2(0.04, 0.42), new Vector2(0.044, 0.6), new Vector2(0.044, 1.45), new Vector2(0, 1.45)], 20),
    oilMat
  );

  const tip = new Object3D();
  tip.position.set(0, 0.17, 0);

  const cap = new Group();
  cap.add(collar, bulb, pipette, oilInPipette, tip);

  /* --- contact shadow --- */
  const shadow = new Mesh(
    new PlaneGeometry(3.2, 3.2),
    new MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;

  /* --- assembly: root (place/scale/tilt) › spin (turn) › body; cap in root space --- */
  const spin = new Group();
  spin.add(body);
  const bottle = new Group(); // base origin
  bottle.position.y = -H / 2;
  bottle.add(spin, cap, shadow);
  const root = new Group();
  root.add(bottle);
  scene.add(root);

  /* --- botanicals (existing hero assets) orbiting the open bottle --- */
  const loader = new TextureLoader();
  const BOTANICALS = [
    // src, width (bottle units), orbit radius, height, phase, speed
    { src: "/assets/hero/aloe.webp", w: 1.8, r: 1.85, h: 0.9, p: 0.2, k: 1 },
    { src: "/assets/hero/mint.webp", w: 1.6, r: 1.7, h: 2.6, p: 2.3, k: 1.15 },
    { src: "/assets/hero/olives.webp", w: 1.15, r: 1.6, h: 1.7, p: 4.2, k: 0.9 },
    { src: "/assets/hero/mint-soft.webp", w: 0.95, r: 2.4, h: 3.4, p: 1.1, k: 0.7 },
    { src: "/assets/hero/olives-soft.webp", w: 0.85, r: 2.3, h: 0.3, p: 3.4, k: 0.8 },
  ];
  const neck = new Vector3(0, 3.5, 0);
  const botanicals = BOTANICALS.map((b) => {
    const tex = loader.load(b.src, (t) => {
      const img = t.image;
      mesh.scale.set(1, img.height / img.width, 1);
    });
    tex.colorSpace = SRGBColorSpace;
    const mesh = new Mesh(
      new PlaneGeometry(b.w, b.w),
      new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })
    );
    mesh.visible = false;
    mesh.userData = b;
    return mesh;
  });
  bottle.add(...botanicals);

  /* --- the drop --- */
  const drop = new Mesh(
    new LatheGeometry(
      [new Vector2(0, -0.13), ...arc(0, -0.02, 0.11, -Math.PI / 2, 0, 8), ...arc(0, -0.02, 0.11, 0, Math.PI / 3, 5), new Vector2(0, 0.2)],
      32
    ),
    oilMat
  );
  drop.visible = false;
  scene.add(drop);

  /* ---------- layout ---------- */
  let vw = 1;
  let vh = 1;
  let visH = 1;
  let visW = 1;
  let fit = 1;

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    const mobile = vw <= 900;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.length();
    visW = visH * camera.aspect;
    // bottle height ≈ 64% of the viewport (42% on phones), capped by width
    fit = Math.min((visH * (mobile ? 0.42 : 0.64)) / H, (visW * (mobile ? 0.25 : 0.2)) / 1.2);
  }
  resize();

  /* ---------- per-frame ---------- */
  const tmp = new Vector3();
  const land = new Vector3();
  const landNdc = new Vector3();
  let landed = null;

  function render(time) {
    const t = time; // seconds
    const s = scroll;
    const idle = s.idle * intro.idle;

    root.position.set(s.fx * visW, s.fy * visH + intro.y + Math.sin(t * 0.9) * 0.06 * idle, 0);
    root.scale.setScalar(fit * s.scale * intro.scale);
    root.rotation.set(pointer.y * 0.06, 0, s.tilt + pointer.x * 0.05);

    spin.rotation.y = s.rot + intro.rot + Math.sin(t * 0.4) * 0.32 * idle + pointer.x * 0.3;

    // dropper: up out of the neck, aside, then lowered beside the bottle
    cap.position.set(s.capOut * 1.45, s.cap * 3.5 - s.capDown * 2.2, 0);
    cap.rotation.z = -s.capOut * 0.1;
    pipette.visible = oilInPipette.visible = s.cap > 0.01;

    shadow.material.opacity = s.shadow * intro.shadow;
    shadow.scale.setScalar(1 - s.cap * 0.05);

    // drop: forms on the tip, falls to the floor line beside the bottle
    if (s.drop > 0.001 && s.fall < 1) {
      root.updateMatrixWorld();
      tip.getWorldPosition(tmp);
      land.set(tmp.x, root.position.y - (H / 2) * root.scale.x, 0);
      drop.visible = true;
      const fallEase = s.fall * s.fall; // gravity
      drop.position.set(tmp.x, tmp.y - 0.12 * root.scale.x - (tmp.y - land.y) * fallEase, tmp.z);
      drop.scale.set(s.drop, s.drop * (1 + s.fall * 0.7), s.drop).multiplyScalar(root.scale.x * 1.1);
    } else {
      drop.visible = false;
    }

    // tell the page where the drop lands (screen px), only when it moves
    if (s.drop > 0.001) {
      landNdc.copy(land).project(camera);
      const lx = Math.round((landNdc.x * 0.5 + 0.5) * vw);
      const ly = Math.round((-landNdc.y * 0.5 + 0.5) * vh);
      if (!landed || landed[0] !== lx || landed[1] !== ly) {
        landed = [lx, ly];
        onLanding?.(lx, ly);
      }
    }

    // light: `warm` (0–1) turns the studio into golden-hour backlight
    const warm = s.warm || 0;
    key.color.copy(KEY_COOL).lerp(KEY_WARM, warm);
    key.intensity = 1.4 + warm * 0.4;
    rim.intensity = 0.9 + warm * 1.6;
    renderer.toneMappingExposure = 1.05 + warm * 0.06;

    // oil level (ml → lathe v)
    uLevel.value = vOfHeight(mlToHeight(s.oil ?? 20));

    // botanicals: fly in, orbit (scroll), then spiral into the neck
    if (s.bot > 0.001) {
      botanicals.forEach((m, i) => {
        const b = m.userData;
        const a = MathUtils.clamp(s.absorb * 1.8 - i * 0.18, 0, 1); // staggered absorb
        const ae = a * a * (3 - 2 * a);
        const show = MathUtils.clamp(s.bot * 1.5 - i * 0.12, 0, 1);
        const theta = b.p + s.orbit * Math.PI * 2 * b.k + ae * 2.4;
        const r = b.r * (1 + (1 - show) * 2.2) * (1 - ae);
        m.position.set(
          Math.cos(theta) * r,
          MathUtils.lerp(b.h + Math.sin(t * 0.7 + b.p) * 0.08, neck.y, ae),
          Math.sin(theta) * r
        );
        m.rotation.z = Math.sin(b.p * 3) * 0.35 + Math.sin(t * 0.5 + b.p) * 0.08 + ae * 2;
        const sc = show * (1 - ae);
        m.scale.x = sc;
        m.scale.y = sc * (m.material.map.image ? m.material.map.image.height / m.material.map.image.width : 1);
        m.visible = sc > 0.002;
      });
    } else {
      botanicals.forEach((m) => (m.visible = false));
    }

    renderer.render(scene, camera);

    // where the bottle is on screen (px), for DOM pieces that attach to it
    if (onFrame) {
      bottle.updateMatrixWorld();
      const P = (x, y) => {
        tmp.set(x, y, 0);
        bottle.localToWorld(tmp).project(camera);
        return [(tmp.x * 0.5 + 0.5) * vw, (-tmp.y * 0.5 + 0.5) * vh];
      };
      const [ax, y0] = P(0, ML_H0);
      const [, y50] = P(0, ML_H50);
      const [rx] = P(0.6, ML_H0);
      // part anchors (bottle space; the cap moves, so read its live offset)
      const cx = cap.position.x;
      const cy = cap.position.y;
      const parts = {
        bulb: P(cx - 0.17, 4.32 + cy),
        pipette: P(cx + 0.06, (3.42 + 3.36 + cy) / 2),
        glass: P(-0.6, 1.55),
        ml: P(0.6, ML_H50),
      };
      onFrame({ x: ax, y0, y50, half: Math.abs(rx - ax), parts });
    }
  }

  return {
    render,
    /** compile every material (botanicals included) without blocking a frame */
    async warmup() {
      botanicals.forEach((m) => (m.visible = true));
      drop.visible = true;
      try {
        await renderer.compileAsync(scene, camera);
      } catch {
        /* older drivers: compile happens on first render instead */
      }
      botanicals.forEach((m) => (m.visible = false));
      drop.visible = false;
    },
    resize,
    dispose() {
      renderer.dispose();
    },
  };
}
