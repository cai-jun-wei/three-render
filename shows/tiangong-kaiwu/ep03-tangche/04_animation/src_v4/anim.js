
// =================== liquids helpers ===================
function liqTube(curve, seg, rad, wf, hf, upFn) { const g = new THREE.BufferGeometry(); const pos = [], uv = [], idx = []; const T = new THREE.Vector3(), Sd = new THREE.Vector3(), U = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const u = i / seg; curve.getPointAt(u, p); curve.getTangentAt(u, T); const up = upFn ? upFn(p) : V3(0, 1, 0); Sd.crossVectors(T, up).normalize(); U.crossVectors(Sd, T).normalize(); const w = wf(u), h = hf(u);
    for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2; const ca = Math.cos(a), sa = Math.sin(a); const fl = sa < 0 ? 0.3 : 1; pos.push(p.x + Sd.x * ca * w + U.x * sa * h * fl, p.y + Sd.y * ca * w + U.y * sa * h * fl, p.z + Sd.z * ca * w + U.z * sa * h * fl); uv.push(u * 4, j / rad); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.userData = { seg, rad }; return g; }
function setRange(me, head, tail) { const { seg, rad } = me.geometry.userData; const a = Math.floor(clamp(tail) * seg), b = Math.floor(clamp(head) * seg); me.visible = b > a; me.geometry.setDrawRange(a * rad * 6, Math.max(0, b - a) * rad * 6); }
const flowM = new THREE.MeshPhysicalMaterial({ color: '#CFCB3E', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#4A4808', emissiveIntensity: 0.3, envMapIntensity: 1.3 });
const CHP = [V3(0.0, RB + 0.006, ZR + 0.24), V3(0.25, RB + 0.006, ZR + 0.45), V3(0.75, RB + 0.006, ZR + 0.5), V3(1.1, RB + 0.006, ZR + 0.64), V3(1.1, RB + 0.006, -0.22), V3(1.1, 0.014, -0.06), V3(1.1, 0.012, ZC - 0.07)];
const CH = new THREE.CatmullRomCurve3(CHP, false, 'centripetal');
{ const floorM = new THREE.MeshStandardMaterial({ color: '#4E3E30', roughness: 0.6 }); const ch = new THREE.Mesh(liqTube(CH, 120, 10, () => 0.06, () => 0.004), floorM); ch.receiveShadow = true; MILL.add(ch);
  for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; const p = CH.getPointAt(u), tg = CH.getTangentAt(u); const sv = new THREE.Vector3().crossVectors(tg, V3(0, 1, 0)).normalize(); pts.push(p.add(sv.multiplyScalar(0.075 * sd))); }
    const lip = new THREE.Mesh(liqTube(new THREE.CatmullRomCurve3(pts), 60, 8, () => 0.018, () => 0.02), stoneM); lip.castShadow = true; MILL.add(lip); } }
const RIB = new THREE.Mesh(liqTube(CH, 140, 10, () => 0.045, () => 0.013), flowM); scene.add(RIB);
const PIPEC = new THREE.CatmullRomCurve3([V3(JX, 0.012, ZC - 0.07), V3(JX, -0.02, ZC - 0.025), V3(JX, -0.3, ZC - 0.02), V3(JX, JY1 + 0.02, ZC - 0.02)]);
const PIPEJ = new THREE.Mesh(liqTube(PIPEC, 40, 8, () => 0.024, () => 0.024, () => V3(0, 0, 1)), flowM); scene.add(PIPEJ);
const FALLJ = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), flowM); scene.add(FALLJ);
const RIVS = [-1, 1].map(sd => { const x = sd * 0.046; const c = new THREE.CatmullRomCurve3([V3(x, CY - 0.05, ZR + 0.1), V3(x * 1.05, CY - 0.3, ZR + 0.115), V3(x * 0.95, (CY + RB) / 2, ZR + 0.12), V3(x * 1.1, RB + 0.1, ZR + 0.13), V3(x * 1.5, RB + 0.008, ZR + 0.2)]);
  const m = new THREE.Mesh(liqTube(c, 50, 8, u => 0.014 + 0.005 * Math.sin(u * 17), () => 0.007, p => V3(p.x - sd * CX, 0, p.z - ZR).normalize()), flowM); scene.add(m); return m; });
const POOL = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), flowM); POOL.position.set(0, RB + 0.004, ZR + 0.2); scene.add(POOL);
const NP = 90; const DROPS = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), flowM, NP); DROPS.frustumCulled = false; scene.add(DROPS);
const PD = (() => { const r = rng(5); return [...Array(NP)].map(() => ({ o: r(), sx: r() - 0.5, sz: r() - 0.5, sp: 0.6 + r() * 0.8 })); })();

// =================== cane (deforming) ===================
const NZ = 90, NSG = 24; const CNOISE = [...Array((NZ + 1) * NSG)].map((_, k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); });
const caneG = (() => { const g = new THREE.BufferGeometry(); const pos = new Float32Array(((NZ + 1) * NSG + 2) * 3); const col = new Float32Array(pos.length); const idx = [];
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NSG; j++) { const a = i * NSG + j, b = i * NSG + (j + 1) % NSG, c = (i + 1) * NSG + j, d = (i + 1) * NSG + (j + 1) % NSG; idx.push(a, b, c, b, d, c); }
  const cA = (NZ + 1) * NSG, cB = cA + 1; for (let j = 0; j < NSG; j++) { idx.push(cA, (j + 1) % NSG, j); idx.push(cB, NZ * NSG + j, NZ * NSG + (j + 1) % NSG); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })();
const caneM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.5, side: THREE.DoubleSide, transparent: true });
const CANE = new THREE.Mesh(caneG, caneM); CANE.castShadow = true; CANE.frustumCulled = false; scene.add(CANE);
const cGreen = new THREE.Color('#44782A'), cNode = new THREE.Color('#2E5418'), cDry = new THREE.Color('#D2BC86'), cPurple = new THREE.Color('#6A3E58'); const CR = 0.1;
function setCane(st) { CANE.visible = st.alpha > 0.01; if (!CANE.visible) return; caneM.opacity = st.alpha; caneM.depthWrite = st.alpha > 0.99;
  const P = caneG.attributes.position.array, C = caneG.attributes.color.array; const cc = new THREE.Color();
  for (let i = 0; i <= NZ; i++) { const zl = i / NZ * st.L; const zw = st.tip + zl; const node = Math.abs(((zl / 0.3) % 1) - 0.5) > 0.46 ? 1 : 0;
    const hx0 = CR * st.pre[0], hy0 = CR * st.pre[1]; let hx = hx0, hy = hy0, c = 0, ps = 0;
    if (st.gapF > 0.5) { const w = Math.abs(zw) < R0 ? CX - Math.sqrt(R0 * R0 - zw * zw) : 9; const hp = CR * st.post[0] * (1 + 0.3 * clamp(-zw / 0.3));
      hx = zw >= 0 ? Math.min(hx0, w * 0.97) : Math.min(hx0, w * 0.97, hp); c = clamp(1 - hx / hx0); ps = sstep(0.02, -0.05, zw);
      const bulge = zw > 0 ? Math.exp(-Math.pow((zw - 0.24) / 0.05, 2)) : 0; hy = hy0 * (1 + 0.8 * c) * (1 + 0.08 * bulge); hx *= 1 + 0.05 * bulge; }
    const n = 2 + 8 * c; const wet = st.gapF > 0.5 ? Math.exp(-Math.pow(zw / 0.14, 2)) : 0; const nodeK = 1 + 0.06 * node * (1 - c);
    cc.copy(cGreen).lerp(cPurple, 0.2 + 0.12 * Math.sin(zl * 9)).lerp(cNode, node * 0.7).lerp(cDry, clamp(st.dry + ps * 0.5)); cc.multiplyScalar(0.75 * (1 - 0.3 * wet));
    for (let j = 0; j < NSG; j++) { const a = j / NSG * Math.PI * 2; const k = (i * NSG + j) * 3; const ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n), ey = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n); const fr = 1 + ps * 0.14 * (CNOISE[i * NSG + j] - 0.5) * 2;
      P[k] = st.xoff + ex * hx * fr * nodeK; P[k + 1] = st.y + ey * hy * fr * nodeK; P[k + 2] = ZR + zw + (st.zoff || 0); const sh = 0.92 + 0.08 * CNOISE[(i * 7 + j * 3) % CNOISE.length] * (1 + ps * 2); C[k] = cc.r * sh; C[k + 1] = cc.g * sh; C[k + 2] = cc.b * sh; } }
  const cA = (NZ + 1) * NSG * 3; P[cA] = st.xoff; P[cA + 1] = st.y; P[cA + 2] = ZR + st.tip + (st.zoff || 0); P[cA + 3] = st.xoff; P[cA + 4] = st.y; P[cA + 5] = ZR + st.tip + st.L + (st.zoff || 0);
  for (let q = 0; q < 6; q++) C[cA + q] = [0.5, 0.48, 0.28][q % 3];
  caneG.attributes.position.needsUpdate = true; caneG.attributes.color.needsUpdate = true; caneG.computeVertexNormals(); caneG.computeBoundingSphere(); }
// speed & roller angle
const VK = [[0, 0.27], [4.6, 0.27], [4.8, 0], [24.2, 0], [25.4, 0.27], [36.2, 0.27], [36.5, 0.43], [40.8, 0.43], [41.2, 0.27], [48, 0.27], [49.5, 0.1], [51, 0.1]];
const vAt = t => kf(VK, t); const DT = 1 / 240, NS = Math.ceil(52 / DT); const ANG = new Float32Array(NS); { let a = 0; for (let k = 0; k < NS; k++) { ANG[k] = a; a += vAt(k * DT) / R0 * DT; } }
const angAt = t => ANG[clamp(Math.round(t / DT), 0, NS - 1)]; const distAt = t => angAt(t) * R0; // cane travel
const PASSES = [{ a: -1.5, L: 2.0, pre: [1, 1], post: [0.28, 1.55], dry: 0, hook: true }, { a: 27.6, L: 1.4, pre: [1, 1], post: [0.28, 1.55], dry: 0 },
  { a: 36.6, L: 0.6, pre: [0.55, 1.6], post: [0.22, 1.75], dry: 0.35 }, { a: 38.95, L: 0.5, pre: [0.45, 1.65], post: [0.2, 1.8], dry: 0.6 }];
PASSES.forEach(p => { p.d0 = distAt(p.a); p.b = null; for (let t = p.a; t < 52; t += 0.01) if (distAt(t) - p.d0 > p.L + 0.02) { p.b = t; break; } });
const tipAt = (p, t) => 0.02 - (distAt(t) - p.d0);
function caneAt(t) {
  const st = { L: 2, y: CY, xoff: 0, pre: [1, 1], post: [0.28, 1.55], dry: 0, alpha: 1, gapF: 1, tip: 0 };
  if (t < 4.75) { const p = PASSES[0]; Object.assign(st, { L: p.L, tip: tipAt(p, t) }); return st; }
  if (t < 27.0) return { alpha: 0 };
  const [, B, Cp, Dp] = PASSES;
  if (t < B.a) { const u = s5((t - 27.0) / (B.a - 27.0)); Object.assign(st, { L: B.L, tip: lerp(0.5, 0.02, u), alpha: sstep(27.0, 27.15, t) }); return st; }
  const behind = (p, t) => { const tp = tipAt(p, Math.min(t, p.b + 1.2)); return tp; };
  if (t < 35.1) { Object.assign(st, { L: B.L, tip: behind(B, t), dry: clamp((t - B.a) / 6) * 0.2 }); return st; }
  const lift = (P0, P1, t0, t1) => { const u = clamp((t - t0) / (t1 - t0)); const tb = behind(P0, t0); const cb = tb + P0.L / 2, cf = 0.05 + P1.L / 2; const Lc = lerp(P0.L, P1.L, s5(u / 0.5)); const c = lerp(cb, cf, s5((u - 0.15) / 0.7));
    return { ...st, L: Lc, tip: c - Lc / 2, y: CY + 1.0 * sstep(0, 0.25, u) * (1 - sstep(0.75, 1, u)), pre: [lerp(P0.post[0], P1.pre[0], s5(u / 0.5)), lerp(P0.post[1], P1.pre[1], s5(u / 0.5))], gapF: u > 0.92 ? 1 : 0, dry: lerp(P0.dry + 0.2, P1.dry, u) }; };
  if (t < Cp.a) return lift(B, Cp, 35.1, Cp.a);
  if (t < 38.15) { Object.assign(st, { L: Cp.L, pre: Cp.pre, post: Cp.post, tip: behind(Cp, t), dry: Cp.dry + 0.15 * clamp((t - Cp.a) / 1.4) }); return st; }
  if (t < Dp.a) return lift(Cp, Dp, 38.15, Dp.a);
  if (t < 40.5) { Object.assign(st, { L: Dp.L, pre: Dp.pre, post: Dp.post, tip: behind(Dp, t), dry: Dp.dry + 0.2 * clamp((t - Dp.a) / 1.2) }); return st; }
  // fly to the fire
  const u = clamp((t - 40.5) / 1.2); const tb = behind(Dp, 40.5); const c0 = tb + Dp.L / 2; const L = lerp(Dp.L, 0.35, u);
  const cz = lerp(ZR + c0, FZ, s5(u)); return { ...st, L, pre: Dp.post.map(x => x * 1.1), post: Dp.post, gapF: 0, xoff: lerp(0, FX, s5(u)), y: lerp(CY, 0.12, u) + 1.3 * Math.sin(Math.PI * u), tip: cz - ZR - L / 2, dry: 0.95, alpha: 1 - sstep(41.75, 42.2, t) };
}
const flowAt = t => { let f = 0; for (const p of PASSES) f = Math.max(f, win(t, p.a, (p.b || p.a) + 0.4, 0.15, 0.5)); if (t > 4.75 && t < 27) f = 0; return f; };
function flowPhase(t) { if (t < 4.75) return { on: -99, off: 99 }; let P = null; for (const p of PASSES) if (t >= p.a) P = p; if (!P || P.hook) return null; return { on: P.a + 0.05, off: P.b + 0.35 }; }
const jarAt = t => t < 4.75 ? lerp(0.32, 0.42, t / 4.75) : t < 28.4 ? 0 : clamp(lerp(0, 0.55, (t - 28.4) / 6.5)) + 0.13 * clamp((t - 37.2) / 1.6) + 0.08 * clamp((t - 39.6) / 1.4) + 0.14 * s5((t - 43.0) / 2.0);

// =================== overlays ===================
const WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthTest: false });
function arcArrow(cx, dir) { const g = new THREE.Group(); g.position.set(cx, RT + 0.18, ZR); scene.add(g); g.renderOrder = 10;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 40, Math.PI * 1.3), WHITE); arc.rotation.x = -Math.PI / 2; g.add(arc);
  const a1 = Math.PI * 1.3; const head = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 12), WHITE); head.position.set(Math.cos(a1) * 0.36, 0, -Math.sin(a1) * 0.36); head.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-Math.sin(a1), 0, -Math.cos(a1))); g.add(head);
  [arc, head].forEach(m => m.renderOrder = 10); if (dir < 0) g.scale.z = -1; return g; }
const ARCS = [arcArrow(-CX, 1), arcArrow(CX, -1)];
const CHEV_M = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD23A'), toneMapped: false, transparent: true, depthTest: false });
const PATHC = new THREE.CatmullRomCurve3([...CHP.map(p => p.clone().add(V3(0, 0.08, 0))), V3(JX, -0.2, ZC + 0.05), V3(JX, JY1 - 0.15, ZC + 0.05)], false, 'centripetal');
const CHEVS = [...Array(12)].map(() => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 10), CHEV_M); m.renderOrder = 11; scene.add(m); return m; });
const labelsEl = document.getElementById('labels'); const LABELS = {};
function label(id, text, cls = '') { const d = document.createElement('div'); d.className = 'lb ' + cls; d.textContent = text; labelsEl.appendChild(d); LABELS[id] = d; }
label('gap', '比甘蔗细'); label('teeth', '木齿'); label('p2', '第2遍', 'y'); label('p3', '第3遍', 'y');
const toScreen = v => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H]; };
function showLabel(id, pos, a) { const d = LABELS[id]; d.style.opacity = a; if (a < 0.01) return; const [x, y] = toScreen(pos); d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.transform = `translate(-50%,-50%) scale(${0.85 + 0.15 * clamp(a * 1.5)})`; }
const capEl = document.getElementById('cap'), flashEl = document.getElementById('flash');
// dust puffs
const DUSTT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(220,196,160,0.55)'); rg.addColorStop(1, 'rgba(220,196,160,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const DUSTS = [...Array(40)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DUSTT, transparent: true, depthWrite: false })); scene.add(s); return s; });
const SPL = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 5), flowM, 40); SPL.frustumCulled = false; scene.add(SPL);
const BITS = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.01, 0.02), new THREE.MeshStandardMaterial({ color: '#D8C690' }), 8); BITS.frustumCulled = false; scene.add(BITS);

// =================== camera ===================
const CAM = [ // t, [tx,ty,tz,d,yaw,pitch]
  [0, [0.15, 0.2, -0.3, 12.5, 0.3, 0.12]], [4.7, [0.15, 0.2, -0.3, 11.3, 0.3, 0.12]],
  [4.75, [YX + 0.3, 0.25, 0.2, 8.0, 0.18, 0.1]], [12.6, [YX + 0.55, 0.25, 0.2, 8.0, 0.18, 0.1]],
  [14.6, [-0.7, 0.35, -0.2, 11.5, 0.25, 0.12]], [18.9, [-0.3, 0.4, -0.4, 10.2, 0.28, 0.13]],
  [19.8, [0, 1.45, -1.0, 4.6, 0.45, 0.3]], [21.3, [0, 1.45, -1.0, 4.4, 0.45, 0.3]],
  [22.3, [-0.9, 0.35, -0.3, 13, 0.25, 0.12]], [26.6, [-0.3, 0.4, -0.4, 11.5, 0.3, 0.14]],
  [28.2, [0, 0.85, -0.9, 3.7, 0.55, 0.42]], [31.2, [0, 0.85, -0.9, 3.5, 0.55, 0.42]],
  [32.4, [0.6, 0.2, -0.3, 6.5, 0.3, 0.2]], [34.0, [0.95, -0.85, 0.5, 6.4, 0.15, 0.05]], [35.4, [0.95, -0.85, 0.5, 6.2, 0.15, 0.05]],
  [36.5, [0, 0.8, -0.6, 6.5, 0.42, 0.3]], [40.4, [-0.2, 0.75, -0.5, 6.2, 0.4, 0.3]],
  [41.2, [-0.9, 0.35, -0.1, 9, 0.22, 0.14]], [42.6, [-0.8, 0.35, -0.1, 9, 0.22, 0.14]],
  [44.2, [0.1, 0.0, -0.3, 13.5, 0.22, 0.1]], [50.5, [0.1, 0.0, -0.3, 14.8, 0.22, 0.1]]];
const CAMO = QP.get('cam') ? QP.get('cam').split(',').map(Number) : null;
function setCam(t) { if (CAMO) { camera.position.set(CAMO[0], CAMO[1], CAMO[2]); camera.lookAt(CAMO[3], CAMO[4], CAMO[5]); return; } const [tx, ty, tz, d, yaw, pitch] = kf(CAM, t); camera.position.set(tx + d * Math.sin(yaw) * Math.cos(pitch), ty + d * Math.sin(pitch), tz + d * Math.cos(yaw) * Math.cos(pitch)); camera.lookAt(tx, ty, tz); }

// =================== farmer schedule ===================
const FS = [-0.36, -0.1];
const HAND = new THREE.Vector3();
function farmerAt(t) {
  let x = FS[0], z = FS[1], hd = Math.PI, walkW = 0, ry = 0; const poses = [];
  const feedW = Math.max(win(t, -1, 4.7, 0.1, 0.1), win(t, 27.0, 28.9, 0.3, 0.4), win(t, 36.3, 37.2, 0.2, 0.3), win(t, 38.7, 39.5, 0.2, 0.3));
  if (t < 4.75) { }
  else if (t < 13.0) { // yard
    x = YX; z = 0.15; hd = 0.35;
    const sitW = 1 - sstep(9.4, 9.9, t); ry = -0.44 * sitW; poses.push([POSES.sit, sitW]);
    const chew = win(t, 5.1, 9.2, 0.3, 0.3) * (0.75 + 0.25 * Math.sin(t * 9)); poses.push([POSES.chew, chew]);
    if (t > 9.6) { const u = s5((t - 9.6) / 0.6); x = lerp(YX, YX + 0.25, u); z = lerp(0.15, 0.3, u); hd = lerp(0.35, Math.PI / 2, u); walkW = win(t, 9.6, 10.3, 0.15, 0.2); }
    const up = Math.max(win(t, 10.35, 10.95, 0.3, 0.05), win(t, 11.2, 11.75, 0.3, 0.05)); const dn = Math.max(win(t, 10.95, 11.3, 0.04, 0.25), win(t, 11.75, 12.3, 0.04, 0.3));
    poses.push([POSES.smashUp, up], [POSES.smashDown, dn]);
  } else if (t < 14.7) { const u = clamp((t - 13.0) / 1.7); x = lerp(YX + 0.25, -1.4, u); z = lerp(0.3, 0.45, u); hd = Math.PI / 2; walkW = win(t, 13.0, 14.7, 0.2, 0.3); }
  else if (t < 23.0) { const u = s5((t - 18.6) / 0.9); x = lerp(-1.4, -1.0, u); z = lerp(0.45, 0.9, u); hd = lerp(0.65, 0.5, u); walkW = win(t, 18.6, 19.5, 0.2, 0.2) * 0.8;
    poses.push([POSES.lift, win(t, 14.8, 16.6, 0.4, 0.5)], [POSES.point, win(t, 17.0, 18.5, 0.3, 0.3)]); }
  else if (t < 24.6) { const u = s5((t - 23.0) / 1.5); x = lerp(-1.0, FS[0], u); z = lerp(0.9, FS[1], u); hd = lerp(0.5, Math.PI, clamp(u * 1.4)); walkW = win(t, 23.0, 24.6, 0.2, 0.3); }
  else { hd = Math.PI;
    poses.push([POSES.fold, Math.max(win(t, 26.6, 27.2, 0.25, 0.2), win(t, 35.1, 36.3, 0.3, 0.3), win(t, 38.1, 38.8, 0.2, 0.2))]);
    if (t > 40.3 && t < 42.6) { hd = lerp(Math.PI, Math.PI + 0.9, s5((t - 40.3) / 0.4)) ; poses.push([POSES.throwBack, win(t, 40.5, 41.05, 0.25, 0.1)], [POSES.throwFwd, win(t, 41.05, 41.8, 0.1, 0.4)]); }
    if (t > 42.6) { hd = lerp(Math.PI + 0.9, 0.15 + 2 * Math.PI, s5((t - 42.6) / 0.8)); poses.push([POSES.cheer, win(t, 43.4, 45.6, 0.35, 0.6) * (0.85 + 0.15 * Math.sin(t * 10))]); }
  }
  poses.push([POSES.feed, feedW * (0.9 + 0.1 * Math.sin(t * 6))]);
  setFarmer(t, x, z, hd, walkW, t * 1.0, poses); FM.root.position.y = ry;
}

// =================== apply ===================
const oxRest = (() => { const th = angAt(22); return [-CX + PR * Math.cos(th), ZR - PR * Math.sin(th), th]; })();
function apply(t) {
  setCam(t);
  flashEl.style.opacity = win(t, 4.55, 5.05, 0.15, 0.3);
  // visibility
  const hook = t < 4.75; const built = t >= 14.5;
  MILL.visible = hook || built; YARD.visible = !hook && t < 14.6; SEEP.visible = YARD.visible;
  const rise = k => hook ? 1 : easeOutBack((t - 14.8 - 0.4 * k) / 1.3);
  rollers.forEach((r, k) => { r.g.position.y = -1.7 * (1 - clamp(rise(k), -0.2, 1.2)); const tv = hook ? 1 : s5((t - 19.8 - 0.2 * k) / 0.6); r.teeth.scale.setScalar(Math.max(0.001, tv)); r.ax.visible = tv > 0.5;
    const a = angAt(t); r.g.rotation.y = k === 0 ? a : -a * (1 + 0.5 / 12) + Math.PI / 12; });
  SLAB.scale.setScalar(hook ? 1 : Math.max(0.001, s5((t - 14.5) / 0.5)));
  FRAME.visible = hook || t > 15.6; FRAME.position.y = hook ? 0 : -2.3 * (1 - s5((t - 15.6) / 0.9));
  const pv = hook ? 1 : s5((t - 21.0) / 0.6); POLE.visible = pv > 0.01; POLE.scale.set(Math.max(0.001, pv), 1, 1); POLE.rotation.y = angAt(t); POLE.children[1].visible = hook || t > 23.4;
  // ox
  let ox, oz, oh, wp, ovis = hook || t > 21.8;
  if (hook || t > 24.2) { const th = angAt(t); ox = -CX + PR * Math.cos(th); oz = ZR - PR * Math.sin(th); oh = th; wp = th * PR / 0.3; }
  else { const u = clamp((t - 21.8) / 1.6); ox = lerp(-4.8, oxRest[0], u); oz = lerp(oxRest[1] + 0.05, oxRest[1], u); oh = lerp(-Math.PI / 2, oxRest[2] - 2 * Math.PI, s5((t - 22.9) / 0.6)); wp = u * 14; }
  setOx(ox, oz, oh, wp, ovis);
  // cane
  setCane(caneAt(t));
  // yard props
  if (YARD.visible) { const chewing = t < 9.5; YCANE.visible = chewing; FM.bones.RightHand.getWorldPosition(HAND); YCANE.position.copy(HAND).add(V3(0, 0.33, 0.02)); YCANE.rotation.set(0.25, 0, -0.2); YCANE.scale.y = 1 - 0.25 * clamp((t - 5.2) / 4);
    BOWLJ.scale.setScalar(0.25 + 0.15 * clamp((t - 5.5) / 3.5));
    const hold = t > 10.2; ROCK.visible = true; if (hold && t < 12.6) { FM.bones.RightHand.getWorldPosition(HAND); const lh = new THREE.Vector3(); FM.bones.LeftHand.getWorldPosition(lh); ROCK.position.copy(HAND).add(lh).multiplyScalar(0.5); } else ROCK.position.set(YX + 0.5, 0.12, 0.62);
    const sp = clamp((t - 11.0) / 0.5) * 0.6 + clamp((t - 11.8) / 0.5) * 0.4; STAIN.scale.setScalar(0.001 + 0.35 * sp); STAIN.visible = sp > 0.01; SMASHC.scale.set(1, t > 11.0 ? 0.55 : 1, 1); SMASHC.position.y = t > 11.0 ? 0.025 : 0.045;
    const sv = clamp((t - 11.2) / 1.6); SEEP.scale.set(0.25 + 0.2 * sv, 0.05 + 0.45 * sv, 1); SEEP.position.y = -0.02 - 0.42 * sv; SEEP.visible = sv > 0.01;
    for (let i = 0; i < 40; i++) { const d = PD[i]; let vis = false; for (const ti of [11.0, 11.8]) { const tt = t - ti; if (tt > 0 && tt < 0.55) { const ang = d.o * 40; const vr = 0.5 + 0.9 * d.sp, vy = 0.6 + 1.2 * Math.abs(d.sz);
      _p.set(YX + 0.75 + Math.cos(ang) * vr * tt, 0.05 + vy * tt - 4.9 * tt * tt, 0.5 + Math.sin(ang) * vr * tt * 0.6); if (_p.y > 0) vis = true; } }
      _s.setScalar(vis ? 1 : 0.0001); _m.compose(_p, _q, _s); SPL.setMatrixAt(i, _m); } SPL.instanceMatrix.needsUpdate = true; SPL.visible = true;
    for (let i = 0; i < 8; i++) { const tt = t - 9.15; const vis = tt > 0 && tt < 0.6; FM.bones.Head.getWorldPosition(HAND); _p.set(HAND.x + 0.1 + tt * (0.4 + i * 0.05), HAND.y - 0.1 + tt * 0.3 - 4.9 * tt * tt, HAND.z + 0.15 + (i - 4) * 0.02); _s.setScalar(vis ? 1 : 0.0001); _m.compose(_p, _q.setFromEuler(_e.set(i, i * 2, 0)), _s); BITS.setMatrixAt(i, _m); } BITS.instanceMatrix.needsUpdate = true; BITS.visible = true;
  } else { SPL.visible = BITS.visible = false; }
  // dust when rollers rise
  for (let i = 0; i < 40; i++) { const d = PD[i + 40]; const k = i % 2; const tt = t - (14.9 + 0.4 * k); const vis = tt > 0 && tt < 1.6 && !hook; const sp = DUSTS[i]; sp.visible = vis; if (!vis) continue;
    sp.position.set((k ? CX : -CX) + Math.cos(d.o * 40) * (0.35 + tt * 0.6), 0.1 + tt * 0.3 * d.sp, ZR + Math.sin(d.o * 40) * (0.35 + tt * 0.6)); sp.scale.setScalar(0.3 + tt * 0.6); sp.material.opacity = 1 - tt / 1.6; }
  // juice
  const ph = flowPhase(t); let rh = 0, rt = 1, bh = 0, bt = 1, ph3 = 0, pt3 = 1;
  if (ph) { rh = clamp((t - ph.on) / 0.35); rt = clamp((t - ph.off) / 0.35); bh = clamp((t - ph.on - 0.3) / 1.0); bt = clamp((t - ph.off - 0.3) / 1.0); ph3 = clamp((t - ph.on - 1.3) / 0.35); pt3 = clamp((t - ph.off - 1.3) / 0.35); }
  RIVS.forEach(m => setRange(m, rh, rt)); setRange(RIB, bh, bt); setRange(PIPEJ, ph3, pt3);
  if (!MILL.visible) { RIVS.forEach(m => m.visible = false); }
  const pl = clamp(rh * 3) * (1 - bt); POOL.scale.set(0.001 + 0.14 * pl, 1, 0.001 + 0.09 * pl); POOL.visible = pl > 0.01 && MILL.visible;
  const lv = jarAt(t); setJar(lv); const y1 = lerp(JY0 + JW, JY1 - 0.1, lv); const fa = ph3 * (1 - pt3); FALLJ.visible = fa > 0.02 && (JY1 - y1) > 0.02; FALLJ.scale.set(0.02 * fa, JY1 - Math.max(y1, JY0), 0.02 * fa); FALLJ.position.set(JX, (JY1 + Math.max(y1, JY0)) / 2, ZC - 0.02);
  const squeezing = (() => { const c = caneAt(t); return c.alpha > 0.5 && c.gapF > 0.5 && c.tip < 0.02 && c.tip + c.L > 0.02; })();
  for (let i = 0; i < NP; i++) { const d = PD[i]; const per = 0.55; const u = ((t / per + d.o) % 1); const born = t - u * per; let vis = false;
    if (i < 50 && MILL.visible) { const c = caneAt(born); const ok = c.alpha > 0.5 && c.gapF > 0.5 && c.tip < 0.02 && c.tip + c.L > 0.02; if (ok) { const tt = u * per; const side = d.sx > 0 ? 1 : -1; const top = d.sz > 0;
      _p.set(side * (0.03 + 0.08 * d.sp * tt), CY + (top ? 0.08 : -0.06) + (top ? 0.1 : 0) * tt - 4.9 * tt * tt, ZR + 0.06 + 0.1 * Math.abs(d.sz) + 0.12 * tt); if (_p.y > RB) { vis = true; _s.set(0.8, Math.min(2.5, 1 + 6 * tt), 0.8); } } }
    if (!vis) _s.setScalar(0.0001); _m.compose(_p, _q, _s); DROPS.setMatrixAt(i, _m); } DROPS.instanceMatrix.needsUpdate = true;
  // overlays
  const aw = win(t, 24.5, 27.6, 0.3, 0.4); ARCS.forEach((g, k) => { g.visible = aw > 0.01; WHITE.opacity = aw; g.rotation.y = (k ? 1 : -1) * 0; g.children.forEach(c => c.rotation.z = 0); g.rotation.y = (k === 0 ? 1 : -1) * (t * 1.2 % (Math.PI * 2)); });
  const cw = win(t, 32.0, 35.7, 0.3, 0.4); CHEV_M.opacity = cw; CHEVS.forEach((m, i) => { m.visible = cw > 0.01; const u = ((i / CHEVS.length) + t * 0.18) % 1; PATHC.getPointAt(u, _p); m.position.copy(_p); PATHC.getTangentAt(u, _s); m.quaternion.setFromUnitVectors(V3(0, 1, 0), _s); });
  showLabel('gap', V3(0, CY + 0.42, ZR + 0.3), win(t, 17.1, 19.0, 0.25, 0.3)); showLabel('teeth', V3(0, RT + 0.35, ZR), win(t, 20.0, 21.6, 0.25, 0.3));
  showLabel('p2', V3(0, CY + 0.5, ZR + 0.2), win(t, 36.6, 38.1, 0.2, 0.3)); showLabel('p3', V3(0, CY + 0.5, ZR + 0.2), win(t, 38.95, 40.4, 0.2, 0.3));
  // fire
  setFire(t, 0.35 + 0.65 * sstep(41.6, 42.0, t) * (1 - 0.3 * sstep(44, 46, t)));
  FIRE.visible = t < 4.75 || t > 14.5;
  // farmer
  farmerAt(t);
  // subtitle
  let cap = ''; for (let i = 0; i < TL.subs.length; i++) { const s = TL.subs[i], nx = TL.subs[i + 1]; const end = nx && nx.line === s.line ? nx.s : s.e + 0.25; if (t >= s.s - 0.05 && t < end) cap = s.t; } capEl.textContent = cap;
}
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new OutputPass());
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); composer.render(); renderer.getContext().finish(); return true; };
await TEX_READY; await document.fonts.ready; apply(0); window.__ready = true;
