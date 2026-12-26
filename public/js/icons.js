// Plaatjes van de bestelbare producten, eenmalig gerenderd uit dezelfde 3D-modellen als in de buis.
import * as THREE from "three";
import { product } from "./models.js";

export function productIcons(ids, size = 256) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), out = {};
  r.setSize(size, size, false);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); cam.position.set(0, 0.5, 5.2); cam.lookAt(0, 0, 0);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-3, 5, 5); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8a9aca, 0.8));
  for (const id of ids) { const m = product(id); scene.add(m); r.render(scene, cam); out[id] = r.domElement.toDataURL(); scene.remove(m); }
  r.dispose(); r.forceContextLoss(); return out;
}
