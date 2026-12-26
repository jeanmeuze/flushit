// De buis: alle materialen buigen mee met de bocht via een aangepaste vertex-shader.
import * as THREE from "three";

// Gewoon object (geen Vector2) zodat three.js het deelt in plaats van kopieert.
export const bend = { x: 0, y: 0 };
THREE.ShaderChunk.fog_pars_vertex += "\nuniform vec2 uBend;\n";
THREE.ShaderChunk.project_vertex = `
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = modelViewMatrix * mvPosition;
  mvPosition.xy += uBend * mvPosition.z * mvPosition.z;
  gl_Position = projectionMatrix * mvPosition;`;
for (const k of ["basic", "standard", "physical", "toon"]) THREE.ShaderLib[k].uniforms.uBend = { value: bend };

export const ZONES = [
  { name: "Het Riool", a: 0x0d3b45, b: 0x2bff9e, c: 0x9dff3a, glow: 0x0f7a5e },
  { name: "Koperleiding", a: 0x6b2410, b: 0xffa24a, c: 0xff4f7a, glow: 0xd9582b },
  { name: "IJswaterleiding", a: 0x123f86, b: 0x7df3ff, c: 0xffffff, glow: 0x3fa9f0 },
  { name: "Boilerhel", a: 0x4a0818, b: 0xff3b1f, c: 0xffd21f, glow: 0xc4201c },
  { name: "Disco-afvoer", a: 0x2a0a5e, b: 0xff3fd0, c: 0x35e6ff, glow: 0x7a27d6 },
];

export const RADIUS = 6;
export function buildTunnel(world, scene) {
  const z = ZONES[0], C = (h) => ({ value: new THREE.Color(h) });
  const u = { t: { value: 0 }, dist: { value: 0 }, turbo: { value: 0 }, a: C(z.a), b: C(z.b), c: C(z.c), glow: C(z.glow), uBend: { value: bend } };
  const geo = new THREE.CylinderGeometry(RADIUS, RADIUS, 210, 72, 150, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, -90);
  const tube = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: u,
    vertexShader: "varying vec3 q; varying float d;\n#include <common>\n#include <fog_pars_vertex>\nvoid main(){ q = position;\n#include <begin_vertex>\n#include <project_vertex>\n d = -mvPosition.z; }",
    fragmentShader: `
      varying vec3 q; varying float d; uniform float t, dist, turbo; uniform vec3 a, b, c, glow;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){
        float an = atan(q.x, -q.y) / 6.28318 + .5, z = dist - q.z;
        vec2 g = vec2(an * 16., z / 3.); vec2 id = floor(g), f = fract(g);
        float r = h(id);
        float seam = smoothstep(.0, .05, f.x) * smoothstep(1., .95, f.x) * smoothstep(.0, .04, f.y) * smoothstep(1., .96, f.y);
        vec3 k = a * (.55 + r * .75);
        k += a * .8 * pow(max(0., sin(f.y * 3.1416)), 3.) * .5;
        k *= .35 + .65 * seam;
        // klinknagels
        vec2 n = abs(f - .5) - vec2(.38, .4); k += glow * .5 * smoothstep(.07, .03, length(n * vec2(1., 1.)));
        // stromend water over de wand
        float s = sin(an * 50.3 + sin(z * .35 - t * 3.) * 2.2) * sin(z * .22 + t * 5. + sin(an * 25.13) * 2.);
        k += b * .22 * smoothstep(.45, 1., s);
        // neonringen en lengtestrepen
        float zr = abs(fract(z / 18.) - .5) * 18.; k += b * 2.6 * smoothstep(.22, .06, zr) + b * .5 * smoothstep(1.6, 0., zr);
        float lane = abs(fract(an * 8.) - .5); float dash = step(.45, fract(z / 9. + floor(an * 8.) * .5));
        k += c * 2.2 * dash * smoothstep(.022, .008, lane);
        // enkele panelen lichten op
        float on = step(.955, h(id + floor(t * .7))); k += mix(b, c, r * 3. - floor(r * 3.)) * on * .75 * seam;
        k += (b + c) * turbo * .5 * smoothstep(.6, 1., sin(z * .6 + t * 30.));
        k = mix(k, glow, smoothstep(18., 125., d));
        k += glow * .9 * smoothstep(90., 185., d);
        gl_FragColor = vec4(k, 1.);
      }`,
  }));
  tube.frustumCulled = false; world.add(tube);
  scene.fog = new THREE.Fog(z.glow, 45, 150); scene.background = new THREE.Color(z.glow);
  const cur = { ...z }, tmp = new THREE.Color();
  return {
    u, cur,
    update(dt, zone) {
      const Z = ZONES[zone % ZONES.length], k = 1 - Math.exp(-1.6 * dt);
      for (const n of ["a", "b", "c", "glow"]) u[n].value.lerp(tmp.set(Z[n]), k);
      if (zone % ZONES.length === 4) { u.b.value.setHSL((u.t.value * 0.15) % 1, 1, 0.6); u.c.value.setHSL((u.t.value * 0.15 + 0.4) % 1, 1, 0.6); }
      scene.fog.color.copy(u.glow.value); scene.background.copy(u.glow.value).multiplyScalar(1.7);
    },
  };
}
