
// ================== EP02 v3: clarity-first ==================
// ---------- piston ----------
const KEYS = [[0, 0.9], [0.12, 0.9], [0.95, -0.9], [1.5, -0.9], [2.35, 0.15], [10.3, 0.15], [14.9, -0.9], [15.4, -0.9], [20.6, 0.9],
  [23.6, 0.9], [27.0, -0.05], [28.4, -0.05], [29.3, -0.9], [29.45, -0.9], [30.5, 0.6]];
{ // accelerating strokes at the stove, 31.3 -> 34.6
  let t = 31.3, d = 1.0, x = 0.6; const end = 34.6;
  while (t < end) { const nx = x > 0 ? -0.9 : 0.9; KEYS.push([t + 0.05, x], [t + d, nx]); t += d + 0.05; x = nx; d = Math.max(0.28, d * 0.78); }
  KEYS.push([40, x]);
}
function pist(t) { if (t <= KEYS[0][0]) return KEYS[0][1]; for (let i = 0; i < KEYS.length - 1; i++) { const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; if (t <= t1) return a + (b - a) * s5((t - t0) / Math.max(1e-6, t1 - t0)); } return KEYS[KEYS.length - 1][1]; }
const vel = t => (pist(t + 0.004) - pist(t - 0.004)) / 0.008;
const DT = 1 / 120, NSTEP = Math.ceil(40 / DT); const DIR = new Int8Array(NSTEP), FLIPT = new Float32Array(NSTEP), FLOW = new Float32Array(NSTEP);
{ let d = 1, ft = -9, fl = 0; for (let k = 0; k < NSTEP; k++) { const t = k * DT, v = vel(t); if (Math.abs(v) > 0.06) { const sg = Math.sign(v); if (sg !== d) { d = sg; ft = t; } } fl += Math.abs(v) * DT; DIR[k] = d; FLIPT[k] = ft; FLOW[k] = fl; } }
const idx = t => clamp(Math.round(t / DT), 0, NSTEP - 1);
window.__events = []; for (let k = 1; k < NSTEP; k++) if (DIR[k] !== DIR[k - 1]) window.__events.push(+(k * DT).toFixed(3));
window.__keys = KEYS;
const FA = 0.5;

// ---------- flow arrows ----------
const ORANGE = new THREE.Color('#FF8A2A').multiplyScalar(1.6), BLUE = new THREE.Color('#3FC8FF').multiplyScalar(1.6);
function mkPath(pts, color) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.05, 10, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false }));
  tube.renderOrder = 6; B.add(tube);
  const N = 12; const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.24, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color, toneMapped: false }), N); im.frustumCulled = false; im.renderOrder = 7; B.add(im);
  return { curve, tube, im, N, len: curve.getLength() };
}
const _p = new THREE.Vector3(), _tg = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
function showPath(P, amt, phase) {
  P.tube.material.opacity = 0.3 * amt; P.tube.visible = amt > 0.01; P.im.visible = amt > 0.01; if (amt <= 0.01) return;
  const sp = 0.7 / P.len; // spacing in u
  for (let i = 0; i < P.N; i++) { const u = ((i / P.N) + phase * 0.6 / P.len) % 1; P.curve.getPointAt(u, _p); P.curve.getTangentAt(u, _tg); _q.setFromUnitVectors(_z, _tg); const f = amt * Math.min(1, u / 0.08, (1 - u) / 0.08); _s.setScalar(Math.max(0.001, f)); _m.compose(_p, _q, _s); P.im.setMatrixAt(i, _m); }
  P.im.instanceMatrix.needsUpdate = true;
}
const outTail = [V3(0, 0.6, 0), V3(0, 0.33, 0), V3(-0.3, 0.26, 0), V3(-1.0, 0.26, 0), V3(-1.75, 0.26, 0)];
const PATHS = {
  exL: mkPath([V3(-0.95, 1.65, 0.3), V3(-1.2, 1.3, 0.3), V3(-1.2, 0.95, 0.2), V3(-1.05, 0.73, 0.15), V3(-0.3, 0.73, 0.15), ...outTail.map(p => p.clone().setZ(0.15))], ORANGE),
  exR: mkPath([V3(0.95, 1.65, 0.3), V3(1.2, 1.3, 0.3), V3(1.2, 0.95, 0.2), V3(1.05, 0.73, 0.15), V3(0.3, 0.73, 0.15), ...outTail.map(p => p.clone().setZ(0.15))], ORANGE),
  inL: mkPath([V3(-2.0, 1.32, 0.2), V3(-1.45, 1.32, 0.2), V3(-1.2, 1.5, 0.25), V3(-1.12, 1.8, 0.3)], BLUE),
  inR: mkPath([V3(2.0, 1.32, 0.2), V3(1.45, 1.32, 0.2), V3(1.2, 1.5, 0.25), V3(1.12, 1.8, 0.3)], BLUE),
};
const PNOZ = mkPath([V3(-1.6, 0.26, 0.15), V3(-2.4, 0.26, 0.15)], ORANGE); // burst out of nozzle

// ---------- state applier (used for main view and split halves) ----------
function setMech(t, px, v, d, flipT, flow, opt = {}) {
  P.position.x = px; B.updateMatrixWorld(true);
  const sp = Math.abs(v);
  doorL.rotation.z = (opt.dl ?? clamp(v / 1.0) * 0.85); doorR.rotation.z = -(opt.dr ?? clamp(-v / 1.0) * 0.85);
  const tgt = d < 0 ? FA : -FA; FLAP.rotation.z = opt.flap ?? lerp(-tgt, tgt, s5((t - flipT) / 0.12));
  const g = opt.noFlow ? 0 : clamp(sp / 0.25);
  showPath(PATHS.exL, d < 0 ? g : 0, flow); showPath(PATHS.exR, d > 0 ? g : 0, flow);
  showPath(PATHS.inL, d > 0 ? g * (opt.inAmt ?? 1) : 0, flow); showPath(PATHS.inR, d < 0 ? g * (opt.inAmt ?? 1) : 0, flow);
  showPath(PNOZ, opt.noz ? g : 0, flow * 1.5);
}

// ---------- labels with leader lines ----------
const svg = document.getElementById('ov'); const SNS = 'http://www.w3.org/2000/svg';
const TAGS = []; for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;font-family:NSC;font-weight:900;white-space:nowrap;transform:translate(-50%,-50%);-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill;display:none'; document.body.appendChild(d);
  const ln = document.createElementNS(SNS, 'line'); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-linecap', 'round'); svg.appendChild(ln); const dot = document.createElementNS(SNS, 'circle'); dot.setAttribute('r', 11); dot.setAttribute('stroke', '#2A1D14'); dot.setAttribute('stroke-width', 4); svg.appendChild(dot); TAGS.push({ d, ln, dot }); }
let ti = 0; const pv3 = new THREE.Vector3();
const scr = (p, cam = camera, vp = [0, 0, W, H]) => { pv3.copy(p).project(cam); return [vp[0] + (pv3.x * 0.5 + 0.5) * vp[2], vp[1] + (-pv3.y * 0.5 + 0.5) * vp[3]]; };
function tag(p, text, a, color = '#FFC940', dx = 0, dy = -140, size = 62, cam = camera, vp) {
  if (a <= 0.01) return; const T = TAGS[ti++]; const [x, y] = scr(p, cam, vp); const k = easeOutBack(clamp(a * 1.4));
  T.d.style.display = ''; T.d.textContent = text; T.d.style.color = color; T.d.style.fontSize = size + 'px'; T.d.style.left = (x + dx) + 'px'; T.d.style.top = (y + dy) + 'px'; T.d.style.opacity = a; T.d.style.transform = `translate(-50%,-50%) scale(${lerp(0.6, 1, k)})`;
  T.ln.setAttribute('x1', x + dx); T.ln.setAttribute('y1', y + dy + (dy < 0 ? size * 0.55 : -size * 0.55)); T.ln.setAttribute('x2', x); T.ln.setAttribute('y2', y); T.ln.setAttribute('stroke', color); T.ln.setAttribute('opacity', a);
  T.dot.setAttribute('cx', x); T.dot.setAttribute('cy', y); T.dot.setAttribute('fill', color); T.dot.setAttribute('opacity', a);
}
function tagsReset() { ti = 0; TAGS.forEach(T => { T.d.style.display = 'none'; T.ln.setAttribute('opacity', 0); T.dot.setAttribute('opacity', 0); }); }

// ---------- HUD (door states) ----------
const HUD = document.createElement('div'); HUD.style.cssText = 'position:absolute;left:0;right:0;top:395px;display:flex;justify-content:center;gap:22px;font-family:NSC;font-weight:900;font-size:40px;opacity:0'; document.body.appendChild(HUD);
const chip = () => { const c = document.createElement('div'); c.style.cssText = 'padding:10px 24px;border-radius:40px;background:rgba(30,20,14,.82);color:#fff;border:4px solid #fff;white-space:nowrap'; HUD.appendChild(c); return c; };
const cL = chip(), cF = chip(), cR = chip();
function hud(a, dl, dr, flapR) {
  HUD.style.opacity = a; if (a <= 0) return;
  const st = (c, name, open) => { c.innerHTML = `${name} <span style="color:${open ? '#4FC3E8' : '#FF5148'}">${open ? '开' : '关'}</span>`; c.style.borderColor = open ? '#4FC3E8' : '#FF5148'; };
  st(cL, '左门', dl > 0.2); st(cR, '右门', dr > 0.2); cF.innerHTML = `摆门 <span style="color:#FF8A2A">${flapR ? '→ 封右' : '← 封左'}</span>`; cF.style.borderColor = '#FF8A2A';
}

// ---------- boxes (leak frame, PiP frame, split labels) ----------
const mkBox = (css) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;display:none;' + css; document.body.appendChild(d); return d; };
const LEAKBOX = mkBox('border:8px solid #FF5148;border-radius:18px;box-shadow:0 0 0 4px #2A1D14');
const LEAKMARK = mkBox('white-space:nowrap;font-family:NSC;font-weight:900;font-size:90px;-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill;transform:translate(-50%,-50%)');
const PIPBOX = mkBox('border:8px solid #FFC940;border-radius:24px;box-shadow:0 0 0 5px #2A1D14,0 10px 30px rgba(0,0,0,.5)');
const PIPTAG = mkBox('font-family:NSC;font-weight:900;font-size:44px;color:#2A1D14;background:#FFC940;padding:4px 18px;border-radius:14px');
const SPLIT = [mkBox('font-family:NSC;font-weight:900;font-size:96px;color:#fff;-webkit-text-stroke:14px #2A1D14;paint-order:stroke fill'), mkBox('font-family:NSC;font-weight:900;font-size:96px;color:#fff;-webkit-text-stroke:14px #2A1D14;paint-order:stroke fill')];
const SPLITLINE = mkBox('left:0;right:0;top:956px;height:8px;background:#2A1D14');
const pipCam = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
const splitCam = new THREE.PerspectiveCamera(30, W / (H / 2), 0.05, 100);
const BURST = mkBox('left:0;top:0;width:1080px;height:1920px;background:radial-gradient(circle at 30% 70%, rgba(255,180,80,.9), rgba(255,120,40,.0) 60%);pointer-events:none');
