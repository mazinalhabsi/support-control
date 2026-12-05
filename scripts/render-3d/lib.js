// Shared studio for the offline 3D icon renders: renderer, lighting,
// the material palette and small geometry helpers. Runs in a browser page
// (see index.html) driven by render.mjs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import opentype from './.cache/opentype.module.js';

export { THREE, RoundedBoxGeometry };

/** The Talaqa palette as physical colours (sRGB hex). */
export const C = {
  night: '#15233c',
  ink: '#0c1628',
  onyx: '#111a2b',
  sage: '#5b9177',
  garnet: '#7c1d37',
  brass: '#d8ae62',
  porcelain: '#efece5',
  paper: '#e9e4d8',
  jade: '#1c7a56',
  verdigris: '#157471',
  cobalt: '#2347a8',
  amethyst: '#4a3798',
  amber: '#d98a1c',
  wax: '#7a1a2f',
  wood: '#c99a64',
  graphite: '#2b2d33',
  leather: '#1b2236',
};

let renderer, pmrem, roomEnv, warmEnv, grain, brushed;
const fonts = {};

export async function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps brand colours true
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(0x000000, 0);
  document.body.appendChild(renderer.domElement);
  pmrem = new THREE.PMREMGenerator(renderer);
  roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  warmEnv = pmrem.fromScene(brassStudio(), 0.02).texture;
  grain = noiseTexture(false);
  brushed = noiseTexture(true);
  for (const [name, file] of [
    ['bodoni', 'bodoni-700.ttf'],
    ['kufam', 'kufam-700.ttf'],
    ['instrument', 'instrument-700.ttf'],
  ]) {
    const buf = await (await fetch(`./.cache/${file}`)).arrayBuffer();
    fonts[name] = opentype.parse(buf);
  }
}

/**
 * A jeweller's light box for the metals: warm white overhead, two soft
 * boxes, a dark walnut floor. Every face of a brass object then reflects
 * something warm, so flat faces read gold instead of mirroring a sky.
 */
function brassStudio() {
  const scene = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vP;
        void main(){ float h = normalize(vP).y;
          vec3 top = vec3(1.0, 0.93, 0.78); vec3 mid = vec3(0.5, 0.36, 0.19); vec3 floorC = vec3(0.06, 0.045, 0.03);
          vec3 c = h > 0.0 ? mix(mid, top, pow(h, 1.15)) : mix(mid, floorC, pow(-h, 0.45));
          gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  scene.add(dome);
  const panel = (w, h, pos, intensity) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d8').multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(4, 2.2, [-5, 5, 5], 5.5);
  panel(1.4, 5, [6, 1.5, 1], 3.2);
  panel(6, 0.8, [0, 7.5, -3], 3.5);
  panel(2.5, 1, [3, -1, 7], 1.6);
  return scene;
}

/**
 * Grey noise used as a roughness map, so metal and lacquer catch light
 * unevenly the way real surfaces do. `streaks` stretches it into the
 * fine lines of brushed brass.
 */
function noiseTexture(streaks) {
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(n, n);
  let seed = streaks ? 7 : 3;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const row = Array.from({ length: n }, () => rand());
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = streaks ? 0.72 + 0.28 * (0.6 * row[y] + 0.4 * rand()) : 0.78 + 0.22 * rand();
      const i = (y * n + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(streaks ? 1 : 3, streaks ? 6 : 3);
  return t;
}

/* ---------- materials ---------- */

export const mat = {
  lacquer: (color, o = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, roughnessMap: grain, clearcoat: 1, clearcoatRoughness: 0.07, ...o }),
  brass: (o = {}) =>
    new THREE.MeshPhysicalMaterial({ color: C.brass, metalness: 1, roughness: 0.26, roughnessMap: brushed, envMap: warmEnv, envMapIntensity: 1.45, ...o }),
  porcelain: (o = {}) =>
    new THREE.MeshPhysicalMaterial({ color: C.porcelain, roughness: 0.45, clearcoat: 0.55, clearcoatRoughness: 0.18, ...o }),
  paper: (o = {}) => new THREE.MeshPhysicalMaterial({ color: C.paper, roughness: 0.85, sheen: 0.4, sheenColor: '#ffffff', ...o }),
  /** Faceted gem: transmissive, refracting whatever sits inside it. */
  gem: (color, o = {}) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.03,
      transmission: 1,
      thickness: 1.6,
      ior: 2.0,
      attenuationColor: color,
      attenuationDistance: 0.7,
      specularIntensity: 1,
      clearcoat: 1,
      flatShading: true,
      envMapIntensity: 1.8,
      ...o,
    }),
  glass: (o = {}) =>
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transmission: 1, thickness: 0.12, ior: 1.5, ...o }),
  matte: (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }),
  glow: (color, intensity = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) }),
  /** Polished metals for the medallions: rose bronze, platinum, gold. */
  metal: (kind, o = {}) => {
    if (kind === 'silver')
      return new THREE.MeshPhysicalMaterial({ color: '#e4e6ea', metalness: 1, roughness: 0.2, roughnessMap: brushed, envMapIntensity: 1.25, ...o });
    if (kind === 'bronze') return mat.brass({ color: '#d29372', envMapIntensity: 1.35, ...o });
    return mat.brass(o);
  },
  /** Translucent enamel fired over an engine-turned (guilloché) plate. */
  enamel: (color, { lines, lobes = 48, rays = false, metalness = 0.45, ...o } = {}) => {
    const { map, bump } = guilloche(color, lines, lobes, rays);
    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map,
      bumpMap: bump,
      bumpScale: 2.4,
      metalness,
      roughness: 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      ...o,
    });
  },
};

/**
 * An engine-turned plate drawn on a canvas: a rose of overlapping circles
 * and a finely ruled chapter ring, under a colour that deepens to the rim
 * the way enamel pools at the edge of its cell. Returns the colour map and
 * the matching bump map (the cut lines).
 */
function guilloche(color, lineColor, lobes, rays) {
  const n = 1024;
  const half = n / 2;
  const draw = (ctx, bumpPass) => {
    const base = new THREE.Color(color);
    const hi = base.clone().lerp(new THREE.Color('#ffffff'), 0.22);
    const lo = base.clone().multiplyScalar(0.42);
    if (bumpPass) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, n, n);
    } else {
      const g = ctx.createRadialGradient(half * 0.8, half * 0.7, 0, half, half, half);
      g.addColorStop(0, '#' + hi.getHexString());
      g.addColorStop(0.62, '#' + base.getHexString());
      g.addColorStop(1, '#' + lo.getHexString());
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, n, n);
    }
    const stroke = bumpPass ? 'rgba(255,255,255,0.9)' : lineColor ?? 'rgba(255,255,255,0.34)';
    ctx.strokeStyle = stroke;
    if (rays) {
      // a sunburst from the centre: the mirror field of a proof coin
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 360; i++) {
        const a = (i / 360) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(half + Math.cos(a) * 30, half + Math.sin(a) * 30);
        ctx.lineTo(half + Math.cos(a) * 384, half + Math.sin(a) * 384);
        ctx.stroke();
      }
    }
    // the rose: `lobes` circles whose centres walk round a small orbit
    ctx.lineWidth = 2;
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(half + Math.cos(a) * 118, half + Math.sin(a) * 118, 262, 0, Math.PI * 2);
      ctx.stroke();
    }
    // the chapter ring: fine concentric rules near the rim
    ctx.lineWidth = 1.3;
    for (let r = 418; r < 500; r += 7) {
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // sunburst between rose and ring
    ctx.lineWidth = 1;
    for (let i = 0; i < 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(half + Math.cos(a) * 384, half + Math.sin(a) * 384);
      ctx.lineTo(half + Math.cos(a) * 410, half + Math.sin(a) * 410);
      ctx.stroke();
    }
  };
  const make = (bumpPass) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    draw(c.getContext('2d'), bumpPass);
    const t = new THREE.CanvasTexture(c);
    if (!bumpPass) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: make(false), bump: make(true) };
}

/* ---------- geometry helpers ---------- */

export function mesh(geo, material, { pos, rot, scale } = {}) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) (typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function group(...children) {
  const g = new THREE.Group();
  children.flat().forEach((c) => c && g.add(c));
  return g;
}

export function rbox(w, h, d, r = 0.06, seg = 5) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
}

/** Lathe from [x, y] pairs (profile in the XY plane, revolved around Y). */
export function lathe(points, segments = 64) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
}

/** Smooth lathe: profile passed through a Catmull-Rom spline first. */
export function smoothLathe(points, segments = 72, divisions = 60) {
  const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(curve.getPoints(divisions), segments);
}

export function tube(points, radius, { closed = false, tubular = 80, radial = 16 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  return new THREE.TubeGeometry(curve, tubular, radius, radial, closed);
}

/** Rounded-rectangle THREE.Shape centred on the origin. */
export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function extrude(shapes, depth, bevel = 0.02, opts = {}) {
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 5,
    curveSegments: 24,
    ...opts,
  });
  g.computeVertexNormals();
  return g;
}

/** Glyph outlines from a real typeface, centred, `size` units tall (cap height-ish). */
export function glyphShapes(fontName, text, size = 1) {
  const font = fonts[fontName];
  const path = font.getPath(text, 0, 0, 100);
  const sp = new THREE.ShapePath();
  for (const c of path.commands) {
    if (c.type === 'M') sp.moveTo(c.x, -c.y);
    else if (c.type === 'L') sp.lineTo(c.x, -c.y);
    else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
    else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
  }
  const shapes = sp.toShapes(true);
  // normalise: centre and scale
  const box = new THREE.Box2();
  shapes.forEach((s) => s.getPoints(12).forEach((p) => box.expandByPoint(p)));
  const k = size / (box.max.y - box.min.y);
  const cx = (box.min.x + box.max.x) / 2;
  const cy = (box.min.y + box.max.y) / 2;
  const t = (v) => v.set((v.x - cx) * k, (v.y - cy) * k);
  const fix = (curve) => {
    for (const key of ['v0', 'v1', 'v2', 'v3']) if (curve[key]) t(curve[key]);
  };
  shapes.forEach((s) => {
    s.curves.forEach(fix);
    s.holes.forEach((h) => h.curves.forEach(fix));
  });
  return shapes;
}

export function text3d(fontName, text, size, depth, material, bevel = 0.012) {
  const geo = extrude(glyphShapes(fontName, text, size), depth, bevel, { curveSegments: 16 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, material);
}

/* ---------- the studio ---------- */

/**
 * Renders `obj` from a three-quarter view onto a transparent square canvas,
 * with a soft key light and a contact shadow under it.
 */
export function shoot(obj, { size = 768, az = -32, el = 22, fov = 26, fill = 0.8, shadow = 0.24, env = 'room', exposure = 1 } = {}) {
  renderer.setSize(size, size, false);
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  scene.environment = env === 'warm' ? warmEnv : roomEnv;
  scene.add(obj);
  obj.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(obj);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const centre = sphere.center;

  // key light from upper-left-front, casting the contact shadow
  const key = new THREE.DirectionalLight('#fff6e8', 2.2);
  key.position.set(centre.x - 3, centre.y + 6, centre.z + 3);
  key.target.position.copy(centre);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 14;
  key.shadow.blurSamples = 24;
  key.shadow.bias = -0.0004;
  const s = sphere.radius * 1.8;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: 30 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#cfe0ff', 0.7);
  rim.position.set(centre.x + 4, centre.y + 2, centre.z - 5);
  // warm light bounced up from the table, so undersides are never dead black
  const bounce = new THREE.DirectionalLight('#ffe6c4', 0.35);
  bounce.position.set(centre.x, centre.y - 5, centre.z + 3);
  scene.add(rim, bounce);

  if (shadow > 0) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(sphere.radius * 8, sphere.radius * 8), new THREE.ShadowMaterial({ opacity: shadow }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = box.min.y - 0.001;
    ground.receiveShadow = true;
    scene.add(ground);
    // contact occlusion: a soft dark pool where the object meets the table
    const w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, w * 1.1), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, opacity: shadow * 1.6, depthWrite: false, color: '#0b1220' }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.set((box.min.x + box.max.x) / 2, box.min.y + 0.002, (box.min.z + box.max.z) / 2);
    scene.add(blob);
  }

  const cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  frame(obj, cam, centre, sphere.radius, az, el, fov, fill);

  renderer.render(scene, cam);
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
  });
  return renderer.domElement;
}

let blobTex;
function blobTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}

/**
 * Places the camera on the (az, el) bearing and then adjusts distance and
 * aim from the object's projected silhouette, so every icon fills the same
 * share of the frame and sits optically centred whatever its shape.
 */
function frame(obj, cam, centre, radius, az, el, fov, fill) {
  const pts = [];
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 1500));
    for (let i = 0; i < pos.count; i += step) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
  });
  const a = THREE.MathUtils.degToRad(az);
  const e = THREE.MathUtils.degToRad(el);
  const dir = new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
  const target = centre.clone();
  let dist = (radius * 1.1) / Math.sin(THREE.MathUtils.degToRad(fov / 2));
  const v = new THREE.Vector3();
  for (let k = 0; k < 4; k++) {
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target);
    cam.updateMatrixWorld(true);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      v.copy(p).project(cam);
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
    }
    const extent = Math.max(maxX - minX, maxY - minY) / 2;
    // re-aim at the silhouette's centre (NDC → world at the target plane)
    const halfH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * dist;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    target.addScaledVector(right, ((minX + maxX) / 2) * halfH).addScaledVector(up, ((minY + maxY) / 2) * halfH);
    dist *= extent / fill;
  }
  cam.position.copy(target).addScaledVector(dir, dist);
  cam.lookAt(target);
}

/** Downscale a canvas with high-quality smoothing and encode it. */
export function encode(canvas, out = 384, type = 'image/webp', quality = 0.9) {
  const c = document.createElement('canvas');
  c.width = c.height = out;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, out, out);
  return c.toDataURL(type, quality);
}
