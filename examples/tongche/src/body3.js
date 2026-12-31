// ---------------- scene control ----------------
const CUTS = [0, 6.6, 13.2, 17.93, 23.85, 31.85, 41.9, 45.6];
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');
const hemi = scene.children.find(o => o.isHemisphereLight);
const KEEP = new Set([WHEEL, SUP, TROUGH, PIN, dropIM, splashIM, ...ENDING]);
const ENV = RIV.children.filter(o => !KEEP.has(o));
const heroMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFB040'), roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, emissive: new THREE.Color('#A04800') });
tubes.forEach(tb => { tb.g.userData.p0 = tb.g.position.clone(); });
function setLights(mode) {
  if (mode === 'sunset') { scene.background = BG_SUNSET; key.color.set('#FFB070'); key.intensity = 2.6; hemi.color.set('#FFD9B0'); hemi.groundColor.set('#8A5A3A'); hemi.intensity = 1.0; fill.intensity = 0.35; }
  else { scene.background = mode === 'studio' ? BG_STUDIO : BG_DAY; key.color.set('#FFE6C4'); key.intensity = 2.3; hemi.color.set('#FFF1DC'); hemi.groundColor.set('#9C7B5E'); hemi.intensity = 1.25; fill.intensity = 0.6; }
}
function flowPhase(t) { return 0.12 * t + 0.3 * Math.max(0, Math.min(t, 41.9) - 27.88); }
function chanOn(t) { if (t < 41.9) return 1; if (t < 45.6) return 1 - s5((t - 43.9) / 1.0); return s5((t - 46.4) / 0.8); }

const WARP = await (await fetch('warp.json')).json();
function warp(x) { for (let i = 0; i < WARP.length - 1; i++) { const [a0, b0] = WARP[i], [a1, b1] = WARP[i + 1]; if (x <= a1) return b0 + (b1 - b0) * clamp((x - a0) / (a1 - a0)); } return WARP[WARP.length - 1][1] + (x - WARP[WARP.length - 1][0]); }
function apply(tn) {
  const t = warp(tn);
  ai = ti = pi = 0;
  let seg = 0; for (let i = 0; i < CUTS.length; i++) if (t >= CUTS[i]) seg = i;
  const ts = t - CUTS[seg];
  RIV.visible = PPL.visible = BOOK.visible = false;
  // reset river-world defaults
  ENV.forEach(o => o.visible = true); SUP.visible = true; WEIR.visible = true; ENDING.forEach(o => o.visible = false); PIN.visible = false; SUP.position.set(0, 0, 0); TROUGH.position.set(0, 0, 0);
  P_TUBE.position.set(0, 0, 0); P_PAD.position.set(0, 0, 0); tubes.forEach(tb => tb.g.position.copy(tb.g.userData.p0));
  waterM.opacity = 0.86; setLights('day');
  riverTex.offset.x = -flowPhase(t); chanTex.offset.y = t * 0.9;
  const co = chanOn(t); chanWater.visible = boxWater.visible = outflow.visible = co > 0.05;
  // weir: built from 24.7
  weirStones.forEach(st => { const k = s5((t - 24.7 - st.userData.d * 0.9) / 0.45); st.position.y = st.userData.y0 - 1.7 * (1 - k); st.visible = k > 0.001; });

  if (seg === 1) {
    PPL.visible = true; shadowAt(V3(60, 0, 0), 7);
    const k0 = s5((t - 9.25) / 1.1); tileMats[0].color.set('#C9B58A').lerp(new THREE.Color('#8FC2BE'), k0);
    tiles.forEach((tl, i) => { const k = i === 0 ? 1 : easeOutBack(clamp((t - 10.75 - i * 0.055) / 0.3)); const s = Math.max(0.001, k); tl.scale.set(s, s, s); tl.userData.seeds.visible = i === 0 ? true : k > 0.05; tl.userData.seeds.scale.set(1, i === 0 ? 1 : s, 1); if (i > 0) tileMats[i].color.set('#8FC2BE');
      const f = folks[i]; const fk = i === 0 ? 1 : easeOutBack(clamp((t - 11.75 - i * 0.04) / 0.28)); f.scale.setScalar(Math.max(0.001, fk)); f.position.y = 0.12 + (i === 0 ? 0.07 * Math.abs(Math.sin(t * 6)) : 0); });
    treadle.visible = true;
    const pull = s5((t - 10.7) / 1.4);
    const c = V3(lerp(57.3, 60, pull), lerp(0.4, 0, pull), lerp(-3.0, -0.2, pull));
    orbit(c, lerp(6.5, 17.5, pull), lerp(0.55, 0.35, pull), lerp(0.45, 0.95, pull), 32, c);
    // label on tile 0
    if (t > 9.25) { const p = project(V3(57.375, 0.2, -3.5)); label([p[0], p[1] + 20], '5亩', win(t, 9.3, 11.4, 0.2, 0.3), 60, '#FFC940'); }
  } else {
    RIV.visible = true;
    let drops = 1, xr = false;
    if (seg === 2) {
      const k = s5(ts / 4.73); const c = V3(0.2, 1.9, 0); orbit(c, lerp(19, 14.5, k), lerp(0.15, 0.5, k), lerp(0.04, 0.12, k), 32, c); shadowAt(V3(0, 1.5, 0), 6);
    } else if (seg === 0) {
      const pull = s5((t - 0.5) / 2.9); const c = V3(lerp(-1.1, 0.2, pull), lerp(TY - 0.1, 1.7, pull), lerp(0.5, 0, pull));
      orbit(c, lerp(4.2, 17.5, pull), lerp(0.7, 0.5, pull) + 0.03 * t, lerp(0.3, 0.16, pull), 32, c); shadowAt(V3(0, 1.5, 0), 6);
    } else if (seg === 3) {
      setLights('studio'); ENV.forEach(o => o.visible = false); drops = 0; chanWater.visible = boxWater.visible = false;
      const e = s5((t - 18.1) / 1.0) * (1 - s5((t - 23.0) / 0.8));
      P_TUBE.position.z = 1.5 * e; P_PAD.position.z = -1.35 * e; tubes.forEach(tb => tb.g.position.copy(tb.g.userData.p0).multiplyScalar(1 + 0.22 * e)); TROUGH.position.set(0.9 * e, 0.5 * e, 1.6 * e); SUP.position.y = -1.3 * e;
      orbit(V3(0, 1.8, 0.3), 19.5, 0.75 - 0.25 * s5(ts / 6), 0.22, 32, V3(0, 1.8, 0.3)); shadowAt(V3(0, 1.5, 0), 7);
      const l1 = win(t, 20.19, 23.0, 0.2, 0.3), l2 = win(t, 21.15, 23.0, 0.2, 0.3), l3 = win(t, 22.16, 23.0, 0.2, 0.3);
      if (l1 > 0) { const p = project(worldOf(WHEEL, 0, 0, 0)); label([p[0], p[1] + 20], '大木轮', l1, 60, '#FFC940'); }
      if (l2 > 0) { const p = project(worldOf(tubes[3].g, 0, TL_, 0)); label([p[0] + 40, p[1] - 30], '竹筒', l2, 60, '#A8E66A'); }
      if (l3 > 0) { const p = project(worldOf(TROUGH, -1.1, TY + 0.1, 0.42)); label([p[0] - 30, p[1] - 40], '木槽', l3, 60, '#FFC940'); }
    } else if (seg === 4) {
      const k = s5((t - 27.6) / 2.4); const c = V3(lerp(-3.2, -0.2, k), lerp(0.4, 1.4, k), 0);
      orbit(c, lerp(19.5, 15, k), lerp(0.95, 0.62, k), lerp(0.62, 0.32, k), 32, c); shadowAt(V3(-2, 0.5, 0), 8);
      const fa = win(t, 27.9, 31.8, 0.25, 0.3);
      if (fa > 0) { for (const s of [-1, 0, 1]) { const p0 = project(V3(-8.5, 0.05, s * 1.3)), p1 = project(V3(-3.4, 0.05, s * 0.35)); arrow(p0, p1, 34, '#4FC3E8', fa * s5((t - 27.9 - Math.abs(s) * 0.1) / 0.3)); } }
      const pa = win(t, 29.0, 31.8, 0.25, 0.3);
      if (pa > 0) { const p0 = project(V3(-1.7, -0.25, 0.4)), p1 = project(V3(-0.1, -0.55, 0.4)); arrow(p0, p1, 44, '#FF5148', pa); label([p1[0] + 30, p1[1] + 80], '冲叶板', pa, 48); }
      const ra = win(t, 30.2, 31.8, 0.2, 0.3); if (ra > 0) { const cc = V3(0, CY, 0.3); const pts = []; for (let i = 0; i <= 16; i++) { const a = -0.3 + i / 16 * 1.6 + (t - 30.2) * 1.5; pts.push(project(V3(Math.cos(a) * 1.2, CY + Math.sin(a) * 1.2, 0.35))); } poly(pts, ra, '#FF8A2A', 14); }
    } else if (seg === 5) {
      xr = true; waterM.opacity = 0.55;
      const th = thetaAt(t); const hm = worldOf(tubes[0].g, 0, TL_ * 0.5, 0); SUP.visible = false; xr = false;
      const intro = 1 - s5((t - 32.0) / 1.5); const c = hm.clone().lerp(V3(0.3, CY, 0), 0.6 * intro);
      { const cp = c.clone().add(V3(1.0 + 2.0 * intro, 0.35 + 0.6 * intro, 4.6 + 5.0 * intro)); cp.y = Math.max(cp.y, 0.9); camLook(cp, c, 34); } WEIR.visible = false; shadowAt(V3(0, 1.8, 0), 5);
      const hb = tubes[0];
      const aa = win(t, 33.9, 35.25, 0.2, 0.2);
      if (aa > 0) { const b = worldOf(hb.g, 0, 0, 0), m = worldOf(hb.g, 0, TL_, 0), cc = worldOf(WHEEL, 0, 0, 0.0); const ext = b.clone().sub(cc).normalize().multiplyScalar(0.8).add(b);
        poly([project(cc), project(ext)], aa * 0.9, '#FFFFFF', 7); poly([project(b), project(m)], aa, '#FF8A2A', 14); label([project(m)[0] + 70, project(m)[1]], '斜绑', aa, 50, '#FFC940'); }
    } else if (seg === 6) {
      PIN.visible = true; const pk = s5((t - 42.95) / 0.8); PIN.position.set(-1.45, CY - 0.55, lerp(-2.4, 0.05, pk)); pinGlow.material.opacity = 0.5 * win(t, 42.95, 45.0, 0.2, 0.4) * (0.7 + 0.3 * Math.sin(t * 10));
      drops = 1 - s5((t - 43.85) / 0.7);
      const c = V3(-1.1, CY - 0.3, -0.5); orbit(c, 7.6 - 0.6 * s5(ts / 3.7), -2.2, 0.28, 32, c); shadowAt(V3(-1, 1.5, 0), 5);
      if (t > 43.75 && t < 44.5) camera.position.x += 0.04 * Math.sin(t * 60) * Math.exp(-(t - 43.75) * 6);
    } else if (seg === 7) {
      setLights('sunset'); ENDING.forEach(o => o.visible = true); drops = s5((t - 46.2) / 0.8);
      const k = s5(ts / 9.9); const c = V3(lerp(0.5, 7.5, k), lerp(1.8, 1.4, k), 0);
      orbit(c, lerp(15, 30, k), lerp(0.55, 0.42, k), lerp(0.14, 0.3, k), 32, c); shadowAt(V3(6, 1.5, 0), 14);
    }
    setWheel(t, { xray: xr, drops });
    if (seg === 5) tubes[0].body.material = heroMat;
  }
  badgeEl.style.opacity = (win(t, 0.15, 3.5, 0.25, 0.25) + sstep(52.6, 53.0, t)).toFixed(3);
  let f = 0; for (let i = 1; i < CUTS.length; i++) { const a = t - CUTS[i]; if (a >= 0 && a < 0.18) f = Math.max(f, (1 - a / 0.18) * 0.7); }
  const end = sstep(TL.duration - 0.5, TL.duration, tn); flashEl.style.background = end > 0 ? '#2A1D14' : '#FFF8EC'; flashEl.style.opacity = Math.max(f, end).toFixed(3);
  for (let k = ai; k < ARW.length; k++) ARW[k].setAttribute('opacity', 0); for (let k = ti; k < TXT.length; k++) TXT[k].setAttribute('opacity', 0); for (let k = pi; k < PL.length; k++) PL[k].setAttribute('opacity', 0);
  headlines(t); captions(tn);
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); apply(t); renderer.render(scene, camera); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await document.fonts.load('700 60px SER'); await document.fonts.ready;
drawPage(0, 0);
window.__ready = true;
