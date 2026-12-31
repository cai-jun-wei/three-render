
// ================== EP02 v2 animation ==================
const TL = await (await fetch('timeline.json')).json();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.2) => sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t));

// ---------- piston ----------
const KEYS = [[0, 0.9], [0.12, 0.9], [1.25, -0.9], [1.55, -0.9], [2.65, 0.15], [10.3, 0.15], [14.9, -0.9], [15.38, -0.9], [20.6, 0.9],
  [21.1, 0.9], [21.6, -0.9], [21.7, -0.9], [22.2, 0.9], [22.3, 0.9], [22.8, -0.9], [22.9, -0.9], [23.45, 0.9], [23.6, 0.9], [27.0, -0.05],
  [28.4, -0.05], [29.4, -0.9], [29.5, -0.9], [30.6, 0.5], [31.4, 0.6], [32.0, -0.9], [32.15, -0.9], [32.8, 0.9], [32.95, 0.9], [33.6, -0.9], [33.75, -0.9], [34.4, 0.9], [40, 0.9]];
function pist(t) { if (t <= KEYS[0][0]) return KEYS[0][1]; for (let i = 0; i < KEYS.length - 1; i++) { const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; if (t <= t1) return a + (b - a) * s5((t - t0) / (t1 - t0)); } return KEYS[KEYS.length - 1][1]; }
const vel = t => (pist(t + 0.004) - pist(t - 0.004)) / 0.008;
const DT = 1 / 120, NSTEP = Math.ceil(40 / DT); const DIR = new Int8Array(NSTEP), FLIPT = new Float32Array(NSTEP), FLOW = new Float32Array(NSTEP);
{ let d = 1, ft = -9, fl = 0; for (let k = 0; k < NSTEP; k++) { const t = k * DT, v = vel(t); if (Math.abs(v) > 0.06) { const sg = Math.sign(v); if (sg !== d) { d = sg; ft = t; } } fl += Math.abs(v) * DT; DIR[k] = d; FLIPT[k] = ft; FLOW[k] = fl; } }
const idx = t => clamp(Math.round(t / DT), 0, NSTEP - 1);
window.__events = []; for (let k = 1; k < NSTEP; k++) if (DIR[k] !== DIR[k - 1]) window.__events.push(+(k * DT).toFixed(3));
const FA = 0.5;
function flapAngle(t) {
  if (t >= 9.3 && t < 10.15) return lerp(-FA, FA, s5((t - 9.45) / 0.15) - s5((t - 9.85) / 0.15));
  if (t >= 15.38 && t < 17.4) return lerp(FA, -FA, s5((t - 16.6) / 0.6));
  const k = idx(t), d = DIR[k], tgt = d < 0 ? FA : -FA; return lerp(-tgt, tgt, s5((t - FLIPT[k]) / 0.12));
}

// ---------- streams ----------
const flowMat = (c1, c2) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: new THREE.Color(c1) }, uB: { value: new THREE.Color(c2) }, uT: { value: 0 }, uO: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 uA; uniform vec3 uB; uniform float uT; uniform float uO; varying vec2 vUv; void main(){ float s=fract(vUv.x*7.-uT); float dash=smoothstep(0.,0.12,s)*smoothstep(1.,0.5,s); float edge=1.-abs(vUv.y-0.5)*2.; float a=uO*dash*pow(edge,0.6)*smoothstep(0.,0.05,vUv.x)*smoothstep(1.,0.88,vUv.x); vec3 c=mix(uA,uB,vUv.x); gl_FragColor=vec4(c*2.4*a, a); }' });
const ORANGE = '#FF7A1F', AMBER = '#FFC35A', BLUE = '#3FC8FF', CYAN = '#B8F0FF';
function stream(pts, c1, c2, r, n, spread, zspread, seed) { const rr = rng(seed); const ms = [];
  for (let i = 0; i < n; i++) { const oy = (rr() - 0.5) * spread, oz = (rr() - 0.5) * zspread; const curve = new THREE.CatmullRomCurve3(pts.map(p => p.clone().add(V3(0, oy, oz))), false, 'catmullrom', 0.3);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, r * (0.6 + rr() * 0.6), 8, false), flowMat(c1, c2)); m.userData.off = rr(); m.userData.sp = 0.8 + rr() * 0.4; m.renderOrder = 5; m.frustumCulled = false; B.add(m); ms.push(m); } return ms; }
const exP = sx => [V3(sx * 1.15, 1.7, 0), V3(sx * 1.2, 1.2, 0), V3(sx * 1.2, 0.95, 0), V3(sx * 1.05, 0.72, 0), V3(sx * 0.4, 0.68, 0), V3(sx * 0.06, 0.62, 0), V3(0, 0.42, 0), V3(0, 0.3, 0.12), V3(0, 0.27, 0.55), V3(0, 0.27, 1.1), V3(0, 0.3, 1.9)];
const inP = sx => [V3(sx * 2.4, 1.25, 0), V3(sx * 1.85, 1.3, 0), V3(sx * 1.42, 1.32, 0), V3(sx * 1.18, 1.5, 0), V3(sx * 1.08, 1.85, 0)];
const EXL = stream(exP(-1), ORANGE, AMBER, 0.024, 9, 0.1, 0.25, 4), EXR = stream(exP(1), ORANGE, AMBER, 0.024, 9, 0.1, 0.25, 5);
const INL = stream(inP(-1), CYAN, BLUE, 0.022, 8, 0.12, 0.35, 9), INR = stream(inP(1), CYAN, BLUE, 0.022, 8, 0.12, 0.35, 10);
const setS = (arr, o, ph) => arr.forEach(m => { m.material.uniforms.uO.value = o; m.material.uniforms.uT.value = m.userData.off + ph * m.userData.sp; m.visible = o > 0.003; });

// ---------- motes ----------
const NM = 300; const MIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), NM); MIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NM * 3), 3); MIM.frustumCulled = false; B.add(MIM);
const MR = rng(21); const MP = []; for (let i = 0; i < NM; i++) MP.push([MR(), MR(), MR(), MR()]);
const C_IN = new THREE.Color('#8FE3FF').multiplyScalar(1.7), C_OUT = new THREE.Color('#FFB060').multiplyScalar(1.7);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), tmp = V3(0, 0, 0);
function motes(t, px, fill, leak) {
  const k = idx(t), d = DIR[k], tau = t - FLIPT[k], flow = FLOW[k], sp = Math.abs(vel(t)); let n = 0;
  const put = (p, c, s) => { s4.setScalar(Math.max(0.001, s)); m4.compose(p, q4, s4); MIM.setMatrixAt(n, m4); MIM.setColorAt(n, c); n++; };
  const cL = d < 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
  const cR = d > 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
  if (fill > 0.01) for (let i = 0; i < 240; i++) { const [a, b, c, e] = MP[i]; const left = i < 120; const x0 = left ? BX0 + 0.05 : px + 0.1, x1 = left ? px - 0.1 : BX1 - 0.05; if (x1 - x0 < 0.02) continue;
    tmp.set(lerp(x0, x1, a) + 0.02 * Math.sin(t * 2.3 + e * 9), lerp(BY0 + 0.06, BY1 - 0.06, b) + 0.015 * Math.cos(t * 1.7 + e * 7), lerp(-BZ + 0.06, BZ - 0.06, c)); put(tmp, left ? cL : cR, fill); }
  if (leak > 0.01 && sp > 0.03) for (let i = 240; i < 300; i++) { const [a, b, c, e] = MP[i]; if (a > leak) continue; const u = (b + flow * 0.9) % 1; const sg = -d;
    tmp.set(px - sg * 0.3 + sg * 0.6 * u, BY1 - 0.06 + 0.035 * Math.sin(u * Math.PI), (c - 0.5) * 0.9); put(tmp, C_OUT, 1.4 * Math.sin(u * Math.PI) ** 0.5); }
  MIM.count = n; MIM.instanceMatrix.needsUpdate = true; MIM.instanceColor.needsUpdate = true;
}

// ---------- falling feather ----------
const FALL = (() => { const m = new THREE.Mesh(featherGeo(0.3, 0.11), new THREE.MeshStandardMaterial({ map: featherTex, side: THREE.DoubleSide, roughness: 0.75 })); const g = new THREE.Group(); g.add(m); m.position.y = -0.15; B.add(g); return g; })();
const TOPM = TOP.children.filter(c => c.isMesh); TOPM.forEach(m => { m.material = m.material.clone(); m.material.transparent = true; });
const featherMeshes = []; FE.children.forEach(c => featherMeshes.push(c));

// ---------- sleeve (cuff around handle) ----------
const clothTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#2F4A6B'; g.fillRect(0, 0, 256, 256); const r = rng(5); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 2, 1); } for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y + 10 * Math.sin(y), 256, 6); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const SLEEVE = new THREE.Group(); B.add(SLEEVE);
{ const sm = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.95 });
  for (const z of [-0.2, 0.2]) { const arm = new THREE.Group(); arm.position.z = z; SLEEVE.add(arm);
    const cuff = add(new THREE.CylinderGeometry(0.1, 0.13, 1.6, 20, 6, true), sm, arm, 0.85, 0.1, 0); cuff.rotation.z = Math.PI / 2 - 0.15; cuff.material.side = THREE.DoubleSide;
    add(new THREE.SphereGeometry(0.095, 20, 14).scale(1.15, 0.95, 1.1), new THREE.MeshStandardMaterial({ color: '#C98F68', roughness: 0.7 }), arm, 0.03, 0, 0); } }

// ---------- stove ----------
const STOVE = new THREE.Group(); STOVE.position.set(0, 0, 2.55); B.add(STOVE);
const brickTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); const r = rng(8); g.fillStyle = '#5A4A40'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 9; col++) { const x = col * 64 + (row % 2) * 32, y = row * 32; const v = 0.75 + r() * 0.3; g.fillStyle = `rgb(${150 * v | 0},${74 * v | 0},${50 * v | 0})`; g.fillRect(x + 3, y + 3, 58, 26); g.fillStyle = `rgba(20,10,5,${r() * 0.35})`; g.fillRect(x + 3, y + 3, 58, 26 * r()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
{ const bm = new THREE.MeshStandardMaterial({ map: brickTex, bumpMap: brickTex, bumpScale: 2, roughness: 0.92 }); brickTex.repeat.set(2, 2);
  add(new THREE.BoxGeometry(1.3, 0.95, 1.1), bm, STOVE, 0, 0.475, 0); add(new THREE.BoxGeometry(1.4, 0.08, 1.2), new THREE.MeshStandardMaterial({ color: '#3A2E28', roughness: 0.9 }), STOVE, 0, 0.99, 0);
  const pot = add(new THREE.SphereGeometry(0.48, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI), iron, STOVE, 0, 1.15, 0); pot.scale.y = 0.55; add(new THREE.TorusGeometry(0.48, 0.03, 8, 40).rotateX(Math.PI / 2), iron, STOVE, 0, 1.15, 0);
  add(new THREE.BoxGeometry(0.06, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: '#120A06', roughness: 1 }), STOVE, 0.63, 0.3, 0); }
const FIRE = new THREE.Group(); FIRE.position.set(0.62, 0.2, 0); STOVE.add(FIRE); const flames = [];
for (let k = 0; k < 10; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(k % 2 ? '#FFB43A' : '#FF5A1A').multiplyScalar(2.2) })); f.position.set(0.0, 0.08, -0.2 + k * 0.045); const sc = 0.7 + 0.6 * ((k * 37) % 10) / 10; f.scale.set(sc, sc, sc); f.userData.sc = sc; FIRE.add(f); flames.push(f); }
const fireLight = new THREE.PointLight(0xFF7A2A, 0, 4, 2); fireLight.position.set(1.0, 0.35, 0); STOVE.add(fireLight);
add(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 20).rotateX(Math.PI / 2), ironRust, B, 0, 0.27, 1.78);

// ---------- loom ----------
const LOOM = new THREE.Group(); LOOM.position.set(60, 0, 0); scene.add(LOOM);
for (let i = -4; i <= 4; i++) board(8, 0.08, 0.6, i + 20, LOOM, 0, -0.04, i * 0.61, 0.01);
for (const x of [-1.9, 1.9]) board(0.16, 3.4, 0.16, 2, LOOM, x, 1.7, 0, 0.02);
board(4.0, 0.16, 0.2, 3, LOOM, 0, 3.3, 0, 0.02); board(4.0, 0.2, 0.24, 4, LOOM, 0, 0.2, 0.15, 0.02);
{ const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 3.0, 5), new THREE.MeshStandardMaterial({ color: '#EFE3CC', roughness: 0.8 }), 80); const mm = new THREE.Matrix4(); for (let k = 0; k < 80; k++) { mm.makeTranslation(-1.76 + k * 0.0445, 1.75, 0); im.setMatrixAt(k, mm); } LOOM.add(im); }
const SHUT = new THREE.Group(); SHUT.position.set(-2.6, 1.15, 0.07); LOOM.add(SHUT); { const g = new THREE.SphereGeometry(0.2, 28, 14); g.scale(2.3, 0.42, 0.6); const m = add(g, woodMat(1, 0.4), SHUT); add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#C8553D' }), SHUT, 0, 0, 0.1); }
const CR = 11, CC = 34; const CLOTH = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.85 }), CR * CC); CLOTH.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CR * CC * 3), 3); CLOTH.frustumCulled = false; LOOM.add(CLOTH);
const clothC = []; { const A = new THREE.Color('#B8432F'), Bc = new THREE.Color('#EDE0C4'), G = new THREE.Color('#D9A032'); for (let r = 0; r < CR; r++) for (let c = 0; c < CC; c++) { const cx = (c % 12) - 5.5, cy = r - 5; const d = Math.abs(cx) + Math.abs(cy); clothC.push(d < 3 ? A : (Math.abs(d - 4.5) < 0.6 ? G : Bc)); } }
const loomLight = new THREE.PointLight(0xFFD0A0, 3, 8, 2); loomLight.position.set(60.5, 2.2, 2.5); scene.add(loomLight);

// ---------- chamber glow lights ----------
const glowL = new THREE.PointLight(0xFF9A40, 0, 2.2, 2), glowR = new THREE.PointLight(0xFF9A40, 0, 2.2, 2); glowL.position.set(-0.9, 1.65, 0.2); glowR.position.set(0.9, 1.65, 0.2); scene.add(glowL, glowR);

// ---------- shots ----------
const HP = () => P.localToWorld(V3(2.62, ROD_Y, 0));
const SH = [
  [0.00, 0.62, { p: () => HP().add(V3(0.55, 0.3, 1.9)), l: () => HP().add(V3(-0.25, -0.05, 0)) }, 0.003],
  [0.62, 1.52, { p: V3(0.75, 0.5, 2.6), l: V3(0, 0.3, 1.3), p1: V3(0.6, 0.45, 2.3) }, 0.003],
  [1.52, 2.05, { p: () => HP().add(V3(0.6, 0.4, -1.9)), l: () => HP().add(V3(-0.25, -0.05, 0)) }, 0.003],
  [2.05, 2.92, { p: V3(-0.7, 0.6, 2.8), l: V3(0, 0.3, 1.3), p1: V3(-0.55, 0.52, 2.5) }, 0.003],
  [2.92, 4.85, { p: V3(1.2, 1.7, 5.2), l: V3(0.5, 1.3, 0), p1: V3(0.5, 2.1, 12.2), l1: V3(0.2, 1.1, 0) }, 0],
  [4.85, 6.15, { p: V3(3.2, 2.7, 8.0), l: V3(0, 1.3, 0), p1: V3(2.8, 2.5, 7.0) }, 0],
  [6.15, 7.70, { p: V3(0.4, 6.0, 4.6), l: V3(0, 1.4, 0), p1: V3(0.2, 5.6, 4.2) }, 0],
  [7.70, 8.65, { p: V3(-0.55, 1.55, 1.7), l: V3(-1.36, 1.32, 0), p1: V3(-0.6, 1.5, 1.55) }, 0.003],
  [8.65, 9.30, { p: V3(0.55, 1.55, 1.7), l: V3(1.36, 1.32, 0), p1: V3(0.6, 1.5, 1.55) }, 0.003],
  [9.30, 10.15, { p: V3(0.45, 0.9, 2.0), l: V3(0, 0.7, 0), p1: V3(0.35, 0.88, 1.8) }, 0.002],
  [10.15, 11.10, { p: V3(0.4, 1.9, 11.8), l: V3(0.15, 1.1, 0), p1: V3(0.3, 1.9, 11.2) }, 0],
  [11.10, 13.10, { p: V3(-0.3, 1.75, 4.6), l: V3(-0.75, 0.95, 0), p1: V3(-0.5, 1.6, 4.0) }, 0.0015],
  [13.10, 15.30, { p: V3(2.3, 1.8, 3.4), l: V3(1.2, 1.4, 0), p1: V3(2.0, 1.7, 3.0) }, 0.0015],
  [15.30, 16.25, { p: () => HP().add(V3(0.55, 0.25, 1.9)), l: () => HP().add(V3(-0.25, -0.05, 0)) }, 0.004],
  [16.25, 18.40, { p: V3(0.4, 0.85, 1.85), l: V3(0, 0.68, 0), p1: V3(0.28, 0.8, 1.6) }, 0.002],
  [18.40, 21.05, { p: V3(0.3, 1.9, 11.8), l: V3(0.15, 1.1, 0), p1: V3(0.6, 2.0, 11.0) }, 0],
  [21.05, 22.25, { p: V3(3.6, 5.0, 6.2), l: V3(0.4, 1.1, 0), p1: V3(3.2, 4.6, 5.8) }, 0],
  [22.25, 23.55, { p: V3(1.0, 0.55, 2.9), l: V3(0, 0.28, 1.1), p1: V3(0.8, 0.5, 2.6) }, 0.003],
  [23.55, 25.35, { p: () => V3(PXt + 0.95, 2.55, 1.6), l: () => V3(PXt + 0.05, 2.22, 0.3) }, 0.005],
  [25.35, 27.05, { p: () => V3(PXt - 0.9, 2.5, 1.55), l: () => V3(PXt, 2.24, 0.2) }, 0.005],
  [27.05, 27.75, { p: () => V3(PXt + 0.6, 2.6, 1.5), l: () => V3(PXt, 2.55, 0.3) }, 0.004],
  [27.75, 29.30, { p: () => V3(PXt + 0.95, 2.6, 1.6), l: () => V3(PXt + 0.05, 2.2, 0.35) }, 0.005],
  [29.30, 31.20, { p: () => V3(PXt + 1.6, 2.3, 3.3), l: () => V3(PXt, 1.75, 0) }, 0.002],
  [31.20, 33.00, { p: () => HP().add(V3(0.7, 0.3, 2.0)), l: () => HP().add(V3(-0.2, -0.05, 0)) }, 0.003],
  [33.00, 35.00, { p: V3(2.4, 0.75, 4.4), l: V3(0.62, 0.35, 2.55), p1: V3(2.1, 0.7, 4.0) }, 0.003],
  [35.00, 37.60, { p: V3(60.2, 1.6, 6.4), l: V3(60, 1.45, 0), p1: V3(60.1, 1.55, 5.9) }, 0],
];
window.__cuts = SH.map(s => s[0]);
let PXt = 0;
const ev = (v, t) => (typeof v === 'function' ? v() : v.clone());

// ---------- overlays ----------
const PS = (s) => { const p = TL.phrases.find(q => q.txt.includes(s)); if (!p) throw new Error('phrase ' + s); return p.start; };
const HL = [
  [PS('拉'), 2.92, '<div class="sm">推，出风</div><div class="mid">拉，<span class="r">也</span>出风</div>', 220],
  [PS('那它到底'), 4.85, '<div class="mid o">它什么时候吸气？</div>', 230],
  [PS('把风箱隔成'), 7.7, '<div class="sm">一块木板</div><div class="mid">隔出两个房间</div>', 220],
  [PS('这三扇'), 10.15, '<div class="sm">机关在</div><div class="mid o">三扇小木门</div>', 220],
  [PS('左边把空气'), 15.3, '<div class="mid"><span class="o">左吹</span> · <span class="b">右吸</span></div>', 240],
  [PS('右边吹'), 21.05, '<div class="mid"><span class="b">左吸</span> · <span class="o">右吹</span></div>', 240],
  [PS('活塞来回走'), PS('风只往'), '<div class="mid">活塞来回走</div>', 240],
  [PS('风只往'), 23.55, '<div class="sm">活塞来回走</div><div class="mid o">风只往一边走！</div>', 220],
  [PS('漏风怎么办'), 27.05, '<div class="mid r">漏风怎么办？</div>', 240],
  [PS('鸡毛'), PS('沿着边'), '<div class="big o">鸡毛！</div>', 220],
  [PS('沿着边'), 31.2, '<div class="big o">鸡毛</div><div class="sm">挡风 · 推得动</div>', 200],
  [PS('你有没有'), 35.0, '<div class="sm">小时候</div><div class="mid">你拉过风箱吗？</div>', 220],
  [35.15, 99, '<div class="sm">下集</div><div class="mid o">木织机怎么记住花纹？</div>', 220],
];
const hlRoot = document.getElementById('hl');
const hlEls = HL.map(([a, b, html, top]) => { const d = document.createElement('div'); d.className = 'h'; d.innerHTML = html; d.style.top = (top - 250) + 'px'; d.style.opacity = 0; hlRoot.appendChild(d); return d; });
function headlines(t) { HL.forEach(([a, b], i) => { const d = hlEls[i]; const on = t >= a && t < b; if (!on) { d.style.display = 'none'; return; } d.style.display = ''; const age = t - a; const k = easeOutBack(age / 0.28); d.style.opacity = Math.min(1, age / 0.08) * (1 - sstep(b - 0.08, b, t)); d.style.transform = `scale(${lerp(0.55, 1, k)})`; }); }
const PH = TL.phrases.map((p, i, arr) => ({ ...p, show: i < arr.length - 1 ? Math.min(arr[i + 1].start - 0.04, p.end + 0.8) : p.end + 1.0 }));
const capEl = document.getElementById('cap'); const capSpans = PH.map(p => p.g.map(g => { const s = document.createElement('span'); s.textContent = g.text; return s; }));
let curPh = -2;
function captions(t) {
  let ix = -1; for (let i = 0; i < PH.length; i++) if (t >= PH[i].start - 0.06 && t < PH[i].show) ix = i;
  if (ix !== curPh) { capEl.innerHTML = ''; if (ix >= 0) capSpans[ix].forEach(s => capEl.appendChild(s)); curPh = ix; }
  if (ix < 0) { capEl.style.opacity = 0; return; }
  const p = PH[ix]; const age = t - (p.start - 0.06); capEl.style.transform = `scale(${lerp(0.9, 1, easeOutBack(age / 0.2))})`; capEl.style.opacity = Math.min(1, age / 0.08);
  p.g.forEach((g, j) => { const on = t >= g.start - 0.03 && (j === p.g.length - 1 || t < p.g[j + 1].start - 0.03); capSpans[ix][j].style.color = on ? '#FFC940' : '#ffffff'; });
}
const LBL = []; for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;font-family:NSC;font-weight:900;white-space:nowrap;transform:translate(-50%,-50%);-webkit-text-stroke:10px #2A1D14;paint-order:stroke fill;'; document.body.appendChild(d); LBL.push(d); }
let li = 0; const pv = new THREE.Vector3();
function label(p, s, a, size, color) { if (a <= 0.003) return; const d = LBL[li++]; pv.copy(p).project(camera); d.style.left = ((pv.x * 0.5 + 0.5) * W).toFixed(1) + 'px'; d.style.top = ((-pv.y * 0.5 + 0.5) * H).toFixed(1) + 'px'; d.textContent = s; d.style.fontSize = size + 'px'; d.style.color = color; d.style.opacity = a; d.style.display = ''; }
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(W, H);
comp.addPass(new RenderPass(scene, camera));
const USE_AO = QP.get('ao') !== '0';
let ao = null; if (USE_AO) { ao = new GTAOPass(scene, camera, W, H); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 1.0; ao.updateGtaoMaterial({ radius: 0.25, distanceExponent: 1.5, thickness: 1.0, scale: 1.0 }); comp.addPass(ao); }
const bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.0, maxblur: 0.008 }); comp.addPass(bokeh);
comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.5, 0.82));
comp.addPass(new OutputPass());

// ---------- apply ----------
const LOOK = V3(0, 0, 0);
function apply(t) {
  li = 0; LBL.forEach(d => d.style.display = 'none');
  let si = 0; for (let i = 0; i < SH.length; i++) if (t >= SH[i][0]) si = i;
  const [t0, t1, cam, ap] = SH[si]; const u = s5((t - t0) / (t1 - t0));
  const px = pist(t); PXt = px; const v = vel(t), sp = Math.abs(v), k = idx(t), d = DIR[k], flow = FLOW[k];
  P.position.x = px; B.updateMatrixWorld(true);
  const loom = si === SH.length - 1; B.visible = !loom; FLOOR.visible = !loom; LOOM.visible = loom;
  // doors
  let dl = clamp(v / 1.1) * 0.85, dr = clamp(-v / 1.1) * 0.85;
  if (t >= 7.7 && t < 8.65) dl = 0.8 * (s5((t - 7.85) / 0.22) - s5((t - 8.3) / 0.22));
  if (t >= 8.65 && t < 9.3) dr = 0.8 * (s5((t - 8.72) / 0.18) - s5((t - 9.05) / 0.18));
  doorL.rotation.z = dl; doorR.rotation.z = -dr; FLAP.rotation.z = flapAngle(t);
  // front wall: closed at start, slides off 4.9–5.6, back from 31.2
  const off = s5((t - 4.95) / 0.65) * (t < 31.2 ? 1 : 0);
  FRONT.position.z = 1.4 * off; FRONT.position.y = 0.25 * Math.sin(off * Math.PI) ; FRONT.rotation.x = 0.35 * off; FRONT.visible = off < 0.98;
  FRONTM.forEach(m => { m.material.opacity = 1 - sstep(0.4, 0.95, off); m.material.depthWrite = off < 0.05; });
  FRONT.children.forEach(c => { if (!FRONTM.includes(c)) c.visible = off < 0.05; });
  // feathers
  const hide = t >= 23.55 && t < 27.75; FE.visible = !hide;
  featherMeshes.forEach((f, i) => { const kk = t >= 27.75 && t < 28.8 ? easeOutBack(clamp((t - 27.78 - (i % 40) * 0.009) / 0.28)) : 1; f.scale.setScalar(Math.max(0.001, kk)); });
  P.children[0].scale.set(1, hide ? 0.955 : 1, hide ? 0.955 : 1);
  FALL.visible = t >= 27.05 && t < 27.78; if (FALL.visible) { const uu = (t - 27.05) / 0.73; FALL.position.set(px + 0.18 * Math.sin(uu * 5), lerp(2.95, BY1 - 0.05, s5(uu)), 0.35 + 0.08 * Math.cos(uu * 4)); FALL.rotation.set(0.5 * Math.sin(uu * 6), uu * 2.5, 1.3 + 0.4 * Math.sin(uu * 4)); }
  TOP.visible = !(t >= 6.15 && t < 7.7); { const tt = (t >= 23.55 && t < 29.3) ? 0.28 : 1; TOPM.forEach(m => { m.material.opacity = tt; m.material.depthWrite = tt > 0.99; }); }
  // streams
  const freeze = t >= 2.92 && t < 10.15; const hold = t >= 15.38 && t < 16.9;
  const g = freeze ? 0 : clamp(sp / 0.3); const ph = flow * 0.55;
  const kit = t >= 31.2 && t < 35.0;
  const exOn = kit ? 0 : 1;
  setS(EXL, d < 0 && !hold ? g * exOn : 0, ph); setS(EXR, d > 0 && !hold ? g * exOn : 0, ph);
  setS(INL, d > 0 ? g * exOn : 0, ph); setS(INR, d < 0 ? g * exOn : 0, ph);
  // chamber glow (two rooms)
  glowL.intensity = 4 * win(t, 6.3, 7.7, 0.25, 0.3); glowR.intensity = 4 * win(t, 7.0, 7.7, 0.25, 0.3);
  // motes
  const fill = kit ? 0 : (t >= 4.9 ? 1 : 0.0); const leak = (t >= 23.55 && t < 27.75) ? 0.95 : ((t >= 27.75 && t < 31.2) ? 0.1 : 0);
  motes(t, px, fill, leak);
  // kitchen
  STOVE.visible = kit; SLEEVE.visible = false;
  if (kit) { const hp = HP(); SLEEVE.position.set(hp.x - B.position.x, hp.y, 0); const lvl = clamp(0.45 + 0.12 * (t - 31.2) + 0.35 * clamp(sp), 0, 1.4);
    flames.forEach((f, i) => { const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 2.1) * Math.sin(t * 7.3 + i); f.scale.set(f.userData.sc, f.userData.sc * (0.5 + lvl) * (0.7 + 0.35 * fl), f.userData.sc); f.position.y = 0.06 + 0.1 * lvl; }); fireLight.intensity = 6 * lvl; }
  // loom
  if (loom) { const uu = s5((t - 35.0) / 1.4); SHUT.position.x = lerp(-1.5, 1.5, uu); const prog = clamp((t - 35.15) / 1.7) * CR; const rows = Math.floor(prog);
    let n = 0; for (let r = 0; r < CR; r++) for (let c = 0; c < CC; c++) { const vis = r < rows || (r === rows && c / CC < prog - rows); if (!vis) continue; m4.makeTranslation(-1.7 + c * 0.103, 0.42 + r * 0.103, 0.03); CLOTH.setMatrixAt(n, m4); CLOTH.setColorAt(n, clothC[r * CC + c]); n++; }
    CLOTH.count = n; CLOTH.instanceMatrix.needsUpdate = true; CLOTH.instanceColor.needsUpdate = true; }
  // camera
  const p0 = ev(cam.p), l0 = ev(cam.l); const p1 = cam.p1 ? ev(cam.p1) : p0.clone(), l1 = cam.l1 ? ev(cam.l1) : l0.clone();
  camera.position.copy(p0.lerp(p1, u)); LOOK.copy(l0.lerp(l1, u)); camera.lookAt(LOOK); camera.fov = 30; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  bokeh.uniforms.focus.value = camera.position.distanceTo(LOOK); bokeh.uniforms.aperture.value = ap; bokeh.enabled = ap > 0;
  // labels
  const la = win(t, 5.9, 7.7, 0.15, 0.2); if (la > 0) label(V3(px, BY1 + 0.22, BZ), '活塞板', la, 52, '#FFC940');
  if (t >= 7.75 && t < 8.65) label(V3(-1.3, DOOR_Y + 0.4, 0.25), '进气门', win(t, 7.8, 8.65, 0.12, 0.1), 54, '#FFC940');
  if (t >= 8.65 && t < 9.3) label(V3(1.3, DOOR_Y + 0.4, 0.25), '进气门', win(t, 8.68, 9.3, 0.12, 0.1), 54, '#FFC940');
  if (t >= 9.3 && t < 10.15) label(V3(0.25, 1.05, 0.3), '换向摆门', win(t, 9.33, 10.15, 0.12, 0.1), 54, '#FFC940');
  if ((si === 10 || si === 15) && sp > 0.08) { const a = clamp(sp / 0.4); label(V3((BX0 + px) / 2, BY1 + 0.3, 0), d < 0 ? '吹' : '吸', a, 66, d < 0 ? '#FF8A2A' : '#4FC3E8'); label(V3((px + BX1) / 2, BY1 + 0.3, 0), d < 0 ? '吸' : '吹', a, 66, d < 0 ? '#4FC3E8' : '#FF8A2A'); }
  badgeEl.style.opacity = (win(t, 0.05, 2.9, 0.15, 0.15) + win(t, 31.2, 37.6, 0.3, 0.05)).toFixed(3);
  const end = sstep(TL.duration - 0.35, TL.duration, t); flashEl.style.background = '#120C08'; flashEl.style.opacity = end.toFixed(3);
  headlines(t); captions(t);
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); comp.render(); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await document.fonts.ready; window.__ready = true;
