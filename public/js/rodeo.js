// Riool Rodeo: 360 graden rond in een buis op een vliegende wc.
import { bend, buildTunnel, ZONES, RADIUS } from "./rodeo-tunnel.js"; // eerst: past de shaders aan
import * as THREE from "three";
import { createStage, Particles, rand, pick, clamp, damp } from "./core.js";
import { M, G, add, product, tor, cyl, ball, bake, mat, rbox } from "./models.js";
import { loodgieter, rat, vetberg } from "./characters.js";
import { bubble, bubbleTime, bubbleBend } from "./bubble.js";
import { PRODUCTS } from "./products.js";
import { productIcons } from "./icons.js";
import { $, esc, num, overlay, toast, mission, popText, sfx, music, endScreen, scoreboard, boardHtml } from "./ui.js";
import { askName, currentName } from "./player.js";

const stage = createStage($("#wrap"), { fov: 68, minH: 52, bloom: 0.42, threshold: 1.05, radius: 0.5, shadows: false, vig: 0.4, env: 0.38, far: 260 });
const { scene, camera } = stage; stage.finish.uniforms.aberr.value = 0.02;
const world = G(); scene.add(world, new THREE.HemisphereLight(0xffffff, 0x5a6a9a, 0.75));
const key = new THREE.DirectionalLight(0xfff0dd, 1.25); key.position.set(-5, 7, 4); scene.add(key);
const tunnel = buildTunnel(world, scene), RHO = 5.05;
const parts = new Particles(scene, 420, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial()); parts.mesh.material.toneMapped = false;

// ---------- held op wc ----------
const hero = G(), body = G(); scene.add(hero); hero.add(body);
const wc = product("toilet"); wc.scale.setScalar(1.15); wc.rotation.y = Math.PI; const man = loodgieter(true); man.scale.setScalar(0.62); man.rotation.y = Math.PI; man.position.set(0, 0.62, -0.12); body.add(wc, man);
const shield = bubble("eend", 0).userData.skin; shield.position.y = 0.35; body.add(shield);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.4, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
const SEG = 16, tail = new THREE.PlaneGeometry(1, 1, 1, SEG), paper = new THREE.Mesh(tail, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, emissive: 0x333333 })); paper.frustumCulled = false; body.add(paper);

// snelheidsstrepen
const N = 70, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }), N); streaks.frustumCulled = false; world.add(streaks);
const sp = Array.from({ length: N }, () => ({ a: rand(6.28), r: rand(2.6, 5.6), z: rand(-130, 6) })), o3 = new THREE.Object3D();

// ---------- prototypes ----------
const glowC = (r, gg, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, gg, b) });
const dropGeo = (() => { const g = new THREE.SphereGeometry(0.36, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const y = p.getY(i) / 0.36; p.setY(i, p.getY(i) * (1 + y * 0.9)); p.setX(i, p.getX(i) * (1 - y * 0.35)); p.setZ(i, p.getZ(i) * (1 - y * 0.35)); } g.computeVertexNormals(); return g; })();
const dropMat = mat(0x3fd4ff, { roughness: 0.05, clearcoat: 1, emissive: 0x18a6ff, emissiveIntensity: 0.9 });
const GAP = 1.25;
const gate = (() => {
  const g = G(), red = glowC(2.6, 0.35, 0.2); add(g, tor(5.7, 0.22, Math.PI * 2, 72), M.chrome); add(g, tor(1.5, 0.2, Math.PI * 2, 40), M.chrome); add(g, tor(3.6, 0.1, Math.PI * 2 - GAP, 60), red, 0, 0, 0, 0, 0, -Math.PI / 2 + GAP / 2);
  const n = 17; for (let i = 0; i <= n; i++) { const a = GAP / 2 + ((Math.PI * 2 - GAP) * i) / n; add(g, cyl(0.13, 0.13, 4.2, 12), i === 0 || i === n ? red : M.copper, Math.sin(a) * 3.6, -Math.cos(a) * 3.6, 0, 0, 0, a); } return bake(g);
})();
const low = (() => { const g = G(); add(g, tor(5.55, 0.42, Math.PI * 2, 80), M.copper); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; add(g, cyl(0.52, 0.52, 0.7, 20), i % 2 ? M.yellow : M.black, Math.sin(a) * 5.55, -Math.cos(a) * 5.55, 0, 0, 0, a + Math.PI / 2); } add(g, tor(5.1, 0.05, Math.PI * 2, 80), glowC(2.4, 1.6, 0.2), 0, 0, 0.3); return bake(g); })();

const icons = productIcons(Object.keys(PRODUCTS));

// ---------- toestand ----------
const g = { on: false, d: 0, sp: 26, a: 0, va: 0, cam: 0, h: 0, vh: 0, score: 0, lives: 3, tank: 0, turbo: 0, magnet: 0, shield: 0, safe: 0, objs: [], next: 60, zone: 0, order: null, streak: 0, crash: 0 };
window.__game = g;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function spawn(kind, d, a, extra = {}) {
  let m, rho = RHO;
  if (kind === "drop") m = new THREE.Mesh(dropGeo, dropMat);
  else if (kind === "vet") { m = vetberg(); m.scale.setScalar(1.45); rho = 4.7; }
  else if (kind === "rat") { m = rat(); m.scale.setScalar(1.05); rho = 5.2; }
  else if (kind === "gate") { m = gate.clone(); rho = 0; } else if (kind === "low") { m = low.clone(); rho = 0; }
  else { m = bubble(kind === "order" ? extra.id : { eend: "eend", magneet: "ontstopper", boost: "boiler" }[kind], rand(6), kind === "order" ? 0.95 : 0.8); m.scale.setScalar(kind === "order" ? 1.9 : 1.25); rho = 4.1; }
  world.add(m); g.objs.push({ kind, d, a, rho, m, w: 0, ph: rand(6), ...extra });
}
function pattern() {
  const d = g.next, lvl = Math.min(1, g.d / 2600), r = Math.random(), a = g.a + rand(-1.6, 1.6);
  if (g.nextOrder < d) {
    const ids = Object.keys(PRODUCTS).sort(() => Math.random() - 0.5).slice(0, 3), id = pick(ids), a0 = rand(6.28); g.order = { id, d: d + 45 };
    ids.forEach((q, i) => spawn("order", d + 45, a0 + (i * Math.PI * 2) / 3, { id: q, right: q === id })); mission(icons[id], `Pak ${PRODUCTS[id].the} ${PRODUCTS[id].name.toLowerCase()}!`); sfx.merge(6); g.nextOrder = d + 420; g.next += 85; return;
  }
  if (r < 0.2) { const w = rand(-0.14, 0.14); for (let i = 0; i < 12; i++) spawn("drop", d + i * 3.4, a + w * i); g.next += 48; }
  else if (r < 0.42) { const n = 1 + Math.floor(rand(1 + lvl * 3)); for (let i = 0; i < n; i++) spawn("vet", d, a + (i * Math.PI * 2) / Math.max(3, n + 0.6)); for (let i = 0; i < 5; i++) spawn("drop", d - 8 + i * 4, a + Math.PI / Math.max(3, n + 0.6)); g.next += 34; }
  else if (r < 0.6) { const n = 2 + Math.floor(rand(1 + lvl * 3)); for (let i = 0; i < n; i++) spawn("rat", d + i * 7, a + rand(-0.8, 0.8), { w: rand(-0.7, 0.7) * (0.6 + lvl) }); g.next += 26 + n * 7; }
  else if (r < 0.78) { const w = lvl > 0.25 ? rand(-0.5, 0.5) * lvl * 1.5 : 0; spawn("gate", d, a, { w }); if (!w) for (let i = 0; i < 6; i++) spawn("drop", d - 10 + i * 4, a); g.next += 44; }
  else if (r < 0.92) { spawn("low", d, 0); for (let i = 0; i < 5; i++) spawn("drop", d - 7 + i * 3.5, a, { up: Math.sin(((i + 0.5) / 5) * Math.PI) * 2.3 }); g.next += 34; }
  else { spawn(pick(["eend", "magneet", "boost"]), d, a); g.next += 26; }
  g.next += g.sp * 0.12;
}
function clear() { g.objs.forEach((o) => world.remove(o.m)); g.objs = []; }
function start() {
  clear(); Object.assign(g, { on: true, d: 0, sp: 27, a: 0, va: 0, h: 0, vh: 0, score: 0, lives: 3, tank: 0, turbo: 0, magnet: 0, shield: 0, safe: 1, next: 70, nextOrder: 260, zone: 0, order: null, streak: 0, crash: 0 });
  hero.visible = shadow.visible = true; $("#retry").hidden = false; overlay(); mission(); hud(); toast(ZONES[0].name);
}
function hud() {
  $("#score").textContent = num(g.score); $("#dist").textContent = num(g.d) + " m"; $("#lives").textContent = g.lives; $("#fill").style.width = (g.turbo > 0 ? (g.turbo / 4) * 100 : (g.tank / 25) * 100) + "%"; $("#flush").disabled = g.tank < 25 || g.turbo > 0;
  $("#order").hidden = !g.order; if (g.order && $("#orderName").textContent !== PRODUCTS[g.order.id].name) { $("#orderName").textContent = PRODUCTS[g.order.id].name; $("#orderIcon").src = icons[g.order.id]; }
}
const at = (o) => o.m.getWorldPosition(new THREE.Vector3());
const boost = () => { if (!g.on || g.tank < 25 || g.turbo > 0) return; g.tank = 0; turbo(); };
function turbo() { g.turbo = 4; sfx.boost(); sfx.flush(); toast("DOORSPOELEN!", 1300); stage.shake = 0.3; }
const jump = () => { if (g.on && g.h < 0.15) { g.vh = 12.5; sfx.jump(); body.scale.set(0.8, 1.3, 0.8); parts.burst(hero.position, 14, [0x7fe3ff, 0xffffff], { speed: 4, size: 0.1, life: 0.5 }); } };
function smash(o, pts) { const p = at(o); parts.burst(p, 40, o.kind === "vet" ? [0xffd34d, 0xffb020, 0xffffff] : [0xff7a3d, 0xffffff, 0x7fe3ff], { speed: 14, size: 0.24, life: 0.9 }); popText(stage, p, "+" + pts, "big"); g.score += pts; sfx.crack(); sfx.thud(1); stage.shake = 0.25; }
function hurt(o) {
  if (g.turbo > 0) { smash(o, 250); return true; } if (g.safe > 0) return false;
  if (g.shield > 0) { g.shield = 0; g.safe = 1.2; sfx.quack(); toast("Kwak! Gered.", 1000); smash(o, 50); return true; }
  g.lives--; g.safe = 1.7; g.streak = 0; stage.shake = 0.7; g.sp *= 0.72; sfx.hurt(); parts.burst(hero.position, 60, [0xffffff, 0x7fe3ff, 0xff6040], { speed: 10, size: 0.2, life: 1 }); toast(pick({ vet: ["Vettig!", "Vastgeplakt!"], rat: ["Gebeten!", "Ratjetoe!"], gate: ["Op het rooster!"], low: ["Springen!", "Au, koper!"] }[o.kind]), 1100);
  if (g.lives <= 0) { g.on = false; g.crash = 1; sfx.lose(); g.order = null; mission(); const d = g.d, s = g.score; setTimeout(() => g.on ? scoreboard(s).catch(() => {}) : endScreen({ title: "Doorgetrokken!", text: `Je haalde ${num(d)} meter, tot in zone “${ZONES[g.zone % 5].name}”.`, score: s, again: start }), 1500); }
  hud(); return true;
}
function meet(o) {
  const da = Math.abs(wrap(g.a - o.a)), side = da * RHO;
  if (o.kind === "drop") { if (side < 1.35 && Math.abs(g.h - (o.up || 0)) < 1.6) { g.streak++; g.score += 10; if (g.turbo <= 0) g.tank = Math.min(25, g.tank + 1); sfx.coin(g.streak); parts.burst(at(o), 6, [0x7fe3ff, 0xffffff], { speed: 4, size: 0.09, life: 0.4 }); hud(); return true; } return false; }
  if (o.kind === "vet") return side < 1.95 && g.h < 2.3 && hurt(o);
  if (o.kind === "rat") return side < 1.3 && g.h < 1.15 && hurt(o);
  if (o.kind === "gate") return da > GAP / 2 - 0.1 && hurt(o);
  if (o.kind === "low") return g.h < 0.75 && hurt(o);
  if (side > 1.9 || g.h > 2.8) return false;
  const p = at(o); parts.burst(p, 26, [0xffe14a, 0xffffff, 0xff8ac8], { speed: 7, size: 0.15, life: 0.7 });
  if (o.kind === "order") { if (o.right) { g.score += 1000; sfx.win(); popText(stage, p, "+1.000", "big"); toast("GELEVERD!", 1100); } else { g.score = Math.max(0, g.score - 250); sfx.hurt(); popText(stage, p, "-250", "big bad"); toast("RETOUR AFZENDER!", 1200); } g.order = null; }
  if (o.kind === "eend") { g.shield = 1; sfx.quack(); toast("Badeend-schild!", 1100); }
  if (o.kind === "magneet") { g.magnet = 9; sfx.plop(0.6); toast("Plopmagneet!", 1100); }
  if (o.kind === "boost") turbo(); hud(); return true;
}

// ---------- bediening ----------
const keys = {}, cv = stage.renderer.domElement; let ptr = null;
addEventListener("keydown", (e) => { if (e.target.closest?.("input, button")) return; keys[e.code] = 1; if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (["Space", "ArrowUp", "KeyW", "KeyZ"].includes(e.code)) jump(); if (["ShiftLeft", "ShiftRight", "Enter", "ArrowDown"].includes(e.code)) boost(); });
addEventListener("keyup", (e) => { keys[e.code] = 0; });
cv.addEventListener("pointerdown", (e) => { ptr = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", (e) => { if (!ptr) return; g.va += ((e.clientX - ptr.x) / Math.min(520, cv.clientWidth)) * 34; ptr.x = e.clientX; if (ptr.sy - e.clientY > 45 && !ptr.j) { ptr.j = 1; jump(); } });
cv.addEventListener("pointerup", (e) => { if (ptr && !ptr.j && performance.now() - ptr.t < 230 && Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) < 12) jump(); ptr = null; });
cv.addEventListener("pointercancel", () => { ptr = null; });
$("#flush").onclick = (e) => { e.currentTarget.blur(); boost(); }; $("#retry").onclick = (e) => { e.currentTarget.blur(); start(); };

// ---------- lus ----------
let tt = 0, hudT = 0;
stage.update = (dt) => {
  tt += dt; bubbleTime.value = tt; const demo = !g.on && !g.crash;
  if (g.on) g.sp = Math.min(64, g.sp + dt * (g.sp < 30 ? 2.5 : 0.55)); else g.sp = damp(g.sp, g.crash ? 4 : 24, 1.5, dt);
  const v = g.sp * (g.turbo > 0 ? 2 : 1); g.d += v * dt; g.turbo = Math.max(0, g.turbo - dt); g.magnet = Math.max(0, g.magnet - dt); g.safe = Math.max(0, g.safe - dt);
  if (g.on) {
    g.score += v * dt * (g.turbo > 0 ? 2 : 1); const dir = (keys.ArrowRight || keys.KeyD || 0) - (keys.ArrowLeft || keys.KeyA || keys.KeyQ || 0); g.va += dir * 17 * dt;
    while (g.next < g.d + 150) pattern();
    const z = Math.floor(g.d / 600); if (z !== g.zone) { g.zone = z; toast(ZONES[z % 5].name, 1700); sfx.win(); }
    if (g.order && g.order.d < g.d - 3) g.order = null;
  }
  g.va *= Math.exp(-5.2 * dt); g.a += g.va * dt; if (demo) g.a = Math.sin(tt * 0.6) * 0.8;
  g.vh -= 27 * dt; g.h += g.vh * dt; if (g.h <= 0) { if (g.vh < -5) body.scale.set(1.3, 0.7, 1.3); g.h = 0; g.vh = 0; }
  g.cam += (g.a - g.cam) * (1 - Math.exp(-6.5 * dt)); world.rotation.z = -g.cam;

  for (const o of [...g.objs]) {
    const z = -(o.d - g.d); o.a += (o.w || 0) * dt; let rho = o.rho - (o.up || 0);
    if (g.magnet > 0 && o.kind === "drop" && z > -26 && z < 2) { o.a += wrap(g.a - o.a) * Math.min(1, dt * 7); o.up = damp(o.up || 0, g.h, 7, dt); }
    if (o.kind === "rat") { rho += Math.abs(Math.sin(tt * 9 + o.ph)) * -0.25; o.m.rotation.set(0, o.w * 0.9, o.a + Math.sin(tt * 14 + o.ph) * 0.09, "ZYX"); }
    else if (o.kind === "vet") { const q = Math.sin(tt * 4 + o.ph) * 0.07; o.m.scale.set(1.45 + q, 1.45 - q, 1.45); o.m.rotation.z = o.a; }
    else if (o.kind === "order") { o.m.rotation.z = g.cam; o.m.userData.model.rotation.y = Math.sin(tt * 2 + o.ph) * 0.3; } // altijd rechtop in beeld
    else { o.m.rotation.z = o.a; if (o.m.userData.model) o.m.userData.model.rotation.y = Math.sin(tt * 2 + o.ph) * 0.6; else if (o.kind === "drop") o.m.rotation.y = tt * 3; }
    o.m.position.set(Math.sin(o.a) * rho, -Math.cos(o.a) * rho, z);
    if (g.on && !o.met && z > -0.9) { o.met = z > 0.9; if (meet(o)) { if (o.kind === "gate" || o.kind === "low") o.met = true; if (!("gate low".includes(o.kind)) || g.turbo > 0) { world.remove(o.m); g.objs.splice(g.objs.indexOf(o), 1); continue; } } }
    if (z > 12) { world.remove(o.m); g.objs.splice(g.objs.indexOf(o), 1); }
  }

  // held
  const ra = g.a - g.cam, rr = RHO - g.h - 0.15; hero.position.set(Math.sin(ra) * rr, -Math.cos(ra) * rr, 0); hero.rotation.z = ra;
  if (g.crash) { g.crash += dt; body.rotation.x += dt * 9; body.rotation.z += dt * 5; body.position.y = Math.min(3, g.crash * 1.5); if (g.on) g.crash = 0; } else { body.position.y = Math.sin(tt * 7) * 0.06; body.rotation.set(damp(body.rotation.x, g.h > 0.1 ? 0.35 : 0.04, 8, dt) % 6.28, damp(body.rotation.y, clamp(-g.va * 0.12, -0.6, 0.6), 9, dt), damp(body.rotation.z, clamp(-g.va * 0.14, -0.7, 0.7), 9, dt) % 6.28); }
  for (const k of ["x", "y", "z"]) body.scale[k] = damp(body.scale[k], 1, 9, dt);
  body.visible = !(g.safe > 0 && g.on && g.d > 40 && Math.sin(tt * 38) > 0.2); shield.visible = g.shield > 0 || g.turbo > 0; shield.material.uniforms.boost.value = g.turbo > 0 ? 1.8 : 1.15; shield.material.uniforms.hue.value = tt * (g.turbo > 0 ? 6 : 1); shield.scale.setScalar(1.65 + Math.sin(tt * 9) * 0.04);
  man.rotation.x = Math.sin(tt * 11) * 0.05; man.position.y = 0.62 + Math.abs(Math.sin(tt * 5.5)) * 0.05;
  shadow.position.set(Math.sin(ra) * 5.85, -Math.cos(ra) * 5.85, 0); shadow.rotation.set(-Math.PI / 2, ra, 0); shadow.scale.setScalar(1.2 - g.h * 0.2); shadow.material.opacity = 0.42 - g.h * 0.09;
  const p = tail.attributes.position; for (let i = 0; i <= SEG; i++) { const f = i / SEG, x = 0.45 + f * 0.9 - g.va * f * 0.35 + Math.sin(tt * 13 - f * 9) * 0.22 * f, y = 0.95 + f * 0.55 + Math.sin(tt * 10 - f * 7) * 0.3 * f, z = 0.1 + f * 3.2; p.setXYZ(i * 2, x, y + 0.13, z); p.setXYZ(i * 2 + 1, x + 0.1, y - 0.13, z); } p.needsUpdate = true; tail.computeVertexNormals();
  const jets = g.turbo > 0 ? 5 : 1; for (let i = 0; i < jets; i++) parts.add(hero.position.x + rand(-0.35, 0.35), hero.position.y - 0.65 + rand(-0.15, 0.15), 1, rand(-1, 1) * jets * 0.6, rand(-0.5, 1.5), v * 0.35, rand(0.07, 0.17), 0.4, g.turbo > 0 ? pick([0xff5fc0, 0x35e6ff, 0xffffff]) : pick([0x7fe3ff, 0xffffff]), -4);
  sp.forEach((s, i) => { s.z += v * dt * 1.5; if (s.z > 8) { s.z = rand(-150, -110); s.a = rand(6.28); } o3.position.set(Math.sin(s.a) * s.r, Math.cos(s.a) * s.r, s.z); o3.scale.set(1, 1, v * 0.07); o3.updateMatrix(); streaks.setMatrixAt(i, o3.matrix); }); streaks.instanceMatrix.needsUpdate = true;
  parts.update(dt);

  bend.x = damp(bend.x, Math.sin(g.d * 0.0043) * 0.0036 + Math.sin(g.d * 0.0017) * 0.0016, 2, dt); bend.y = damp(bend.y, Math.sin(g.d * 0.0031 + 1) * 0.0034, 2, dt);
  bubbleBend.x = bend.x; bubbleBend.y = bend.y; tunnel.u.t.value = tt; tunnel.u.dist.value = g.d; tunnel.u.turbo.value = damp(tunnel.u.turbo.value, g.turbo > 0 ? 1 : 0, 5, dt); tunnel.update(dt, g.zone);
  stage.finish.uniforms.aberr.value = damp(stage.finish.uniforms.aberr.value, g.turbo > 0 ? 0.14 : 0.02, 4, dt);
  const wide = camera.aspect > 1; camera.position.set(hero.position.x * 0.35, -1.2 + g.h * 0.25, (wide ? 6.4 : 7.4) + (g.turbo > 0 ? 1.4 : 0)); camera.lookAt(hero.position.x * 0.15, -2.1 + g.h * 0.1, -12); camera.rotation.z += -g.va * 0.025;
  hudT -= dt; if (hudT < 0 && g.on) { hudT = 0.12; hud(); }
};
music({ bpm: 142, root: 73.4, type: "sawtooth", bass: [0, 0, 12, 0, 0, 12, 0, 10, 3, 3, 15, 3, 5, 17, 5, 7], lead: [24, null, 19, null, 22, null, 24, 27, null, 24, null, 22, 19, null, 17, null, 24, null, 19, null, 22, null, 29, 27, null, 24, null, 31, 29, null, 27, null] });
stage.start();

// ---------- startscherm ----------
async function intro(name) {
  overlay(`<h1>Riool Rodeo</h1><p>${name ? `Dag <b>${esc(name)}</b>! ` : ""}Je wc is op hol geslagen. Draai de hele buis rond, spring over ratten en koper, en ontwijk de vetbergen.</p>
    <ul><li><b>Sturen:</b> sleep links of rechts, of gebruik de pijltjes.</li><li><b>Springen:</b> tik, veeg omhoog of druk op spatie.</li><li><b>Doorspoelen:</b> verzamel 25 druppels en knal overal door.</li><li><b>Bestelling:</b> pak wat in beeld verschijnt: kraan, wc, bad, douche of radiator.</li></ul>
    <div class="row"><button class="big" id="go">Doortrekken</button>${name ? '<button class="ghost" id="rename">Naam wijzigen</button>' : ""}</div>
    <h2>Topscores</h2><div id="board"><p class="vm-muted">Laden…</p></div>`);
  $("#go").onclick = start;
  if (name) $("#rename").onclick = async () => intro(await askName(name));
  const board = $("#board");
  try { board.innerHTML = boardHtml(await scoreboard()); }
  catch { board.innerHTML = '<p class="vm-muted">De topscores zijn even niet bereikbaar. Spelen kan wel, maar je score wordt dan niet bewaard.</p>'; }
}
let name = null, online = true;
try { name = await currentName(); } catch { online = false; }
if (online && !name) name = await askName();
intro(name);
