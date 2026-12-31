import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';

const W = 1080, H = 1920;
const QP = new URLSearchParams(location.search); const RS = +(QP.get('rs') ?? 0.6667); const RW = Math.round(W * RS), RH = Math.round(H * RS);
const TL = await (await fetch('timeline.json')).json();
await document.fonts.load('900 60px NSC'); await document.fonts.load('700 50px NSC');
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const win = (t, a, b, fi = 0.3, fo = 0.3) => sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- renderer ----------------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(RW, RH, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
{
  const c = document.createElement('canvas'); c.width = 270; c.height = 480; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 480); lg.addColorStop(0, '#F6E9D6'); lg.addColorStop(0.55, '#EED9BD'); lg.addColorStop(1, '#E2C7A4');
  g.fillStyle = lg; g.fillRect(0, 0, 270, 480);
  const vg = g.createRadialGradient(135, 220, 120, 135, 240, 380); vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(120,80,40,0.22)');
  g.fillStyle = vg; g.fillRect(0, 0, 270, 480);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx;
}
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);

scene.add(new THREE.HemisphereLight(0xFFF1DC, 0x9C7B5E, 1.25));
const key = new THREE.DirectionalLight(0xFFE6C4, 2.3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -5; key.shadow.camera.right = 5; key.shadow.camera.top = 5; key.shadow.camera.bottom = -5; key.shadow.camera.near = 0.5; key.shadow.camera.far = 30; key.shadow.bias = -0.0008; key.shadow.radius = 5;
scene.add(key); scene.add(key.target);
const fill = new THREE.DirectionalLight(0xCFE4FF, 0.6); fill.position.set(-6, 3, 4); scene.add(fill);

const glowM = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });
const xray = (c, o = 0.5) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(c) }, uO: { value: o } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uC; uniform float uO; varying vec3 vN; varying vec3 vV; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); f=pow(f,1.6); gl_FragColor=vec4(uC, uO*(0.12+0.88*f)); }`
});
const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
const rbox = (x, y, z, r = 0.04) => new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
const cyl = (r, h, s = 32) => new THREE.CylinderGeometry(r, r, h, s);

