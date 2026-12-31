// ---------------- control ----------------
const CUTS = [0, 3.0, 6.0, 10.0, 13.0, 19.0, 25.0, 29.0, 33.0, 38.0, 43.0];
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');
const KEYS = [[0, 1], [0.22, 1], [1.1, -1], [1.6, -1], [2.5, 1], [13.25, 1], [18.5, -1], [20.2, -1], [24.8, 1], [25.2, 1], [26.6, -1], [26.8, -1], [28.4, 1], [29.2, 1], [33.2, 0.05], [34.6, 0.05], [36.3, -1], [36.45, -1], [37.9, 0.4],
  [38.6, 1], [39.5, -0.9], [39.7, -0.9], [40.6, 0.9], [40.8, 0.9], [41.7, -0.9], [41.9, -0.9], [42.8, 0.9], [45, 0.9]];
function pist(t) { if (t <= KEYS[0][0]) return KEYS[0][1]; for (let i = 0; i < KEYS.length - 1; i++) { const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; if (t <= t1) return a + (b - a) * s5((t - t0) / (t1 - t0)); } return KEYS[KEYS.length - 1][1]; }
const vel = t => (pist(t + 0.004) - pist(t - 0.004)) / 0.008;
// direction history
const DT = 1 / 120, NSTEP = Math.ceil(46 / DT); const DIR = new Int8Array(NSTEP), FLIPT = new Float32Array(NSTEP), FLOW = new Float32Array(NSTEP);
{ let d = 1, ft = -9, fl = 0; for (let k = 0; k < NSTEP; k++) { const t = k * DT, v = vel(t); if (Math.abs(v) > 0.06) { const s = Math.sign(v); if (s !== d) { d = s; ft = t; } } fl += Math.abs(v) * DT; DIR[k] = d; FLIPT[k] = ft; FLOW[k] = fl; } }
const idx = t => clamp(Math.round(t / DT), 0, NSTEP - 1);
window.__flips = []; for (let k = 1; k < NSTEP; k++) if (DIR[k] !== DIR[k - 1]) window.__flips.push(+(k * DT).toFixed(3));
function flapAngle(t) {
  if (t >= 11.7 && t < 13.0) { const a = s5((t - 11.95) / 0.15) - s5((t - 12.55) / 0.15); return lerp(-0.55, 0.55, a); }
  const k = idx(t); const d = DIR[k], ft = FLIPT[k]; const tgt = d < 0 ? 0.55 : -0.55; return lerp(-tgt, tgt, s5((t - ft) / 0.12));
}
// path helper
function pathPt(P, u, out) { let tot = 0; const Ls = []; for (let i = 0; i < P.length - 1; i++) { const l = P[i].distanceTo(P[i + 1]); Ls.push(l); tot += l; } let d = u * tot; for (let i = 0; i < Ls.length; i++) { if (d <= Ls[i]) return out.copy(P[i]).lerp(P[i + 1], d / Ls[i]); d -= Ls[i]; } return out.copy(P[P.length - 1]); }
const R = rng(5); const PR = []; for (let k = 0; k < NP; k++) PR.push([R(), R(), R(), R()]);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), tmp = V3(0, 0, 0), col = new THREE.Color();
function particles(t, o) {
  const px = pist(t), v = vel(t), sp = Math.abs(v), k = idx(t), d = DIR[k], tau = t - FLIPT[k], flow = FLOW[k];
  let n = 0; const put = (p, c, s = 1) => { if (n >= NP) return; s4.setScalar(s); m4.compose(p, q4, s4); PIM.setMatrixAt(n, m4); PIM.setColorAt(n, c); n++; };
  // chamber fill
  if (o.fill > 0.01) {
    const cL = d < 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
    const cR = d > 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
    for (let i = 0; i < 300; i++) { if (i % 3 === 2) continue; const [a, b, c, e] = PR[i]; const left = i < 150; const x0 = left ? BX0 + 0.06 : px + 0.08, x1 = left ? px - 0.08 : BX1 - 0.06;
      if (x1 - x0 < 0.02) continue; tmp.set(lerp(x0, x1, a) + 0.02 * Math.sin(t * 3 + e * 9), lerp(BY0 + 0.08, BY1 - 0.08, b), lerp(-BZ + 0.08, BZ - 0.08, c)); put(tmp, left ? cL : cR, 0.75 * o.fill); }
  }
  // exhaust stream
  if (o.flow > 0.01 && sp > 0.05) {
    const side = d < 0 ? -1 : 1; const src = side < 0 ? lerp(BX0 + 0.15, px - 0.1, 0.4) : lerp(px + 0.1, BX1 - 0.15, 0.6);
    const P = [V3(src, 1.6, 0), V3(side * PORT_X, BY0 + 0.05, 0), V3(side * PORT_X, 0.72, 0), V3(0, 0.72, 0), V3(0, DUCT_Y0, 0), V3(0, DUCT_Y0 - 0.8, 0), V3(0, DUCT_Y0 - 1.5, 0)];
    for (let i = 300; i < 560; i++) { const [a, b, c, e] = PR[i]; if (a > sp / 1.1) continue; const u = (b + flow * 0.55) % 1; pathPt(P, u, tmp); tmp.x += (c - 0.5) * 0.12; tmp.z += (e - 0.5) * 0.3; const fade = 1 - s5((u - 0.85) / 0.15); put(tmp, C_OUT, 0.8 * o.flow * fade); }
  }
  // intake stream
  if (o.flow > 0.01 && sp > 0.05) {
    const side = d < 0 ? 1 : -1; const wall = side > 0 ? BX1 : BX0;
    for (let i = 560; i < 760; i++) { const [a, b, c, e] = PR[i]; if (a > sp / 1.1) continue; const u = (b + flow * 0.5) % 1; const inside = side > 0 ? Math.max(px + 0.15, wall - 0.9) : Math.min(px - 0.15, wall + 0.9);
      const P = [V3(wall + side * 1.0, DOOR_Y + (c - 0.5) * 0.25, (e - 0.5) * 0.4), V3(wall, DOOR_Y + (c - 0.5) * 0.2, (e - 0.5) * 0.35), V3(inside, DOOR_Y + (c - 0.5) * 0.7, (e - 0.5) * 0.8)];
      pathPt(P, u, tmp); const fin = s5(u / 0.15) * (1 - s5((u - 0.85) / 0.15)); put(tmp, C_IN, 0.8 * o.flow * fin); }
  }
  // leak over the piston top edge
  if (o.leak > 0.01 && sp > 0.03) {
    for (let i = 760; i < 830; i++) { const [a, b, c, e] = PR[i]; if (a > o.leak) continue; const u = (b + flow * 1.2) % 1; const s = -d; // from compressing side to expanding side
      tmp.set(px - s * 0.35 + s * 0.7 * u, BY1 - 0.12 + 0.1 * Math.sin(u * Math.PI), (c - 0.5) * 0.9); put(tmp, C_OUT, 0.9 * Math.sin(u * Math.PI) ** 0.5); }
  }
  PIM.count = n; PIM.instanceMatrix.needsUpdate = true; PIM.instanceColor.needsUpdate = true;
}
function setPanels(open, opaque, frontFade, topOpen, topFade) {
  const top = panels.top, fr = panels.front;
  top.position.copy(top.userData.p0).add(V3(0, 1.4 * topOpen, -0.3 * topOpen)); top.rotation.x = -0.6 * topOpen;
  fr.position.copy(fr.userData.p0).add(V3(0, 0.2 * open, 1.6 * open)); fr.rotation.x = 0.5 * open;
  for (const [nm, g] of Object.entries(panels)) { const m = panelMat[nm]; let op = lerp(0.22, 1.0, opaque); if (nm === 'front') op *= (1 - frontFade); if (nm === 'top') op *= (1 - topFade); m.opacity = op; m.depthWrite = op > 0.95; g.visible = op > 0.01; g.userData.edge.material.opacity = 0.9 * (nm === 'front' ? 1 - frontFade : (nm === 'top' ? 1 - topFade : 1)); }
  ductMat.opacity = lerp(0.26, 1, opaque);
}
function apply(t) {
  ai = ti = pi = 0;
  let seg = 0; for (let i = 0; i < CUTS.length; i++) if (t >= CUTS[i]) seg = i;
  const ts = t - CUTS[seg];
  BEL.visible = seg < 10; LOOM.visible = seg === 10;
  scene.background = seg === 9 ? BG_KITCHEN : (seg === 10 ? BG_LOOM : BG_STUDIO);
  const px = pist(t), v = vel(t), sp = Math.abs(v), d = DIR[idx(t)];
  PIST.position.x = px;
  // doors & flap
  let dl = clamp(v / 1.1) * 0.95, dr = clamp(-v / 1.1) * 0.95;
  if (seg === 3) { dl = 0.8 * (s5((t - 10.3) / 0.25) - s5((t - 10.85) / 0.25)); dr = 0.8 * (s5((t - 10.9) / 0.25) - s5((t - 11.45) / 0.25)); }
  doorL.rotation.z = dl; doorR.rotation.z = -dr; FLAP.rotation.z = flapAngle(t);
  // panels
  const open = s5((t - 6.25) / 0.55) * (1 - s5((t - 38.15) / 0.8)); const opaque = s5((t - 38.5) / 0.8); const ff = s5((t - 6.5) / 0.5) * (1 - s5((t - 38.15) / 0.6));
  const topOpen = s5((t - 6.25) / 0.55) * (1 - s5((t - 28.6) / 0.6)); const tf = s5((t - 6.5) / 0.5) * (1 - s5((t - 28.6) / 0.5));
  setPanels(open, opaque, ff, topOpen, tf);
  // feathers
  const ring = (t < 29.05) ? 1 : (t < 34.0 ? 0 : 1);
  FEATH.visible = ring > 0; feathers.forEach((f, i) => { const k = t >= 34.0 && t < 35 ? easeOutBack(clamp((t - 34.0 - (i % 30) * 0.008) / 0.3)) : 1; f.scale.setScalar(Math.max(0.001, k)); f.rotation.y = 0.15 * Math.sin(t * 6 + i) * (sp > 0.1 ? 1 : 0.2); });
  pistonBoard.scale.set(1, (t >= 29.0 && t < 34.0) ? 0.93 : 1, (t >= 29.0 && t < 34.0) ? 0.93 : 1);
  fallFeather.visible = t >= 33.35 && t < 34.05; if (fallFeather.visible) { const u = (t - 33.35) / 0.7; fallFeather.position.set(px + 0.25 * Math.sin(u * 6), lerp(3.0, BY1 + 0.05, s5(u)), 0.35 + 0.1 * Math.cos(u * 5)); fallFeather.rotation.set(0.6 * Math.sin(u * 7), u * 3, 1.2 + 0.4 * Math.sin(u * 5)); }
  // tints
  const tl = win(t, 7.1, 9.9, 0.3, 0.3), tr = win(t, 8.0, 9.9, 0.3, 0.3);
  tintL.material.opacity = 0.22 * tl; tintR.material.opacity = 0.22 * tr; tintR.material.color.set('#FF8A2A');
  tintL.scale.x = Math.max(0.01, px - 0.05 - BX0); tintL.position.set((BX0 + px - 0.05) / 2, (BY0 + BY1) / 2, 0); tintR.scale.x = Math.max(0.01, BX1 - px - 0.05); tintR.position.set((px + 0.05 + BX1) / 2, (BY0 + BY1) / 2, 0);
  // highlights
  hiDoorL.material.opacity = 0.55 * win(t, 10.3, 12.95, 0.15, 0.3) * (0.7 + 0.3 * Math.sin(t * 10)); hiDoorR.material.opacity = 0.55 * Math.max(win(t, 10.9, 12.95, 0.15, 0.3), win(t, 16.1, 17.9, 0.15, 0.3)) * (0.7 + 0.3 * Math.sin(t * 10));
  hiDoorL.rotation.z = 0; hiFlap.material.opacity = 0.55 * Math.max(win(t, 11.7, 12.95, 0.15, 0.3), win(t, 20.0, 21.9, 0.15, 0.3)) * (0.7 + 0.3 * Math.sin(t * 10));
  // particles
  const fill = seg >= 9 ? 1 - s5((t - 38.2) / 0.5) : 1; const flow = seg === 1 || seg === 2 || seg === 3 ? 0 : (seg >= 9 ? 1 - s5((t - 38.2) / 0.5) : 1);
  const leak = seg === 7 ? 0.9 : (seg === 8 ? (t < 34.1 ? 0.9 : 0.12) : 0);
  const zoomF = Math.max(s5((t - 11.55) / 0.3) * (t < 13 ? 1 : 0), s5((t - 19.7) / 0.3) * (1 - s5((t - 21.85) / 0.3)) * (seg === 5 ? 1 : 0));
  particles(t, { fill: (seg >= 7 && seg <= 8 ? 0.6 : fill) * (1 - zoomF), flow, leak });
  // kitchen
  STOVE.visible = HANDS.visible = pipeToStove.visible = seg === 9; nozzle.visible = seg !== 9; outletPipe.visible = true;
  if (seg === 9) { const lvl = clamp(0.35 + 0.18 * (t - 38.4) + 0.25 * sp, 0, 1.3); flames.forEach((f, i) => { const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 2.1) * Math.sin(t * 7.3 + i); f.scale.set(1, (0.5 + lvl) * (0.8 + 0.3 * fl), 1); f.position.y = 0.1 + 0.15 * (0.5 + lvl) * 0.5; }); fireLight.intensity = 3 * lvl; 
    const hp = worldOf(HANDLE, 0, 0, 0).sub(BEL.position); arms.forEach(a => a.position.set(hp.x, hp.y, a.userData.z)); }
  // cameras
  if (seg === 0) { camLook(V3(0.1 + 0.05 * ts, 1.45, 8.0), V3(0.1, 0.95, 0), 32); shadowAt(V3(0, 1, 0), 4); }
  else if (seg === 1) { const k = s5((ts - 0.3) / 2.4); const c = V3(lerp(0.1, 0.25, k), lerp(0.95, 1.05, k), 0); camLook(c.clone().add(V3(0.1, lerp(0.5, 0.8, k), lerp(8.0, 11.0, k))), c, 32); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 2) { const c = V3(0.25, 1.15, 0); orbit(c, 11.5 - 0.6 * s5(ts / 4), 0.35 - 0.1 * s5(ts / 4), 0.28, 32, c); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 3) { const z = s5((t - 11.55) / 0.5); const c = V3(lerp(0.15, 0, z), lerp(1.1, 0.8, z), 0); orbit(c, lerp(10.8, 4.6, z), lerp(0.22, 0.1, z), lerp(0.2, 0.06, z), 32, c); shadowAt(V3(0, 1, 0), 5); }
  else if (seg === 4 || seg === 6) { const c = V3(0.1, 1.05, 0); const az = seg === 6 ? 0.08 * Math.sin(ts * 0.8) : 0.06; orbit(c, 10.6, az, 0.12, 32, c); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 5) { const z = s5((t - 19.7) / 0.45) * (1 - s5((t - 21.85) / 0.5)); const c = V3(lerp(0.1, 0, z), lerp(1.05, 0.75, z), 0); orbit(c, lerp(10.6, 4.6, z), lerp(0.06, 0.1, z), lerp(0.12, 0.06, z), 32, c); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 7 || seg === 8) { const wide = seg === 8 ? s5((t - 36.3) / 1.2) : 0; const c = V3(px + 0.05, lerp(BY1 - 0.2, 1.5, wide), lerp(0.15, 0, wide)); camLook(c.clone().add(V3(lerp(1.5, 1.2, wide), lerp(1.3, 1.0, wide), lerp(3.2, 9.0, wide))), c, 32); shadowAt(V3(px, 1.5, 0), 3); }
  else if (seg === 9) { const k = s5((t - 38.1) / 1.6); const c = V3(lerp(0.3, 0.75, k), lerp(1.3, 0.8, k), lerp(0, 0.9, k)); orbit(c, lerp(9, 13.5, k), lerp(0.1, 0.3, k), lerp(0.2, 0.42, k), 32, c); shadowAt(V3(-1, 1, 0), 7); }
  else { const c = V3(60, 1.25, 0); camLook(V3(60.3, 1.6, 8.6), c, 32); shadowAt(c, 4);
    const u = s5((t - 43.0) / 1.15); shuttle.position.x = lerp(-2.6, 2.6, u); const rows = Math.floor(clamp((t - 43.1) / 1.6) * CLOTH_R + 0.0001);
    let n = 0; for (let r = 0; r < CLOTH_R; r++) for (let c2 = 0; c2 < CLOTH_C; c2++) { const vis = r < rows || (r === rows && (c2 / CLOTH_C) < ((t - 43.1) / 1.6 * CLOTH_R - rows)); if (!vis) continue; m4.makeTranslation(-1.7 + c2 * 0.103, -0.25 + r * 0.103, 0.03); clothIM.setMatrixAt(n, m4); clothIM.setColorAt(n, clothC[r * CLOTH_C + c2]); n++; }
    clothIM.count = n; clothIM.instanceMatrix.needsUpdate = true; if (clothIM.instanceColor) clothIM.instanceColor.needsUpdate = true; }
  // overlays
  const chamberLbl = (seg === 4 || seg === 5) && sp > 0.08 && !(seg === 5 && t < 22.0);
  if (chamberLbl) { const a = clamp(sp / 0.4); const lx = (BX0 + px) / 2, rx = (px + BX1) / 2; const pl = project(V3(lx, BY1 + 0.35, 0)), pr = project(V3(rx, BY1 + 0.35, 0));
    label(pl, d < 0 ? '吹' : '吸', a, 64, d < 0 ? '#FF8A2A' : '#4FC3E8'); label(pr, d < 0 ? '吸' : '吹', a, 64, d < 0 ? '#4FC3E8' : '#FF8A2A'); }
  if (seg === 6) { const a = clamp(sp / 0.5); if (a > 0.02) { const p0 = project(V3(px, BY1 - 0.25, BZ)), p1 = project(V3(px + Math.sign(v) * 0.8, BY1 - 0.25, BZ)); arrow(p0, p1, 40, '#FF5148', a); } }
  if (seg === 6 || seg === 4 || seg === 5) { const a = 0.35 + 0.65 * clamp(sp / 0.5); const p0 = project(V3(0, DUCT_Y0 - 0.35, 0.3)), p1 = project(V3(0, DUCT_Y0 - 1.1, 0.3)); if (!(seg === 5 && t > 19.7 && t < 22.2)) arrow(p0, p1, 46, '#FF8A2A', a); }
  const la = win(t, 7.5, 9.95, 0.2, 0.3); if (la > 0) label(project(V3(px, BY1 + 0.25, BZ)), '活塞板', la, 52, '#FFC940');
  const l1 = win(t, 10.3, 11.55, 0.15, 0.2), l2 = win(t, 10.9, 11.55, 0.15, 0.2), l3 = win(t, 11.75, 12.95, 0.15, 0.3);
  if (l1 > 0) label(project(V3(BX0, DOOR_Y - 0.45, BZ)), '进气门', l1, 46, '#FFC940'); if (l2 > 0) label(project(V3(BX1, DOOR_Y - 0.45, BZ)), '进气门', l2, 46, '#FFC940');
  if (l3 > 0) label(project(V3(0, DUCT_Y0 - 0.12, DUCT_Z)), '换向摆门', l3, 46, '#FFC940');
  const lr = win(t, 16.1, 17.9, 0.15, 0.3); if (lr > 0) label(project(V3(BX1 + 0.1, DOOR_Y - 0.5, BZ)), '看这里', lr, 50, '#4FC3E8');
  badgeEl.style.opacity = (win(t, 0.1, 3.0, 0.2, 0.2) + win(t, 38.0, 45.0, 0.3, 0.05)).toFixed(3);
  let f = 0; for (let i = 1; i < CUTS.length; i++) { if (i === 5 || i === 6 || i === 4 || i === 8) continue; const a = t - CUTS[i]; if (a >= 0 && a < 0.16) f = Math.max(f, (1 - a / 0.16) * 0.6); }
  const end = sstep(TL.duration - 0.4, TL.duration, t); flashEl.style.background = end > 0 ? '#2A1D14' : '#FFF8EC'; flashEl.style.opacity = Math.max(f, end).toFixed(3);
  for (let k = ai; k < ARW.length; k++) ARW[k].setAttribute('opacity', 0); for (let k = ti; k < TXT.length; k++) TXT[k].setAttribute('opacity', 0); for (let k = pi; k < PL.length; k++) PL[k].setAttribute('opacity', 0);
  headlines(t); captions(t);
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); apply(t); renderer.render(scene, camera); renderer.getContext().finish(); return true; };
window.__duration = TL.duration; window.__events = window.__flips;
await document.fonts.ready;
window.__ready = true;
