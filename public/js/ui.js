// HUD, meldingen, eindscherm met scorebord, en geluid (alles gesynthetiseerd, geen bestanden).
import { api } from "./player.js";

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const num = (n) => Math.round(n).toLocaleString("nl-BE");

export function overlay(html) {
  const o = $("#overlay");
  if (!html) { o.classList.remove("on"); return; }
  o.innerHTML = `<div class="panel">${html}</div>`;
  o.classList.add("on");
}

let toastT;
export function toast(text, ms = 1500) {
  const t = $("#toast");
  t.textContent = text; t.classList.remove("on"); void t.offsetWidth; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms);
}

// Opdracht die even door het midden van het beeld glijdt; blokkeert geen bediening.
export function mission(icon, text) {
  const m = $("#mission"); m.classList.remove("on"); if (!text) return;
  $("img", m).src = icon; $("b", m).textContent = text; void m.offsetWidth; m.classList.add("on");
}

// Zwevende tekst op een 3D-positie
export function popText(stage, pos, text, cls = "") {
  const v = pos.clone().project(stage.camera);
  if (v.z > 1) return;
  const e = document.createElement("div");
  e.className = "pop " + cls; e.textContent = text;
  e.style.left = (v.x * 0.5 + 0.5) * 100 + "%"; e.style.top = (-v.y * 0.5 + 0.5) * 100 + "%";
  stage.host.append(e); setTimeout(() => e.remove(), 1100);
}

// Vinger als hoofdbediening = mobiel (gsm, tablet); muis of trackpad = PC, ook een laptop met touchscreen.
const platform = matchMedia("(pointer: coarse)").matches ? "mobile" : "pc";

export async function scoreboard(score) {
  const s = Math.max(0, Math.round(score));
  if (score !== undefined && s > 0) await api("/api/scores", { score: s, platform });
  return api("/api/scores");
}

// Het bord van je eigen toestel staat eerst.
export function boardHtml(boards) {
  const order = platform === "pc" ? ["pc", "mobile"] : ["mobile", "pc"];
  return `<div class="boards">${order.map((p) => `<section><h3>${{ pc: "PC", mobile: "Mobiel" }[p]}</h3>${listHtml(boards[p])}</section>`).join("")}</div>`;
}
function listHtml(rows) {
  if (!rows.length) return `<p class="vm-muted">Nog geen scores op dit bord.</p>`;
  return `<ol class="board">${rows.map((r) => `<li class="${r.me ? "me" : ""}"><span>${esc(r.name)}</span><b>${num(r.score)}</b></li>`).join("")}</ol>`;
}

export async function endScreen({ title, text, score, again }) {
  overlay(`<h1>${title}</h1><p>${text}</p><div class="bigscore">${num(score)}</div>
    <div class="row"><button class="big" id="again">Nog eens</button></div>
    <div id="board"><p class="vm-muted">Score bewaren…</p></div>`);
  $("#again").onclick = () => { overlay(); again(); };
  try { const boards = await scoreboard(score); const b = $("#board"); if (b) b.innerHTML = boardHtml(boards); }
  catch { const b = $("#board"); if (b) b.innerHTML = `<p class="vm-muted">Je score kon niet bewaard worden. Controleer je verbinding.</p>`; }
}

// ---------- geluid ----------
let ac, master, muted = localStorage.getItem("arcade-mute") === "1", noiseBuf, song, songT;
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.5;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}
function tone(f0, f1, dur, vol = 0.3, type = "sine", at = 0) {
  const a = audio(), t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, f0, f1, vol = 0.3, type = "lowpass", at = 0) {
  const a = audio(), t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
export const sfx = {
  plop: (p = 1) => { tone(220 * p, 760 * p, 0.1, 0.35); tone(420 * p, 140 * p, 0.09, 0.2, "sine", 0.07); },
  bubble: (p = 1) => tone(500 * p, 1100 * p, 0.08, 0.15),
  merge: (n) => { const f = 260 * Math.pow(1.122, n); tone(f, f * 1.5, 0.16, 0.3, "triangle"); tone(f * 1.5, f * 2, 0.2, 0.2, "sine", 0.06); },
  splash: () => { noise(0.45, 2600, 300, 0.35); },
  boom: () => { noise(0.8, 1200, 60, 0.8); tone(140, 30, 0.6, 0.7); },
  crack: () => { noise(0.12, 5200, 1500, 0.3, "bandpass"); tone(900, 300, 0.05, 0.12, "square"); },
  thud: (v = 1) => { tone(130, 50, 0.13, 0.35 * v); noise(0.07, 700, 200, 0.2 * v); },
  launch: () => { tone(120, 620, 0.22, 0.35, "sawtooth"); noise(0.35, 500, 3000, 0.25, "bandpass"); },
  squeal: () => { tone(880, 1500, 0.09, 0.2, "square"); tone(1500, 240, 0.28, 0.2, "square", 0.08); },
  coin: (n = 0) => { const f = 880 * Math.pow(1.06, n % 12); tone(f, f, 0.06, 0.13, "triangle"); tone(f * 1.5, f * 1.5, 0.12, 0.13, "triangle", 0.05); },
  jump: () => tone(240, 720, 0.2, 0.22, "triangle"),
  hurt: () => { tone(320, 70, 0.4, 0.4, "sawtooth"); noise(0.25, 900, 200, 0.4); },
  quack: () => { tone(520, 380, 0.09, 0.25, "sawtooth"); tone(480, 300, 0.14, 0.25, "sawtooth", 0.11); },
  flush: () => { noise(2.6, 700, 180, 0.6); tone(300, 60, 2.4, 0.18, "sine"); tone(180, 420, 0.3, 0.2, "sine", 2.4); },
  win: () => [0, 4, 7, 12, 16].forEach((s, i) => tone(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), 0.28, 0.25, "triangle", i * 0.1)),
  lose: () => [7, 5, 3, 0].forEach((s, i) => tone(262 * 2 ** (s / 12), 250 * 2 ** (s / 12), 0.32, 0.25, "triangle", i * 0.17)),
  boost: () => { noise(1, 300, 5000, 0.4, "bandpass"); tone(100, 900, 0.8, 0.25, "sawtooth"); },
};

// Kleine stappen-sequencer: bas + melodie + hihat
export function music({ bpm = 110, root = 110, bass, lead, hat = true, type = "triangle" }) {
  song = { bpm, root, bass, lead, hat, type }; let i = 0, next = 0;
  clearInterval(songT);
  songT = setInterval(() => {
    if (!ac || muted || document.hidden) { next = 0; return; }
    const st = 60 / song.bpm / 4; if (!next || next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.15) {
      const at = next - ac.currentTime, b = bass[i % bass.length], l = lead[i % lead.length];
      if (b !== null) tone(root * 2 ** (b / 12), root * 2 ** (b / 12) * 0.99, st * 1.8, 0.16, type, at);
      if (l !== null) tone(root * 4 * 2 ** (l / 12), root * 4 * 2 ** (l / 12), st * 1.5, 0.05, "square", at);
      if (hat && i % 2 === 0) noise(0.03, 8000, 6000, i % 8 === 4 ? 0.09 : 0.035, "highpass", at);
      i++; next += st;
    }
  }, 50);
}
addEventListener("pointerdown", () => audio(), { passive: true });
addEventListener("keydown", () => audio());
const mb = $("#mute");
if (mb) {
  const show = () => { mb.textContent = muted ? "Geluid aan" : "Geluid uit"; };
  show();
  mb.onclick = () => { muted = !muted; localStorage.setItem("arcade-mute", muted ? "1" : "0"); audio(); master.gain.value = muted ? 0 : 0.5; show(); mb.blur(); };
}
