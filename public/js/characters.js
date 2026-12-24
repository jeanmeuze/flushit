// Personages en decor: loodgieter, kalkmonsters, ratten, vetbergen, wc-borstelbomen.
import * as THREE from "three";
import { M, G, add, mat, ball, cyl, cap, tor, rbox, lathe, pipe, face, bake } from "./models.js";

export function lump(r, amp, detail = 4, seed = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 4.1 + seed) * Math.sin(v.y * 3.7 + seed * 2) * Math.sin(v.z * 4.3 + seed * 3) + 0.5 * Math.sin(v.x * 9 + v.y * 7 + seed);
    v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
const KALK = mat(0xd9e4dc, { roughness: 0.85, flatShading: true });
const KRIST = mat(0xf7fffb, { roughness: 0.2, flatShading: true, clearcoat: 0.6 });
const VET = mat(0xf2c04a, { roughness: 0.12, clearcoat: 1 });
const VET2 = mat(0xffdf8f, { roughness: 0.1, clearcoat: 1 });

const memo = {};
const once = (k, f) => { memo[k] ??= bake(f()); return memo[k].clone(); };

export const kalkie = (king) => once("kalkie" + !!king, () => {
  const g = G();
  add(g, lump(1, 0.13, 3, king ? 2 : 1), KALK);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, u = 0.95 - i * 0.11, r = Math.sqrt(1 - u * u), d = new THREE.Vector3(Math.cos(a) * r, u, Math.sin(a) * r);
    if (d.z > 0.45 && d.y < 0.6) continue;
    const c = add(g, new THREE.ConeGeometry(0.17, 0.42 + (i % 3) * 0.14, 5), KRIST, d.x * 1.02, d.y * 1.02, d.z * 1.02);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  }
  face(g, 0, 0.18, 0.95, 1.4, { mouth: "grr", brow: 0.45, rx: -0.05 });
  for (const k of [-1, 1]) { add(g, ball(0.2), KALK, k * 1.05, -0.35, 0.35); add(g, ball(0.24), KALK, k * 0.45, -0.98, 0.25, 0, 0, 0, 1, 0.6, 1.3); }
  if (king) {
    add(g, cyl(0.62, 0.55, 0.3, 24), M.gold, 0, 1.15, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(g, new THREE.ConeGeometry(0.16, 0.45, 4), M.gold, Math.cos(a) * 0.55, 1.45, Math.sin(a) * 0.55); add(g, ball(0.09), M.red, Math.cos(a) * 0.55, 1.7, Math.sin(a) * 0.55); }
  }
  return g;
});

export const vetberg = () => once("vet", () => {
  const g = G();
  add(g, lump(1, 0.1, 8, 3), VET, 0, 0, 0, 0, 0, 0, 1.15, 1, 0.95);
  for (const [x, y, z, r] of [[0.8, -0.35, 0.3, 0.5], [-0.85, -0.4, 0.2, 0.55], [0.4, 0.75, 0, 0.42], [-0.45, 0.68, 0.1, 0.36], [0.1, -0.6, 0.6, 0.5]]) add(g, lump(r, 0.06, 6, x * 9), VET2, x, y, z);
  add(g, cap(0.09, 0.5), M.white, 0.95, 0.35, 0.3, 0, 0, 1); add(g, ball(0.13), M.white, 1.2, 0.5, 0.3); add(g, rbox(0.5, 0.06, 0.35, 0.03), M.paper, -0.7, 0.85, 0.35, 0.3, 0, 0.4);
  face(g, 0, 0.12, 0.98, 1.6, { mouth: "open", brow: 0.4 });
  return g;
});

const RAT = mat(0x7d7f97, { roughness: 0.7 });
export const rat = () => once("rat", () => {
  const g = G();
  add(g, ball(0.7), RAT, 0, 0, -0.3, 0, 0, 0, 0.85, 0.75, 1.15); add(g, ball(0.48), RAT, 0, 0.2, 0.6, 0, 0, 0, 1, 0.9, 1.15); add(g, ball(0.13), M.tongue, 0, 0.15, 1.17);
  for (const k of [-1, 1]) { add(g, ball(0.28), RAT, k * 0.42, 0.62, 0.4, 0, 0, 0, 1, 1, 0.35); add(g, ball(0.19), M.tongue, k * 0.42, 0.62, 0.47, 0, 0, 0, 1, 1, 0.35); add(g, tor(0.21, 0.06), M.red, k * 0.22, 0.38, 0.98); add(g, ball(0.18), M.glint, k * 0.22, 0.38, 0.93); add(g, ball(0.1), M.black, k * 0.2, 0.38, 1.07); add(g, ball(0.17), M.tongue, k * 0.4, -0.5, 0.3, 0, 0, 0, 1, 0.5, 1.4); }
  add(g, pipe([[0, 0, -1], [0.4, 0.2, -1.5], [-0.1, 0.5, -1.9], [0.25, 0.9, -2.1]], 0.08), M.tongue);
  add(g, pipe([[0.4, 0, 1], [0.62, 0.2, 0.9], [0.62, 1.2, 0.7]], 0.07), M.orange);
  add(g, rbox(0.12, 0.07, 0.03, 0.01), M.white, 0, -0.02, 1.08);
  return g;
});

// De held: snor, pet en veel te veel zelfvertrouwen. Zit of staat.
export const loodgieter = (sit) => once("held" + !!sit, () => {
  const g = G(), snor = mat(0xb5502a, { roughness: 0.8 });
  add(g, lathe([[0, -0.55], [0.5, -0.5], [0.62, -0.1], [0.55, 0.3], [0.35, 0.6], [0, 0.65]]), M.yellow, 0, 0, 0);
  add(g, lathe([[0, -0.58], [0.53, -0.53], [0.65, -0.1], [0.6, 0.12]]), M.navy); add(g, rbox(0.62, 0.5, 0.2, 0.08), M.navy, 0, 0.2, 0.47, -0.25);
  for (const k of [-1, 1]) {
    add(g, rbox(0.13, 0.75, 0.08, 0.03), M.navy, k * 0.3, 0.38, 0.32, -0.5, 0, k * 0.1); add(g, ball(0.07), M.gold, k * 0.25, 0.38, 0.52);
    add(g, cap(0.15, 0.45), M.yellow, k * 0.68, 0.12, 0.2, -0.9, 0, k * 0.4); add(g, ball(0.2), M.white, k * 0.72, -0.08, 0.52);
    if (sit) { add(g, cap(0.2, 0.5), M.navy, k * 0.3, -0.45, 0.5, Math.PI / 2); add(g, cap(0.18, 0.4), M.navy, k * 0.3, -0.8, 0.88); add(g, ball(0.24), M.rubber, k * 0.3, -1.15, 1, 0, 0, 0, 1, 0.75, 1.5); }
    else { add(g, cap(0.2, 0.4), M.navy, k * 0.26, -0.8, 0); add(g, ball(0.25), M.rubber, k * 0.27, -1.18, 0.1, 0, 0, 0, 1, 0.7, 1.4); }
  }
  add(g, ball(0.55), M.skin, 0, 1.05, 0.05); for (const k of [-1, 1]) add(g, ball(0.14), M.skin, k * 0.55, 1, 0);
  add(g, ball(0.18), M.skin, 0, 0.98, 0.62); for (const k of [-1, 1]) add(g, cap(0.12, 0.24), snor, k * 0.19, 0.8, 0.52, 0, 0, Math.PI / 2 - k * 0.45);
  face(g, 0, 1.2, 0.47, 0.72, { mouth: "none", gap: 0.24 });
  add(g, new THREE.SphereGeometry(0.59, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.blue, 0, 1.25, 0.02); add(g, cyl(0.42, 0.44, 0.07), M.blue, 0, 1.3, 0.48, 0.18, 0, 0, 1, 1, 0.8); add(g, ball(0.09), M.white, 0, 1.84, 0);
  add(g, cyl(0.17, 0.17, 0.05), M.white, 0, 1.55, 0.5, Math.PI / 2 - 0.5); add(g, ball(0.09), M.water, 0, 1.56, 0.53);
  return g;
});

export const borstelboom = (i = 0) => once("boom" + i, () => {
  const g = G(), c = [M.green, mat(0x37b26c, { roughness: 0.7 }), mat(0xff8fb4, { roughness: 0.7 })][i % 3];
  add(g, cyl(0.12, 0.16, 1.4, 12), M.white, 0, 0.7, 0);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + r * 0.35, w = [0.35, 0.55, 0.6, 0.5, 0.28][r]; add(g, cap(0.12, w * 0.9), c, Math.cos(a) * w * 0.6, 1.3 + r * 0.28, Math.sin(a) * w * 0.6, 0, -a, Math.PI / 2 - 0.25); }
  add(g, ball(0.4), c, 0, 1.85, 0, 0, 0, 0, 1, 1.5, 1);
  return g;
});

export const wolk = (i = 0) => once("wolk" + i, () => {
  const g = G(), m = mat(0xffffff, { roughness: 1, emissive: 0xbfd8ea, emissiveIntensity: 0.35 });
  for (let k = 0; k < 7; k++) add(g, ball(0.8 + ((k * 7 + i * 3) % 5) * 0.16), m, (k - 3) * 0.75, Math.sin(k * 1.9 + i) * 0.25, Math.cos(k * 2.3) * 0.5, 0, 0, 0, 1, 0.75, 1);
  return g;
});
