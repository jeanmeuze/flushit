// Cartoonmodellen, volledig opgebouwd uit code.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const cache = {};
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  return (cache[k] ??= new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0, ...o }));
}
export const M = {
  white: mat(0xffffff, { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 }),
  cream: mat(0xf4ead6, { roughness: 0.5 }),
  chrome: mat(0xe6edf2, { roughness: 0.12, metalness: 1, envMapIntensity: 1.6 }),
  nickel: mat(0xaab2ba, { roughness: 0.3, metalness: 0.9, envMapIntensity: 1.5 }),
  copper: mat(0xf08a55, { roughness: 0.22, metalness: 0.85, envMapIntensity: 1.6 }),
  brass: mat(0xf0bf4c, { roughness: 0.22, metalness: 0.85, envMapIntensity: 1.6 }),
  gold: mat(0xffc531, { roughness: 0.14, metalness: 0.9, envMapIntensity: 2 }),
  rubber: mat(0x23262d, { roughness: 0.45, clearcoat: 0.4 }),
  dark: mat(0x39424e, { roughness: 0.5 }),
  grey: mat(0xb9c3cc, { roughness: 0.5 }),
  red: mat(0xf0322d, { roughness: 0.25, clearcoat: 0.8 }),
  blue: mat(0x0a86d8, { roughness: 0.3, clearcoat: 0.6 }),
  navy: mat(0x0f3d75, { roughness: 0.5 }),
  teal: mat(0x22b8b0, { roughness: 0.3, clearcoat: 0.6 }),
  yellow: mat(0xffd21f, { roughness: 0.25, clearcoat: 0.7 }),
  orange: mat(0xff8a1f, { roughness: 0.3, clearcoat: 0.5 }),
  green: mat(0x5fc93b, { roughness: 0.6 }),
  wood: mat(0xc98a4b, { roughness: 0.6 }),
  card: mat(0xd2a679, { roughness: 0.8 }),
  paper: mat(0xffffff, { roughness: 0.85 }),
  skin: mat(0xffc39a, { roughness: 0.5 }),
  water: mat(0x35c4f5, { roughness: 0.05, clearcoat: 1 }),
  black: mat(0x101318, { roughness: 0.2, clearcoat: 1 }),
  glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  mouth: mat(0x5a1626, { roughness: 0.6 }),
  tongue: mat(0xff6f7d, { roughness: 0.4 }),
  led: new THREE.MeshBasicMaterial({ color: 0x7dffb0 }),
};

export const G = () => new THREE.Group();
export function add(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const k = new THREE.Mesh(geo, m);
  k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.scale.set(sx, sy, sz);
  g.add(k); return k;
}
export const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (a, b, h, s = 28) => new THREE.CylinderGeometry(a, b, h, s);
export const ball = (r, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h);
export const tor = (R, r, arc = Math.PI * 2, s = 36) => new THREE.TorusGeometry(R, r, 14, s, arc);
export const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 8, 24);
export const lathe = (pts, s = 40) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), s);
export const pipe = (pts, r, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), 40, r, 14, closed);

// Googly ogen en een mond; dat maakt elk product tot een personage.
export function face(g, x, y, z, s = 1, { mouth = "smile", gap = 0.26, look = [0, 0], rx = 0, ry = 0, brow = 0 } = {}) {
  const f = G(); f.position.set(x, y, z); f.rotation.set(rx, ry, 0); f.scale.setScalar(s); g.add(f);
  for (const k of [-1, 1]) {
    add(f, ball(0.23), M.glint, k * gap, 0, 0, 0, 0, 0, 1, 1.12, 0.6);
    add(f, ball(0.13), M.black, k * gap + look[0] - k * 0.03, look[1], 0.09, 0, 0, 0, 1, 1.15, 0.6);
    add(f, ball(0.045), M.glint, k * gap + look[0] - k * 0.03 + 0.045, look[1] + 0.065, 0.165);
    if (brow) add(f, cap(0.05, 0.28), M.black, k * gap, 0.32, 0.06, 0, 0, Math.PI / 2 + k * brow);
  }
  if (mouth === "smile") add(f, tor(0.15, 0.035, Math.PI), M.black, 0, -0.24, 0.04, 0, 0, Math.PI);
  if (mouth === "open") { add(f, ball(0.17), M.mouth, 0, -0.34, 0, 0, 0, 0, 1, 1.05, 0.4); add(f, ball(0.1), M.tongue, 0, -0.42, 0.045, 0, 0, 0, 1, 0.6, 0.4); }
  if (mouth === "o") add(f, ball(0.1), M.mouth, 0, -0.32, 0, 0, 0, 0, 1, 1.2, 0.5);
  if (mouth === "grr") { add(f, rbox(0.52, 0.2, 0.1, 0.08), M.mouth, 0, -0.36, 0.02); for (let i = -2; i <= 2; i++) add(f, new THREE.ConeGeometry(0.05, 0.11, 4), M.glint, i * 0.1, -0.31, 0.07, Math.PI); }
  return f;
}

// Alle onderdelen met hetzelfde materiaal samenvoegen: weinig draw calls, veel objecten.
export function bake(g, shadow = true) {
  g.updateMatrixWorld(true);
  const by = new Map();
  g.traverse((m) => {
    if (!m.isMesh) return;
    let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
    q.morphAttributes = {};
    q.applyMatrix4(m.matrixWorld);
    if (!by.has(m.material)) by.set(m.material, []);
    by.get(m.material).push(q);
  });
  const out = G();
  for (const [m, list] of by) {
    const k = new THREE.Mesh(mergeGeometries(list), m);
    k.castShadow = shadow; k.receiveShadow = shadow; out.add(k);
  }
  return out;
}

// ---------- bestelbare producten: simpele vormen, egale kleuren, dikke contour ----------
const steps = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat); steps.needsUpdate = true;
const toon = (color, glow = 0.45) => new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive: color, emissiveIntensity: glow, fog: false });
const T = { white: toon(0xffffff, 0.35), blue: toon(0x2f8dff), sky: toon(0x4fd2ff), red: toon(0xff3b30), yellow: toon(0xffc81f), pink: toon(0xff6fae), orange: toon(0xff6a1a), grey: toon(0xb4c0d0), teal: toon(0x12c2a6) };
const ink = new THREE.MeshBasicMaterial({ color: 0x10142a, side: THREE.BackSide, fog: false });
ink.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normal * 0.04;"); };
const drop = (g, x, y, r) => { add(g, ball(r), T.sky, x, y, 0); add(g, new THREE.ConeGeometry(r * 0.88, r * 1.7, 20), T.sky, x, y + r * 1.15, 0); };

const CARTOON = {
  kraan() { // van opzij: draaiknop, dikke tuit en een druppel
    const g = G();
    add(g, cyl(0.62, 0.62, 0.3), T.yellow, -1.15, 0, 0, 0, 0, Math.PI / 2);
    add(g, pipe([[-1.1, 0, 0], [-0.3, 0, 0], [0.55, 0.02, 0], [1.05, -0.25, 0], [1.15, -0.8, 0]], 0.36), T.yellow);
    add(g, cyl(0.46, 0.46, 0.26), T.yellow, 1.15, -0.85, 0);
    add(g, cyl(0.2, 0.26, 0.7), T.yellow, -0.1, 0.55, 0);
    add(g, cap(0.2, 1.3), T.red, -0.1, 1, 0, 0, 0, Math.PI / 2); add(g, cap(0.2, 1.3), T.red, -0.1, 1, 0, Math.PI / 2);
    drop(g, 1.15, -1.75, 0.27);
    return g;
  },
  wc() { // schuin van opzij: spoelbak, open deksel, bril en pot
    const g = G(), w = G(); w.rotation.y = 0.85; g.add(w);
    add(w, rbox(1.5, 1.15, 0.55, 0.14), T.white, 0, 1.55, -0.95); add(w, rbox(1.66, 0.2, 0.7, 0.08), T.blue, 0, 2.2, -0.95);
    add(w, cyl(0.7, 0.7, 0.14), T.blue, 0, 1.62, -0.52, Math.PI / 2 - 0.1, 0, 0, 1, 1, 1.05);
    add(w, lathe([[0, -0.1], [0.55, -0.1], [0.58, 0.05], [0.4, 0.3], [0.45, 0.5], [0.8, 0.8], [0.86, 1.02], [0, 1.02]]), T.white, 0, 0, 0.2, 0, 0, 0, 1, 1, 1.2);
    add(w, tor(0.66, 0.17), T.blue, 0, 1.08, 0.2, Math.PI / 2, 0, 0, 1, 1.2, 0.7); add(w, cyl(0.55, 0.55, 0.04), T.sky, 0, 1.05, 0.2, 0, 0, 0, 1, 1, 1.2);
    return g;
  },
  bad() { // lange badkuip op pootjes, met schuim en een kraantje
    const g = G();
    add(g, lathe([[0, -0.62], [0.55, -0.62], [0.75, -0.54], [0.88, -0.35], [0.96, 0], [1, 0.4], [0, 0.4]], 64), T.pink, 0, 0, 0, 0, 0, 0, 1.95, 1.1, 0.95);
    add(g, tor(1, 0.12, Math.PI * 2, 64).rotateX(Math.PI / 2), T.pink, 0, 0.45, 0, 0, 0, 0, 1.97, 1, 0.97);
    for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, ball(0.19), T.yellow, x * 1.05, -0.78, z * 0.4);
    for (const [x, y, z, r] of [[-1.35, 0.6, 0.1, 0.28], [-0.9, 0.7, 0.2, 0.36], [-0.35, 0.65, 0.25, 0.33], [0.15, 0.62, 0.2, 0.28], [-0.62, 0.98, 0, 0.27], [0.5, 0.55, 0.2, 0.2]]) add(g, ball(r), T.white, x, y, z);
    add(g, pipe([[1.75, 0.4, 0], [1.75, 0.95, 0], [1.6, 1.25, 0], [1.25, 1.25, 0], [1.12, 1, 0]], 0.13), T.grey); add(g, ball(0.17), T.red, 1.78, 1.32, 0);
    return g;
  },
  douche() { // grote douchekop aan een buis, met waterstralen
    const g = G();
    add(g, pipe([[-1.15, -1.7, 0], [-1.15, -0.4, 0], [-1.1, 0.85, 0], [-0.55, 1.4, 0], [0.1, 1.25, 0], [0.3, 0.8, 0]], 0.17), T.grey);
    add(g, lathe([[0, -0.2], [1.02, -0.2], [1.02, 0.02], [0.45, 0.25], [0.28, 0.5], [0, 0.55]]), T.teal, 0.3, 0.45, 0);
    for (let i = -2; i <= 2; i++) for (let k = 0; k < 2; k++) add(g, cap(0.09, 0.42), T.sky, 0.3 + i * (0.36 + k * 0.05), -0.25 - k * 0.78 - (i % 2 ? 0.2 : 0), 0, 0, 0, i * 0.07);
    return g;
  },
  radiator() { // klassieke ribbenradiator met kraantje
    const g = G();
    for (let i = 0; i < 5; i++) add(g, cap(0.24, 1.6), T.orange, -1.12 + i * 0.56, 0, 0, 0, 0, 0, 1, 1, 1.3);
    for (const y of [-0.62, 0.62]) add(g, cyl(0.15, 0.15, 2.7), T.orange, 0, y, 0, 0, 0, Math.PI / 2);
    for (const x of [-1.12, 1.12]) add(g, rbox(0.42, 0.3, 0.6, 0.08), T.orange, x, -1.12, 0);
    add(g, cyl(0.12, 0.12, 0.35), T.grey, 1.5, -0.62, 0, 0, 0, Math.PI / 2); add(g, cyl(0.26, 0.26, 0.34), T.white, 1.72, -0.5, 0);
    return g;
  },
};

export const BUILD = {
  ...CARTOON,
  toilet() {
    const g = G();
    add(g, lathe([[0, 0], [0.46, 0], [0.5, 0.07], [0.38, 0.32], [0.38, 0.5], [0.66, 0.85], [0.8, 1.05], [0.8, 1.14], [0.62, 1.14], [0.5, 0.95], [0.2, 0.75], [0, 0.72]]), M.white, 0, 0, 0.15, 0, 0, 0, 1, 1, 1.2);
    add(g, cyl(0.55, 0.45, 0.04), M.water, 0, 0.98, 0.15, 0, 0, 0, 1, 1, 1.2);
    add(g, tor(0.67, 0.13), M.white, 0, 1.2, 0.15, Math.PI / 2, 0, 0, 1, 1.2, 0.6);
    add(g, cyl(0.76, 0.76, 0.12, 40), M.white, 0, 2.02, -0.58, Math.PI / 2 - 0.12, 0, 0, 1, 1, 1.12);
    add(g, rbox(1.45, 1.1, 0.5, 0.14), M.white, 0, 1.6, -0.98); add(g, rbox(1.55, 0.14, 0.6, 0.06), M.white, 0, 2.2, -0.98);
    for (const k of [-1, 1]) { add(g, rbox(0.28, 0.08, 0.26, 0.04), M.chrome, k * 0.17, 2.3, -0.98); add(g, cyl(0.07, 0.07, 0.2), M.chrome, k * 0.35, 1.25, -0.6, 0, 0, Math.PI / 2); }
    face(g, 0, 2.15, -0.48, 1.25, { mouth: "none", rx: -0.12 });
    return g;
  },
  boiler() {
    const g = G();
    add(g, lathe([[0, -1.3], [0.45, -1.28], [0.68, -1.15], [0.74, -1], [0.74, 1.05], [0.66, 1.25], [0.4, 1.36], [0, 1.4]]), M.white);
    add(g, lathe([[0, -1.42], [0.5, -1.4], [0.6, -1.25], [0.6, -1.1]]), M.grey);
    add(g, cyl(0.1, 0.1, 0.4), M.red, -0.25, -1.55, 0); add(g, cyl(0.1, 0.1, 0.4), M.blue, 0.25, -1.55, 0);
    add(g, tor(0.745, 0.035), M.blue, 0, -0.75, 0, Math.PI / 2);
    add(g, cyl(0.2, 0.2, 0.06), M.dark, 0, -0.45, 0.73, Math.PI / 2); add(g, tor(0.13, 0.03, 4), M.led, 0, -0.45, 0.77);
    face(g, 0, 0.55, 0.7, 1.2, { mouth: "smile" });
    return g;
  },
  ontstopper() {
    const g = G();
    add(g, lathe([[0.78, -0.95], [0.88, -0.95], [0.88, -0.8], [0.74, -0.35], [0.42, -0.05], [0.2, 0.05], [0.18, 0.2], [0, 0.2]]), M.rubber);
    add(g, tor(0.84, 0.08), M.rubber, 0, -0.93, 0, Math.PI / 2); add(g, lathe([[0, -0.5], [0.76, -0.93]]), M.mouth);
    add(g, cyl(0.1, 0.1, 2.1), M.nickel, 0, 1.15, 0); for (let i = 0; i < 5; i++) add(g, tor(0.105, 0.03), M.nickel, 0, 0.5 + i * 0.3, 0, Math.PI / 2);
    add(g, cap(0.15, 0.4), M.red, 0, 2.1, 0);
    face(g, 0, -0.38, 0.72, 1.15, { mouth: "none", rx: -0.45, brow: 0.3 });
    return g;
  },
  eend() { return eend(); },
};

export function eend() {
  const g = G();
  add(g, ball(0.8), M.yellow, 0, -0.3, 0, 0, 0, 0, 1, 0.78, 1.2); add(g, ball(0.56), M.yellow, 0, 0.52, 0.42);
  add(g, new THREE.ConeGeometry(0.4, 0.8, 16), M.yellow, 0, 0, -0.95, -0.9);
  for (const k of [-1, 1]) add(g, ball(0.42), M.yellow, k * 0.72, -0.2, -0.1, 0, 0, k * 0.3, 0.45, 0.7, 1.1);
  add(g, ball(0.26), M.orange, 0, 0.42, 0.98, 0, 0, 0, 1.15, 0.38, 1); add(g, ball(0.22), M.orange, 0, 0.32, 0.92, 0, 0, 0, 1, 0.35, 0.9);
  face(g, 0, 0.68, 0.88, 0.85, { mouth: "none" });
  return g;
}

const baked = {};
// Genormaliseerd model: midden op 0, straal ongeveer 1. Kopieën delen de geometrie.
export function product(id) {
  if (!baked[id]) {
    const b = bake(BUILD[id]());
    const box = new THREE.Box3().setFromObject(b), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const k = 2 / Math.hypot(s.x, s.y, s.z * 0.6);
    b.children.forEach((m) => { m.geometry.translate(-c.x, -c.y, -c.z); m.geometry.scale(k, k, k); });
    if (CARTOON[id]) for (const m of [...b.children]) b.add(new THREE.Mesh(m.geometry, ink));
    b.userData.size = s.multiplyScalar(k);
    baked[id] = b;
  }
  const q = baked[id].clone(); q.userData = { size: baked[id].userData.size }; return q;
}
