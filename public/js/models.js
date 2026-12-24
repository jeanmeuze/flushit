// Cartoonversies van echte producten uit de Van Marcke-catalogus, volledig opgebouwd uit code.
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
// ronde vorm -> afgerond vierkant
function squircle(geo, n = 4) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 1e-5) continue;
    const c = Math.abs(x / r), s = Math.abs(z / r), k = 1 / Math.pow(c ** n + s ** n, 1 / n);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  geo.computeVertexNormals(); return geo;
}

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

const hex = (r, h) => cyl(r, r, h, 6);
export const BUILD = {
  koppeling() {
    const g = G();
    add(g, tor(0.6, 0.3, Math.PI / 2), M.brass, -0.6, -0.6, 0);
    add(g, hex(0.46, 0.4), M.brass, 0, -0.75, 0); add(g, hex(0.46, 0.4), M.brass, -0.75, 0, 0, 0, 0, Math.PI / 2);
    add(g, cyl(0.26, 0.26, 0.5), M.copper, 0, -1.1, 0); add(g, cyl(0.26, 0.26, 0.5), M.copper, -1.1, 0, 0, 0, 0, Math.PI / 2);
    add(g, tor(0.27, 0.05), M.copper, 0, -1.33, 0, Math.PI / 2); add(g, tor(0.27, 0.05), M.copper, -1.33, 0, 0, 0, Math.PI / 2);
    face(g, -0.08, -0.05, 0.3, 0.95);
    return g;
  },
  toiletrol() {
    const g = G();
    add(g, lathe([[0.26, -0.65], [0.86, -0.65], [0.92, -0.58], [0.92, 0.58], [0.86, 0.65], [0.26, 0.65], [0.26, -0.65]]), M.paper);
    add(g, lathe([[0.22, -0.66], [0.27, -0.66], [0.27, 0.66], [0.22, 0.66], [0.22, -0.66]]), M.card);
    add(g, rbox(0.06, 1.24, 0.9, 0.02), M.paper, 0.93, 0, 0.42, 0, 0.12);
    for (const y of [-0.45, 0.45]) add(g, tor(0.925, 0.012), M.grey, 0, y, 0, Math.PI / 2);
    face(g, 0, 0.12, 0.9, 1.15, { mouth: "open" });
    return g;
  },
  bolkraan() {
    const g = G();
    add(g, ball(0.55), M.nickel); add(g, cyl(0.42, 0.42, 1.5), M.nickel, 0, 0, 0, 0, 0, Math.PI / 2);
    for (const k of [-1, 1]) { add(g, hex(0.58, 0.45), M.nickel, k * 0.75, 0, 0, 0, 0, Math.PI / 2); add(g, cyl(0.36, 0.36, 0.02), M.dark, k * 0.98, 0, 0, 0, 0, Math.PI / 2); }
    add(g, cyl(0.16, 0.2, 0.4), M.brass, 0, 0.62, 0);
    add(g, rbox(1.7, 0.16, 0.4, 0.08), M.red, 0.55, 0.92, 0, 0, 0, 0.16); add(g, ball(0.26), M.red, 1.35, 1.05, 0, 0, 0, 0, 1.3, 0.6, 1);
    add(g, hex(0.17, 0.16), M.chrome, 0, 0.95, 0);
    face(g, 0, 0.08, 0.5, 1, { mouth: "smile" });
    return g;
  },
  handdouche() {
    const g = G();
    add(g, pipe([[0, -1.5, -0.1], [0, -0.6, -0.12], [0, 0.1, -0.2], [0, 0.7, -0.15]], 0.19), M.chrome);
    add(g, cyl(0.15, 0.15, 0.3), M.nickel, 0, -1.55, -0.1);
    add(g, lathe([[0, -0.32], [0.45, -0.28], [0.82, -0.05], [0.86, 0.08], [0.78, 0.16], [0, 0.16]]), M.chrome, 0, 0.75, 0, Math.PI / 2 - 0.12);
    add(g, cyl(0.7, 0.7, 0.06), M.teal, 0, 0.73, 0.16, Math.PI / 2 - 0.12);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; add(g, ball(0.045, 8, 6), M.white, Math.cos(a) * 0.58, 0.73 + Math.sin(a) * 0.58, 0.2 + Math.sin(a) * -0.07); }
    face(g, 0, 0.83, 0.2, 0.95, { mouth: "o", rx: -0.12 });
    return g;
  },
  pomp() {
    const g = G();
    add(g, cyl(0.62, 0.72, 0.75), M.red, 0, 0, -0.1, Math.PI / 2);
    add(g, rbox(1.5, 1.5, 0.6, 0.35), M.dark, 0, 0, -0.35);
    for (const k of [-1, 1]) { add(g, cyl(0.3, 0.3, 0.7), M.red, 0, k * 0.95, -0.35); add(g, cyl(0.46, 0.46, 0.22), M.red, 0, k * 1.25, -0.35); add(g, cyl(0.28, 0.28, 0.02), M.black, 0, k * 1.37, -0.35); }
    add(g, cyl(0.66, 0.66, 0.3), M.black, 0, 0, 0.35, Math.PI / 2);
    add(g, tor(0.56, 0.04, Math.PI * 1.3), M.led, 0, 0, 0.51, 0, 0, -0.45);
    add(g, tor(0.68, 0.05), M.red, 0, 0, 0.46);
    face(g, 0, 0.1, 0.5, 0.95, { mouth: "none" }); add(g, tor(0.14, 0.035, Math.PI), M.led, 0, -0.2, 0.52, 0, 0, Math.PI);
    return g;
  },
  kraan() {
    const g = G();
    add(g, cyl(0.62, 0.66, 0.14), M.chrome, 0, -1.2, 0); add(g, cyl(0.44, 0.46, 1.7), M.chrome, 0, -0.35, 0);
    add(g, cyl(0.47, 0.47, 0.62, 48), M.chrome, 0, 0.85, 0);
    for (let i = 0; i < 9; i++) add(g, tor(0.47, 0.025), M.nickel, 0, 0.6 + i * 0.062, 0, Math.PI / 2);
    add(g, cyl(0.05, 0.05, 0.6), M.chrome, 0, 1.4, -0.05, 0.15); add(g, ball(0.13), M.red, 0, 1.7, -0.1);
    add(g, pipe([[0.3, 0.05, 0], [0.9, 0.2, 0], [1.35, 0.12, 0], [1.5, -0.2, 0]], 0.17), M.chrome);
    add(g, ball(0.17), M.water, 1.52, -0.55, 0, 0, 0, 0, 0.8, 1.2, 0.8);
    face(g, 0, 0.12, 0.44, 0.95, { mouth: "smile" });
    return g;
  },
  expansievat() {
    const g = G();
    add(g, lathe([[0, -1.05], [0.5, -0.98], [0.86, -0.7], [0.95, -0.4], [0.95, 0.4], [0.86, 0.7], [0.5, 0.98], [0, 1.05]]), M.red);
    add(g, tor(0.955, 0.05), M.red, 0, 0.42, 0, Math.PI / 2); add(g, tor(0.955, 0.05), M.red, 0, -0.42, 0, Math.PI / 2);
    add(g, cyl(0.16, 0.16, 0.4), M.brass, 0, 1.15, 0); add(g, hex(0.24, 0.16), M.brass, 0, 1.12, 0);
    add(g, new THREE.CylinderGeometry(0.965, 0.965, 0.3, 24, 1, true, -0.7, 1.4), M.white, 0, -0.56, 0);
    face(g, 0, 0.16, 0.9, 1.25, { mouth: "grr", brow: 0.35 });
    return g;
  },
  wastafel() {
    const g = G();
    add(g, squircle(lathe([[0, -0.5], [0.62, -0.5], [0.8, -0.35], [1.02, 0.42], [1.02, 0.5], [0.93, 0.5], [0.72, -0.2], [0, -0.28]], 64)), M.white, 0, 0, 0, 0, 0, 0, 1.15, 1.15, 0.95);
    add(g, cyl(0.13, 0.13, 0.04), M.chrome, 0, -0.3, 0);
    add(g, squircle(cyl(0.82, 0.8, 0.03, 48)), M.water, 0, 0.3, 0, 0, 0, 0, 1.05, 1, 0.87);
    for (const [x, y, z, r] of [[-0.5, 0.42, 0.2, 0.24], [-0.15, 0.4, -0.2, 0.18], [0.5, 0.4, -0.1, 0.22], [0.25, 0.42, 0.25, 0.15]]) add(g, ball(r), M.white, x, y, z);
    face(g, 0, 0.02, 0.98, 1.1, { mouth: "open", rx: 0.18 });
    return g;
  },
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
  bad() {
    const g = G();
    add(g, squircle(lathe([[0, -0.6], [0.6, -0.6], [0.78, -0.45], [0.95, 0.4], [1.08, 0.46], [1.08, 0.56], [0.9, 0.56], [0.7, -0.3], [0, -0.42]], 72), 3), M.white, 0, 0, 0, 0, 0, 0, 1.7, 1.15, 1);
    add(g, squircle(cyl(0.86, 0.84, 0.04, 64), 3), M.water, 0, 0.46, 0, 0, 0, 0, 1.68, 1, 0.98);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { add(g, ball(0.2), M.gold, x * 1.15, -0.85, z * 0.5); add(g, cap(0.09, 0.25), M.gold, x * 1.08, -0.68, z * 0.48, 0, 0, x * 0.5); }
    for (let i = 0; i < 15; i++) add(g, ball(0.17 + (i % 4) * 0.055, 14, 10), M.white, -1.15 + (i % 8) * 0.33, 0.6 + (i % 3) * 0.07, i < 8 ? 0.35 : -0.3);
    const e = eend(); e.scale.setScalar(0.42); e.position.set(0.45, 0.85, 0.1); g.add(e);
    face(g, 0, 0.02, 1.02, 1.3, { mouth: "open", rx: 0.15 });
    return g;
  },
  goudenkraan() {
    const g = G();
    add(g, cyl(0.8, 0.9, 0.2), M.gold, 0, -1.3, 0); add(g, cyl(0.4, 0.5, 0.9), M.gold, 0, -0.8, 0); add(g, ball(0.62), M.gold, 0, -0.15, 0);
    add(g, pipe([[0.2, -0.1, 0], [0.8, 0.35, 0], [1.35, 0.3, 0], [1.55, -0.35, 0]], 0.26), M.gold); add(g, tor(0.27, 0.07), M.gold, 1.56, -0.38, 0, Math.PI / 2);
    add(g, cyl(0.13, 0.13, 0.6), M.gold, 0, 0.65, 0);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; add(g, cap(0.11, 0.7), M.gold, Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4, 0, -a, Math.PI / 2); add(g, ball(0.18), M.red, Math.cos(a) * 0.82, 1, Math.sin(a) * 0.82); }
    face(g, 0, -0.05, 0.55, 1.2, { mouth: "open" });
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
  radiator() {
    const g = G();
    for (const k of [-1, 1]) add(g, cap(0.12, 3), M.white, k * 0.85, 0, 0);
    for (let i = 0; i < 15; i++) if (i !== 5 && i !== 10) add(g, cyl(0.075, 0.075, 1.6, 12), M.white, 0, -1.45 + i * 0.2, 0.06, 0, 0, Math.PI / 2);
    add(g, cyl(0.1, 0.1, 0.3), M.chrome, -0.85, -1.75, 0); add(g, cyl(0.16, 0.16, 0.25), M.red, 0.85, -1.75, 0);
    add(g, rbox(1.3, 0.8, 0.12, 0.06), M.teal, 0, -0.75, 0.16); add(g, rbox(1.3, 0.12, 0.13, 0.04), M.white, 0, -1, 0.17);
    face(g, 0, 0.75, 0.16, 1.3, { mouth: "smile" });
    return g;
  },
  warmtepomp() {
    const g = G();
    add(g, rbox(2.3, 1.5, 0.85, 0.14), M.dark); add(g, rbox(2.1, 0.1, 0.7, 0.04), M.black, 0, -0.8, 0);
    add(g, cyl(0.6, 0.6, 0.05, 40), M.black, -0.4, 0, 0.42, Math.PI / 2);
    for (let i = 1; i < 5; i++) add(g, tor(0.13 * i, 0.018), M.grey, -0.4, 0, 0.47);
    for (let i = 0; i < 6; i++) add(g, rbox(0.5, 0.05, 0.05, 0.02), M.grey, 0.75, -0.6 + i * 0.12, 0.44);
    add(g, rbox(0.9, 0.8, 0.4, 0.1), M.white, 0.45, 1.15, 0); add(g, rbox(0.34, 0.2, 0.05, 0.04), M.black, 0.45, 1.05, 0.21); add(g, ball(0.035), M.led, 0.45, 1.05, 0.24);
    face(g, -0.4, 0.1, 0.47, 1.3, { mouth: "open" });
    return g;
  },
  sifon() {
    const g = G();
    add(g, lathe([[0, -1], [0.38, -0.95], [0.46, -0.75], [0.46, 0.15], [0.3, 0.3], [0.2, 0.35], [0, 0.35]]), M.chrome); add(g, tor(0.46, 0.06), M.chrome, 0, -0.35, 0, Math.PI / 2);
    add(g, cyl(0.18, 0.18, 0.7), M.chrome, 0, 0.6, 0); add(g, cyl(0.45, 0.3, 0.14), M.chrome, 0, 1, 0);
    add(g, cyl(0.17, 0.17, 1.2), M.chrome, 0.9, 0, 0, 0, 0, Math.PI / 2); add(g, cyl(0.42, 0.42, 0.08), M.chrome, 1.5, 0, 0, 0, 0, Math.PI / 2); add(g, hex(0.27, 0.22), M.chrome, 0.55, 0, 0, 0, 0, Math.PI / 2);
    face(g, 0, -0.1, 0.44, 0.95, { mouth: "o" });
    return g;
  },
  bedieningsplaat() {
    const g = G();
    add(g, rbox(2, 1.35, 0.2, 0.1), M.white); add(g, rbox(1.6, 0.95, 0.08, 0.05), M.grey, 0, 0, 0.09);
    add(g, rbox(1, 0.85, 0.14, 0.06), M.white, -0.27, 0, 0.12); add(g, rbox(0.48, 0.85, 0.14, 0.06), M.white, 0.51, 0, 0.12);
    face(g, -0.27, 0.12, 0.2, 0.95, { mouth: "smile" });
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
    b.userData.size = s.multiplyScalar(k);
    baked[id] = b;
  }
  const q = baked[id].clone(); q.userData = { size: baked[id].userData.size }; return q;
}
