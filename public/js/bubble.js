// Zeepbel met regenboogglans en een product erin.
import * as THREE from "three";
import { product } from "./models.js";

const geo = new THREE.SphereGeometry(1, 40, 28);
export const bubbleTime = { value: 0 };
export const bubbleBend = { x: 0, y: 0 }; // buigt mee met de buis in Riool Rodeo; elders 0
function skin(hue, boost = 1) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: bubbleTime, uBend: { value: bubbleBend }, hue: { value: hue }, boost: { value: boost } },
    vertexShader: "uniform vec2 uBend; varying vec3 n, v, p; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); m.xy += uBend*m.z*m.z; n = normalize(normalMatrix*normal); v = normalize(-m.xyz); p = position; gl_Position = projectionMatrix*m; }",
    fragmentShader: `
      varying vec3 n, v, p; uniform float t, hue, boost;
      vec3 rainbow(float x){ return .5 + .5 * cos(6.2832 * (x + vec3(0., .33, .67))); }
      void main(){
        float f = pow(1. - max(0., dot(normalize(n), normalize(v))), 2.2);
        float swirl = sin(p.x * 3. + t + hue) * sin(p.y * 4. - t * .7) * .25;
        vec3 c = mix(vec3(.75, .93, 1.), rainbow(hue * .13 + f * .9 + swirl), .6);
        float hl = smoothstep(.93, .97, dot(normalize(n), normalize(vec3(-.5, .62, .6)))) + .5 * smoothstep(.975, .985, dot(normalize(n), normalize(vec3(.55, -.5, .66))));
        gl_FragColor = vec4(c * (.7 + f * .6) * boost + hl, .07 + f * .72 + hl * .9);
        #include <colorspace_fragment>
      }`,
  });
}
export function bubble(id, hue = 0, k = 0.8) {
  const g = new THREE.Group(), m = product(id), s = new THREE.Mesh(geo, skin(hue));
  m.scale.setScalar(k); s.renderOrder = 3;
  g.add(m, s); g.userData = { model: m, skin: s }; return g;
}
