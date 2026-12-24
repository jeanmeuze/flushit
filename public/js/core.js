// Gedeelde 3D-basis: podium (renderer + effecten), deeltjes, spel-lus en kleine hulpjes.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

const FinishShader = {
  uniforms: { tDiffuse: { value: null }, tilt: { value: 0 }, vig: { value: 0.3 }, aberr: { value: 0 }, asp: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float tilt, vig, aberr, asp; varying vec2 vUv;
    void main(){
      vec2 c = vUv - .5; vec3 col;
      float b = tilt * smoothstep(.2, .5, abs(c.y + .04));
      if (b > .0002) {
        vec3 s = vec3(0.); float w = 0.;
        for (int i = 0; i < 16; i++) {
          float a = float(i) * 2.39996; float r = sqrt((float(i) + .5) / 16.);
          s += texture2D(tDiffuse, vUv + vec2(cos(a) / asp, sin(a)) * r * b).rgb; w += 1.;
        }
        col = s / w;
      } else if (aberr > .0002) {
        vec2 o = c * dot(c, c) * aberr;
        col = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      } else col = texture2D(tDiffuse, vUv).rgb;
      col *= 1. - vig * smoothstep(.35, .95, length(c) * 1.25);
      gl_FragColor = vec4(col, 1.);
    }`,
};

export function createStage(host, o = {}) {
  const { fov = 45, minH = 40, bloom = 0.3, threshold = 0.95, radius = 0.5, exposure = 1, shadows = true, tilt = 0, vig = 0.3, env = 0.5, far = 400 } = o;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = env;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, far);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(4, 4), bloom, radius, threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(FinishShader);
  finish.uniforms.tilt.value = tilt;
  finish.uniforms.vig.value = vig;
  composer.addPass(finish);

  let ratio = Math.min(1.75, devicePixelRatio || 1);
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio); composer.setSize(w, h);
    camera.aspect = w / h;
    // op een smal scherm de kijkhoek verbreden zodat het speelveld zichtbaar blijft
    const need = 2 * Math.atan(Math.tan((minH * Math.PI) / 360) / camera.aspect) * (180 / Math.PI);
    camera.fov = Math.min(100, Math.max(fov, need));
    camera.updateProjectionMatrix();
    finish.uniforms.asp.value = camera.aspect;
    stage.onresize && stage.onresize(w, h);
  }
  const stage = { THREE, renderer, scene, camera, composer, bloomPass, finish, resize, host, shake: 0 };
  new ResizeObserver(resize).observe(host);

  // spel-lus met automatische kwaliteit: te traag -> minder pixels
  let last = 0, slow = 0, frames = 0;
  stage.step = (dt) => {
    stage.update && stage.update(dt);
    if (stage.shake > 0.001) {
      const s = stage.shake;
      camera.position.x += rand(-s, s); camera.position.y += rand(-s, s);
      camera.rotation.z += rand(-s, s) * 0.03;
      stage.shake = damp(s, 0, 7, dt);
    }
    composer.render(dt);
  };
  stage.start = () => {
    resize();
    const frame = (t) => {
      requestAnimationFrame(frame);
      const raw = (t - last) / 1000; last = t;
      if (raw > 0.5 || raw <= 0) return;
      frames++;
      if (frames > 60) {
        slow = lerp(slow, raw > 0.026 ? 1 : 0, 0.02);
        if (slow > 0.6 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.8); slow = 0; frames = 0; resize(); }
      }
      stage.step(Math.min(raw, 0.04));
    };
    requestAnimationFrame(frame);
  };
  window.__stage = stage;
  return stage;
}

export function sunLight(scene, { color = 0xfff1d6, intensity = 2.6, pos = [10, 18, 12], size = 16, map = 2048 } = {}) {
  const s = new THREE.DirectionalLight(color, intensity);
  s.position.set(...pos);
  s.castShadow = true;
  s.shadow.mapSize.set(map, map);
  Object.assign(s.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 80 });
  s.shadow.bias = -0.0004; s.shadow.normalBias = 0.04;
  scene.add(s, s.target);
  return s;
}

// Deeltjes: druppels, scherven, stoom en confetti in een enkele draw call.
export class Particles {
  constructor(scene, max = 700, geo = new THREE.IcosahedronGeometry(1, 1), mat) {
    this.max = max; this.i = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat || new THREE.MeshStandardMaterial({ roughness: 0.25 }), max);
    this.mesh.frustumCulled = false;
    this.p = Array.from({ length: max }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0, t: 1, grow: 0, drag: 0 }));
    this.o = new THREE.Object3D(); this.c = new THREE.Color();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < max; k++) { this.mesh.setMatrixAt(k, zero); this.mesh.setColorAt(k, this.c.set(0xffffff)); }
    scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, s, life, color, g = -14, grow = 0, drag = 0) {
    const k = this.i; this.i = (k + 1) % this.max;
    Object.assign(this.p[k], { x, y, z, vx, vy, vz, s, life, t: life, g, grow, drag });
    this.mesh.setColorAt(k, this.c.set(color));
    this.mesh.instanceColor.needsUpdate = true;
  }
  burst(pos, n, colors, { speed = 6, up = 3, size = 0.14, life = 0.9, g = -14, grow = 0, drag = 0, spread = 0.3 } = {}) {
    for (let k = 0; k < n; k++) {
      const a = rand(Math.PI * 2), u = rand(-1, 1), q = Math.sqrt(1 - u * u), v = speed * rand(0.35, 1);
      this.add(pos.x + rand(-spread, spread), pos.y + rand(-spread, spread), pos.z + rand(-spread, spread),
        Math.cos(a) * q * v, u * v + up, Math.sin(a) * q * v, size * rand(0.5, 1.4), life * rand(0.6, 1.3), pick(colors), g, grow, drag);
    }
  }
  update(dt) {
    const o = this.o;
    for (let k = 0; k < this.max; k++) {
      const p = this.p[k];
      if (p.life <= 0) continue;
      p.life -= dt; p.vy += p.g * dt;
      if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = Math.max(0, p.life / p.t);
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(p.x * 2, p.y * 2, 0);
      o.scale.setScalar(p.life <= 0 ? 0 : p.s * (p.grow ? (1 + (1 - f) * p.grow) * Math.min(1, f * 2.5) : Math.min(1, f * 2)));
      o.updateMatrix(); this.mesh.setMatrixAt(k, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

export function skyDome(scene, top, mid, low, r = 180) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) } },
    vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 a,b,c; varying vec3 p; void main(){ float h=p.y; vec3 k=mix(b,a,smoothstep(.02,.6,h)); k=mix(k,c,smoothstep(.06,-.12,h)); gl_FragColor=vec4(k,1.); }",
  }));
  scene.add(m); return m;
}
