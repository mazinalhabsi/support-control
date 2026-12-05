// The second Talaqa object set: every meaningful interface icon (audio,
// slow playback, tips, feedback, exercise types, settings, data) as a
// modelled object in the same materials as icons.js.
import { THREE, C, mat, mesh, group, rbox, lathe, smoothLathe, tube, roundedRect, extrude, text3d } from './lib.js';

const PI = Math.PI;

/* ---------------- audio ---------------- */

/** Gramophone horn on a lacquered box: "play the audio". */
function gramophone() {
  const horn = mesh(
    smoothLathe(
      [
        [0.06, 0],
        [0.08, 0.35],
        [0.13, 0.7],
        [0.26, 1.02],
        [0.52, 1.28],
        [0.86, 1.42],
      ],
      96,
      80,
    ),
    mat.brass({ side: THREE.DoubleSide }),
  );
  const lip = mesh(new THREE.TorusGeometry(0.86, 0.025, 12, 96), mat.brass(), { pos: [0, 1.42, 0], rot: [PI / 2, 0, 0] });
  const h = group(horn, lip);
  h.rotation.set(0, 0, -0.85);
  h.position.set(-0.1, 0.05, 0);
  const box = mesh(rbox(1.25, 0.5, 0.95, 0.06), mat.lacquer(C.night), { pos: [-0.25, -0.55, 0] });
  const trim = mesh(rbox(1.29, 0.06, 0.99, 0.02), mat.brass(), { pos: [-0.25, -0.33, 0] });
  const neck = mesh(tube([[-0.3, -0.3, 0], [-0.3, -0.1, 0], [-0.18, 0.02, 0], [-0.08, 0.05, 0]], 0.065), mat.brass());
  const crank = mesh(tube([[0.38, -0.55, 0.1], [0.55, -0.55, 0.1], [0.55, -0.4, 0.1]], 0.025), mat.brass());
  const g = group(h, box, trim, neck, crank);
  g.rotation.y = 0.5;
  return { obj: g, view: { az: -20, el: 14 } };
}

/** Turtle: "play it slowly". */
function turtle() {
  const shellGeo = new THREE.SphereGeometry(0.85, 64, 32, 0, PI * 2, 0, PI / 2);
  const shell = mesh(shellGeo, mat.lacquer(C.jade, { roughness: 0.3 }), { scale: [1, 0.62, 1.12] });
  const rim = mesh(new THREE.TorusGeometry(0.86, 0.06, 16, 96), mat.brass(), { scale: [1, 1.12, 1], rot: [PI / 2, 0, 0] });
  const scutes = [];
  const hex = (r, x, z, y, tilt) => mesh(new THREE.CylinderGeometry(r, r, 0.04, 6), mat.lacquer('#2b9a72', { roughness: 0.25 }), { pos: [x, y, z], rot: [tilt[0], 0.52, tilt[1]] });
  scutes.push(hex(0.22, 0, 0, 0.52, [0, 0]));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    const x = Math.sin(a) * 0.46;
    const z = Math.cos(a) * 0.52;
    scutes.push(hex(0.17, x, z, 0.42, [Math.cos(a) * 0.5, -Math.sin(a) * 0.5]));
  }
  const skin = mat.lacquer(C.sage, { roughness: 0.5, clearcoat: 0.4 });
  const head = mesh(new THREE.SphereGeometry(0.26, 32, 24), skin, { pos: [0, 0.12, 1.12], scale: [1, 0.9, 1.15] });
  const eyes = [-0.1, 0.1].map((x) => mesh(new THREE.SphereGeometry(0.035, 12, 8), mat.lacquer(C.ink), { pos: [x, 0.2, 1.33] }));
  const legs = [
    [0.62, 0.62],
    [-0.62, 0.62],
    [0.62, -0.62],
    [-0.62, -0.62],
  ].map(([x, z]) => mesh(new THREE.CapsuleGeometry(0.13, 0.18, 8, 16), skin, { pos: [x, -0.04, z], rot: [PI / 2, 0, Math.atan2(x, z) * 0.3], scale: [1, 1, 0.8] }));
  const tail = mesh(new THREE.ConeGeometry(0.08, 0.25, 16), skin, { pos: [0, 0, -1.08], rot: [-PI / 2, 0, 0] });
  const g = group(shell, rim, scutes, head, eyes, legs, tail);
  g.rotation.y = -1.0;
  return { obj: g, view: { az: -20, el: 22 } };
}

/** Ear trumpet: "listen". */
function earTrumpet() {
  const bell = mesh(
    smoothLathe(
      [
        [0.05, 0],
        [0.07, 0.3],
        [0.16, 0.62],
        [0.36, 0.86],
        [0.66, 0.98],
      ],
      96,
      70,
    ),
    mat.brass({ side: THREE.DoubleSide }),
  );
  const lip = mesh(new THREE.TorusGeometry(0.66, 0.025, 12, 96), mat.brass(), { pos: [0, 0.98, 0], rot: [PI / 2, 0, 0] });
  const b = group(bell, lip);
  b.rotation.z = 1.25;
  b.position.set(0.55, 0.1, 0);
  const stem = mesh(
    tube(
      [
        [0.55, 0.1, 0],
        [0.1, 0.0, 0],
        [-0.35, 0.05, 0],
        [-0.6, 0.3, 0],
        [-0.62, 0.62, 0],
      ],
      0.05,
      { tubular: 80 },
    ),
    mat.brass(),
  );
  const ear = mesh(new THREE.SphereGeometry(0.11, 24, 16), mat.lacquer(C.night), { pos: [-0.62, 0.68, 0] });
  const band = mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 24), mat.lacquer(C.garnet), { pos: [-0.2, 0.02, 0], rot: [0, PI / 2, 0] });
  const g = group(b, stem, ear, band);
  g.rotation.set(0.1, -0.6, 0);
  return { obj: g, view: { az: -10, el: 16 } };
}

/* ---------------- tips and feedback ---------------- */

/** A lit bulb: tips and notes. */
function bulb() {
  const glowMat = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1. - abs(dot(vN, vV)), 1.4);
        vec3 core = vec3(1.0, 0.97, 0.86); vec3 edge = vec3(0.98, 0.78, 0.38);
        gl_FragColor = vec4(mix(core, edge, f), 1.0); }`,
  });
  const glass = mesh(smoothLathe([[0, 0.25], [0.2, 0.32], [0.26, 0.5], [0.52, 0.86], [0.58, 1.2], [0.42, 1.5], [0, 1.6]], 80, 70), glowMat);
  glass.castShadow = false;
  const filament = mesh(tube([[-0.12, 0.62, 0], [-0.06, 0.92, 0], [0, 0.8, 0], [0.06, 0.92, 0], [0.12, 0.62, 0]], 0.012), mat.glow('#ffb347', 1.6));
  const base = mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.36, 48), mat.brass(), { pos: [0, 0.08, 0] });
  const threads = [0, 1, 2].map((i) => mesh(new THREE.TorusGeometry(0.215, 0.022, 10, 48), mat.brass({ roughness: 0.45 }), { pos: [0, 0.0 + i * 0.1, 0], rot: [PI / 2, 0, 0] }));
  const tip = mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, PI * 2, PI / 2, PI / 2), mat.lacquer(C.ink), { pos: [0, -0.1, 0] });
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; void main(){ float d = distance(vUv, vec2(.5)); float a = smoothstep(.5, .1, d); gl_FragColor = vec4(1.0, .8, .4, a*a*.38); }`,
    }),
  );
  halo.position.set(0, 1.0, -0.4);
  const g = group(glass, filament, base, threads, tip, halo);
  g.rotation.z = 0.12;
  return { obj: g, view: { el: 10 } };
}

/** Enamel warning plate with a raised exclamation mark. */
function warning() {
  const tri = (r) => {
    const s = new THREE.Shape();
    const pts = [0, 1, 2].map((i) => {
      const a = (i / 3) * PI * 2 + PI / 2;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    const k = 0.18;
    for (let i = 0; i < 3; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % 3];
      const [xp, yp] = pts[(i + 2) % 3];
      const a = [x0 + (xp - x0) * k, y0 + (yp - y0) * k];
      const b = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
      if (i === 0) s.moveTo(...a);
      else s.lineTo(...a);
      s.quadraticCurveTo(x0, y0, ...b);
    }
    s.closePath();
    return s;
  };
  const back = mesh(extrude(tri(1.12), 0.12, 0.04), mat.brass(), { pos: [0, 0, -0.08] });
  const face = mesh(extrude(tri(0.98), 0.14, 0.03), mat.lacquer('#d9952a', { roughness: 0.28 }));
  const bar = mesh(new THREE.CapsuleGeometry(0.075, 0.42, 8, 16), mat.lacquer(C.ink), { pos: [0, 0.08, 0.2], scale: [1, 1, 0.6] });
  const dot = mesh(new THREE.SphereGeometry(0.09, 24, 16), mat.lacquer(C.ink), { pos: [0, -0.38, 0.2], scale: [1, 1, 0.6] });
  const g = group(back, face, bar, dot);
  g.rotation.set(-0.12, 0.35, 0);
  return { obj: g, view: { az: -10, el: 8 } };
}

function medallion(color, emblem) {
  const disc = mesh(new THREE.CylinderGeometry(1, 1, 0.22, 96), mat.lacquer(color, { roughness: 0.26 }), { rot: [PI / 2, 0, 0] });
  const rim = mesh(new THREE.TorusGeometry(1, 0.08, 20, 120), mat.brass());
  const inner = mesh(new THREE.TorusGeometry(0.82, 0.018, 10, 120), mat.brass(), { pos: [0, 0, 0.11] });
  const g = group(disc, rim, inner, emblem);
  g.rotation.set(-0.18, 0.38, 0);
  return { obj: g, view: { az: -8, el: 8 } };
}

function correctMark() {
  const s = new THREE.Shape();
  s.moveTo(-0.48, 0.02);
  s.lineTo(-0.16, -0.32);
  s.lineTo(0.5, 0.36);
  s.lineTo(0.38, 0.48);
  s.lineTo(-0.16, -0.08);
  s.lineTo(-0.36, 0.14);
  s.closePath();
  return medallion(C.jade, mesh(extrude(s, 0.1, 0.035), mat.brass(), { pos: [0, -0.02, 0.1] }));
}

function wrongMark() {
  const bar = (r) => mesh(rbox(1.0, 0.2, 0.12, 0.06), mat.brass(), { pos: [0, 0, 0.16], rot: [0, 0, r] });
  return medallion(C.garnet, group(bar(PI / 4), bar(-PI / 4)));
}

/** Circular arrow: "try again". */
function retry() {
  const arc = mesh(new THREE.TorusGeometry(0.75, 0.12, 24, 96, PI * 1.55), mat.brass(), { rot: [0, 0, 0.35] });
  const end = 0.35 + PI * 1.55;
  const head = mesh(new THREE.ConeGeometry(0.26, 0.42, 32), mat.brass(), {
    pos: [Math.cos(end) * 0.75, Math.sin(end) * 0.75, 0],
    rot: [0, 0, end],
  });
  const g = group(arc, head);
  g.rotation.set(-0.2, 0.4, 0);
  return { obj: g, view: { az: -8, el: 8 } };
}

/** Porcelain tile with a brass question mark: comprehension questions. */
function question() {
  const tile = mesh(rbox(1.15, 1.15, 0.36, 0.14), mat.porcelain());
  const q = text3d('bodoni', '?', 0.74, 0.1, mat.brass());
  q.position.z = 0.2;
  const g = group(tile, q);
  g.rotation.set(-0.08, 0.3, 0.06);
  return { obj: g, view: { az: -10, el: 12 } };
}

/** Brass star, facetted like a medal: lesson ratings. */
function star() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + PI / 2;
    const r = i % 2 ? 0.46 : 1.05;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const body = mesh(extrude(s, 0.12, 0.16, { bevelSegments: 2, bevelSize: 0.16 }), mat.brass({ flatShading: true, roughness: 0.25 }));
  body.geometry.center();
  const g = group(body);
  g.rotation.set(-0.2, 0.45, 0.08);
  return { obj: g, view: { az: -8, el: 10 } };
}

/* ---------------- exercise types ---------------- */

/** Three enamel push-buttons in a tray, the middle one pressed: multiple choice. */
function choice() {
  const tray = mesh(rbox(2.3, 0.22, 0.95, 0.1), mat.brass());
  const buttons = [C.porcelain, C.jade, C.porcelain].map((color, i) => {
    const pressed = i === 1;
    const capMat = color === C.porcelain ? mat.porcelain() : mat.lacquer(color, { emissive: color, emissiveIntensity: 0.15 });
    return group(
      mesh(new THREE.CylinderGeometry(0.3, 0.3, pressed ? 0.12 : 0.26, 48), capMat, { pos: [-0.72 + i * 0.72, pressed ? 0.17 : 0.24, 0] }),
      mesh(new THREE.TorusGeometry(0.33, 0.03, 10, 48), mat.lacquer(C.night), { pos: [-0.72 + i * 0.72, 0.12, 0], rot: [PI / 2, 0, 0] }),
    );
  });
  const g = group(tray, buttons);
  g.rotation.y = 0.35;
  return { obj: g, view: { az: -16, el: 34 } };
}

/** Two jigsaw pieces about to join: fill the gap. */
function puzzle() {
  const piece = (tabRight, slotLeft) => {
    const s = new THREE.Shape();
    const w = 1;
    const h = 1;
    s.moveTo(-w / 2, -h / 2);
    s.lineTo(w / 2, -h / 2);
    if (tabRight) {
      s.lineTo(w / 2, -0.14);
      s.bezierCurveTo(w / 2 + 0.05, -0.2, w / 2 + 0.34, -0.26, w / 2 + 0.34, 0);
      s.bezierCurveTo(w / 2 + 0.34, 0.26, w / 2 + 0.05, 0.2, w / 2, 0.14);
    }
    s.lineTo(w / 2, h / 2);
    s.lineTo(-w / 2, h / 2);
    if (slotLeft) {
      s.lineTo(-w / 2, 0.14);
      s.bezierCurveTo(-w / 2 + 0.05, 0.2, -w / 2 + 0.34, 0.26, -w / 2 + 0.34, 0);
      s.bezierCurveTo(-w / 2 + 0.34, -0.26, -w / 2 + 0.05, -0.2, -w / 2, -0.14);
    }
    s.closePath();
    return s;
  };
  const a = mesh(extrude(piece(true, false), 0.22, 0.05), mat.porcelain(), { pos: [-0.62, 0, 0] });
  const b = mesh(extrude(piece(false, true), 0.22, 0.05), mat.lacquer(C.sage), { pos: [0.66, 0.16, 0.12], rot: [0.05, -0.12, 0.08] });
  const line = mesh(rbox(0.5, 0.05, 0.03, 0.02), mat.lacquer(C.night), { pos: [-0.68, 0, 0.29] });
  const g = group(a, b, line);
  g.rotation.set(-0.45, 0.25, 0);
  return { obj: g, view: { az: -8, el: 18 } };
}

/** Word blocks in a row, one lifted into place: put the words in order. */
function blocks() {
  const word = (w, x, y, lift, color) => {
    const b = mesh(rbox(w, 0.42, 0.5, 0.08), color ? mat.lacquer(color) : mat.porcelain(), { pos: [x, y + lift, 0] });
    const line = mesh(rbox(w * 0.62, 0.05, 0.03, 0.02), color ? mat.porcelain() : mat.lacquer(C.night), { pos: [x, y + lift, 0.26] });
    return group(b, line);
  };
  const g = group(word(0.7, -0.95, 0, 0, null), word(1.0, -0.05, 0, 0.5, C.night), word(0.8, 0.95, 0, 0, null));
  g.children[1].rotation.z = -0.08;
  const base = mesh(rbox(2.9, 0.08, 0.7, 0.03), mat.brass(), { pos: [0, -0.26, 0] });
  const all = group(g, base);
  all.rotation.y = 0.32;
  return { obj: all, view: { az: -12, el: 10 } };
}

/** Interlocked chain links: match the pairs. */
function chain() {
  const link = (color, rot, pos) => mesh(new THREE.TorusGeometry(0.5, 0.13, 24, 72), color === 'brass' ? mat.brass() : mat.lacquer(color, { roughness: 0.25 }), { rot, pos, scale: [1.35, 0.85, 1] });
  const g = group(link('brass', [0, 0, 0], [-0.42, 0, 0]), link(C.jade, [PI / 2, 0, 0], [0.42, 0, 0]));
  g.rotation.set(0.3, 0.4, 0.2);
  return { obj: g, view: { az: -10, el: 14 } };
}

/** Magnifying glass: hunt for the error. */
function magnifier() {
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.1, 24, 96), mat.brass());
  const lens = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 64), mat.lacquer('#cfe3e8', { roughness: 0.05, transmission: 0.6, thickness: 0.2, ior: 1.5, transparent: true, opacity: 0.7 }), { rot: [PI / 2, 0, 0] });
  const glint = mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 48, PI / 3), mat.glow('#ffffff', 1), { pos: [0, 0, 0.05], rot: [0, 0, 1.9] });
  const collar = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 32), mat.brass(), { pos: [0.55, -0.55, 0], rot: [0, 0, PI / 4] });
  const handle = mesh(new THREE.CapsuleGeometry(0.12, 0.8, 12, 32), mat.lacquer(C.night), { pos: [0.95, -0.95, 0], rot: [0, 0, PI / 4] });
  const g = group(ring, lens, glint, collar, handle);
  g.rotation.set(-0.15, 0.4, 0);
  return { obj: g, view: { az: -8, el: 10 } };
}

/** Balance scales with a jade and a garnet stone: true or false. */
function scales() {
  const brass = mat.brass();
  const base = mesh(smoothLathe([[0, -1.05], [0.6, -1.05], [0.62, -0.97], [0.22, -0.9], [0.1, -0.85], [0, -0.85]], 72, 30), mat.lacquer(C.night));
  const column = mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 24), brass, { pos: [0, -0.1, 0] });
  const finial = mesh(new THREE.SphereGeometry(0.09, 24, 16), brass, { pos: [0, 0.76, 0] });
  const tilt = 0.12;
  const beam = mesh(rbox(2.0, 0.06, 0.06, 0.02), brass, { pos: [0, 0.62, 0], rot: [0, 0, tilt] });
  const pan = (side, gemColor) => {
    const x = side * 0.95;
    const y = 0.62 + side * Math.sin(tilt) * 0.95;
    const dish = mesh(smoothLathe([[0, 0], [0.32, 0.03], [0.38, 0.12], [0.36, 0.13], [0.3, 0.06], [0, 0.04]], 64, 30), brass, { pos: [x, y - 0.75, 0] });
    const strings = [-0.3, 0.3].map((dx) => mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 6), brass, { pos: [x + dx * 0.5, y - 0.38, 0], rot: [0, 0, dx * 0.4] }));
    const gem = mesh(new THREE.OctahedronGeometry(0.16, 0), mat.lacquer(gemColor, { flatShading: true, roughness: 0.2 }), { pos: [x, y - 0.6, 0], rot: [0.3, 0.4, 0] });
    return group(dish, strings, gem);
  };
  const g = group(base, column, finial, beam, pan(-1, C.jade), pan(1, C.garnet));
  g.rotation.y = 0.3;
  return { obj: g, view: { az: -12, el: 12 } };
}

/** Two letter tiles with a brass double arrow between: translate. */
function translate() {
  const tile = (font, ch, size, m) => {
    const letter = text3d(font, ch, size, 0.07, m);
    letter.position.z = 0.17;
    return group(mesh(rbox(0.9, 0.9, 0.3, 0.11), mat.porcelain()), letter);
  };
  const a = tile('bodoni', 'A', 0.56, mat.lacquer(C.night));
  a.position.set(-0.85, 0.22, 0);
  a.rotation.set(-0.06, 0.25, 0.05);
  const b = tile('kufam', 'ب', 0.42, mat.brass());
  b.position.set(0.85, -0.22, -0.1);
  b.rotation.set(-0.04, -0.2, -0.05);
  const arrow = (dir) => {
    const shaft = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 16), mat.brass(), { rot: [0, 0, PI / 2] });
    const head = mesh(new THREE.ConeGeometry(0.08, 0.16, 16), mat.brass(), { pos: [dir * 0.3, 0, 0], rot: [0, 0, -dir * PI / 2] });
    return group(shaft, head);
  };
  const up = arrow(1);
  up.position.set(0, 0.12, 0.2);
  const down = arrow(-1);
  down.position.set(0, -0.12, 0.2);
  return { obj: group(a, b, up, down), view: { az: -8, el: 10 } };
}

/** A porcelain keycap: type instead of speaking. */
function keycap() {
  const cap = mesh(
    smoothLathe([[0, 0], [0.72, 0], [0.62, 0.48], [0.56, 0.52], [0, 0.5]], 4, 30),
    mat.porcelain({ flatShading: false }),
    { rot: [0, PI / 4, 0] },
  );
  cap.geometry.computeVertexNormals();
  const top = mesh(rbox(0.82, 0.06, 0.82, 0.12), mat.porcelain(), { pos: [0, 0.5, 0] });
  const letter = text3d('bodoni', 'A', 0.42, 0.04, mat.lacquer(C.night));
  letter.rotation.x = -PI / 2;
  letter.position.y = 0.55;
  const base = mesh(rbox(1.25, 0.14, 1.25, 0.05), mat.lacquer(C.night), { pos: [0, -0.07, 0] });
  const g = group(cap, top, letter, base);
  g.rotation.y = 0.25;
  return { obj: g, view: { az: -16, el: 32 } };
}

/* ---------------- settings and data ---------------- */

/** Desk bell: sound effects. */
function bell() {
  const dome = mesh(smoothLathe([[0, 0.98], [0.2, 0.95], [0.46, 0.8], [0.62, 0.48], [0.68, 0.18], [0.7, 0.06], [0, 0.06]], 96, 60), mat.brass({ roughness: 0.2 }));
  const knob = mesh(new THREE.SphereGeometry(0.1, 24, 16), mat.brass(), { pos: [0, 1.1, 0] });
  const stem = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 16), mat.brass(), { pos: [0, 1.0, 0] });
  const base = mesh(new THREE.CylinderGeometry(0.88, 0.92, 0.14, 96), mat.brass({ roughness: 0.4 }), { pos: [0, -0.04, 0] });
  const ring = mesh(new THREE.CylinderGeometry(0.93, 0.95, 0.08, 96), mat.lacquer(C.night), { pos: [0, -0.12, 0] });
  return { obj: group(dome, knob, stem, base, ring), view: { az: -18, el: 22 } };
}

/** Crescent moon and a small star: appearance (light and dark). */
function moon() {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.95, PI * 0.25, PI * 1.75, false);
  s.absarc(0.42, 0, 0.72, PI * 1.62, PI * 0.38, true);
  const crescent = mesh(extrude(s, 0.22, 0.08), mat.brass({ roughness: 0.25 }));
  crescent.geometry.center();
  const st = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + PI / 2;
    const r = i % 2 ? 0.08 : 0.24;
    if (i === 0) st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else st.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  st.closePath();
  const starM = mesh(extrude(st, 0.06, 0.03), mat.porcelain(), { pos: [0.55, 0.45, 0.05] });
  const g = group(crescent, starM);
  g.rotation.set(-0.15, 0.35, 0.25);
  return { obj: g, view: { az: -8, el: 8 } };
}

/** Brass-bound chest: back up and restore progress. */
function chest() {
  const body = mesh(rbox(1.8, 0.95, 1.1, 0.06), mat.lacquer(C.garnet, { roughness: 0.48 }), { pos: [0, 0, 0] });
  const lidGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.8, 48, 1, false, 0, PI);
  const lid = mesh(lidGeo, mat.lacquer(C.garnet, { roughness: 0.48 }), { pos: [0, 0.48, 0], rot: [0, 0, PI / 2] });
  lid.rotation.set(PI / 2, 0, PI / 2);
  const bands = [-0.62, 0.62].map((x) =>
    group(
      mesh(rbox(0.12, 0.97, 1.12, 0.02), mat.brass(), { pos: [x, 0, 0] }),
      mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.12, 48, 1, false, 0, PI), mat.brass(), { pos: [x, 0.48, 0], rot: [PI / 2, 0, PI / 2] }),
    ),
  );
  const rimBand = mesh(rbox(1.84, 0.08, 1.14, 0.02), mat.brass(), { pos: [0, 0.46, 0] });
  const plate = mesh(rbox(0.32, 0.4, 0.06, 0.04), mat.brass(), { pos: [0, 0.3, 0.57] });
  const hole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16), mat.lacquer(C.ink), { pos: [0, 0.32, 0.61], rot: [PI / 2, 0, 0] });
  const g = group(body, lid, bands, rimBand, plate, hole);
  g.rotation.y = 0.45;
  return { obj: g, view: { az: -18, el: 18 } };
}

/** Pedal bin: delete all progress. */
function bin() {
  const body = mesh(smoothLathe([[0, 0], [0.5, 0], [0.58, 0.9], [0.6, 1.05], [0, 1.05]], 72, 30), mat.brass({ roughness: 0.32 }));
  const ribs = [0.25, 0.5, 0.75].map((y) => mesh(new THREE.TorusGeometry(0.52 + y * 0.075, 0.012, 8, 72), mat.brass({ roughness: 0.5 }), { pos: [0, y, 0], rot: [PI / 2, 0, 0] }));
  const lid = mesh(smoothLathe([[0, 1.32], [0.3, 1.27], [0.56, 1.12], [0.64, 1.06], [0.62, 1.03], [0, 1.03]], 72, 30), mat.lacquer(C.night));
  const knob = mesh(new THREE.SphereGeometry(0.08, 16, 12), mat.brass(), { pos: [0, 1.36, 0] });
  const pedal = mesh(rbox(0.3, 0.05, 0.22, 0.02), mat.lacquer(C.night), { pos: [0, 0.06, 0.58] });
  return { obj: group(body, ribs, lid, knob, pedal), view: { az: -18, el: 16 } };
}

/** Oval cameo in a brass bezel; the speaker's initial is set over it in the page. */
function cameo(color) {
  return () => {
    const oval = (rx, ry) => {
      const s = new THREE.Shape();
      s.absellipse(0, 0, rx, ry, 0, PI * 2, false, 0);
      return s;
    };
    const bezel = mesh(extrude(oval(0.82, 1.0), 0.14, 0.06), mat.brass(), { pos: [0, 0, -0.08] });
    const stone = mesh(extrude(oval(0.7, 0.88), 0.14, 0.06), mat.lacquer(color, { roughness: 0.22 }));
    const beads = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI * 2;
      beads.push(mesh(new THREE.SphereGeometry(0.035, 12, 8), mat.brass(), { pos: [Math.cos(a) * 0.77, Math.sin(a) * 0.95, 0.12] }));
    }
    return { obj: group(bezel, stone, beads), view: { az: 0, el: 0, shadow: 0.12, fill: 0.86 } };
  };
}

export const UI_ICONS = {
  audio: gramophone,
  slow: turtle,
  listen: earTrumpet,
  tip: bulb,
  warning,
  correct: correctMark,
  wrong: wrongMark,
  retry,
  question,
  star,
  'ex-choice': choice,
  'ex-gap': puzzle,
  'ex-order': blocks,
  'ex-match': chain,
  'ex-fix': magnifier,
  'ex-truefalse': scales,
  'ex-translate': translate,
  keycap,
  bell,
  theme: moon,
  backup: chest,
  reset: bin,
  'cameo-0': cameo(C.jade),
  'cameo-1': cameo(C.cobalt),
  'cameo-2': cameo(C.garnet),
  'cameo-3': cameo(C.verdigris),
  'cameo-4': cameo(C.amethyst),
  'cameo-5': cameo('#7a5a23'),
};
