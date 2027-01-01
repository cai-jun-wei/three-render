
// ---------- falling feather ----------
const glowL = new THREE.PointLight(0xFF9A40, 0, 2.2, 2), glowR = new THREE.PointLight(0x5FC8FF, 0, 2.2, 2); glowL.position.set(-0.8, 1.6, 0.4); glowR.position.set(0.8, 1.6, 0.4); scene.add(glowL, glowR);
add(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 20).rotateZ(Math.PI / 2), ironRust, B, -1.9, 0.26, 0); // pipe into stove

// ---------- overlays ----------
const PS = (s) => { const p = TL.phrases.find(q => q.txt.includes(s)); if (!p) throw new Error('phrase ' + s); return p.start; };
const HL = [
  [PS('拉'), 2.92, '<div class="sm">推，出风</div><div class="mid">拉，<span class="r">也</span>出风</div>', 220],
  [PS('那它到底'), 4.85, '<div class="big o">什么时候吸气？</div>', 230],
  [PS('把风箱隔成'), 7.7, '<div class="mid">一块木板 · 两个房间</div>', 250],
  [PS('这三扇'), 10.15, '<div class="mid o">机关：三扇小门</div>', 250],
  [PS('左边把空气'), 15.3, '<div class="mid"><span class="o">左吹</span> · <span class="b">右吸</span></div>', 250],
  [PS('右边吹'), 21.05, '<div class="mid"><span class="b">左吸</span> · <span class="o">右吹</span></div>', 250],
  [PS('活塞来回走'), 23.55, '<div class="mid o">风只往一边走！</div>', 250],
  [PS('漏风怎么办'), 27.05, '<div class="mid r">漏风怎么办？</div>', 250],
  [PS('鸡毛'), 31.2, '<div class="big o">鸡毛！</div>', 220],
  [PS('你有没有'), 35.0, '<div class="mid">你拉过风箱吗？</div>', 250],
  [35.15, 99, '<div class="sm">下集</div><div class="mid o">木织机怎么记住花纹？</div>', 220],
];
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');

// ---------- cameras ----------
const MAIN_P = V3(0.0, 1.7, 12.3), MAIN_L = V3(0.0, 1.34, 0);
const CLOSE_P = V3(0.0, 2.15, 2.7), CLOSE_L = V3(0.0, 2.1, 0);
const WIDE_P = V3(-0.85, 1.6, 16.3), WIDE_L = V3(-0.85, 1.25, 0);
const LOOK = V3(0, 0, 0);
function shake(t, amp) { return V3(amp * Math.sin(t * 91), amp * Math.sin(t * 77 + 1), 0); }
function camAt(t, px) {
  CLOSE_P.x = px; CLOSE_L.x = px;
  let p = MAIN_P.clone(), l = MAIN_L.clone();
  if (t < 2.92) { const s = 0.05 * (Math.exp(-((t - 0.6) ** 2) / 0.02) + Math.exp(-((t - 1.9) ** 2) / 0.02)); p.add(shake(t, s)); }
  else if (t < 4.85) { const u = s5((t - 2.92) / 1.6); p.z = lerp(12.3, 10.8, u); }
  else if (t < 5.6) { const u = s5((t - 4.85) / 0.7); p.z = lerp(10.8, 12.3, u); }
  else if (t >= 23.55 && t < 30.6) { const a = s5((t - 23.55) / 0.9), b = s5((t - 29.4) / 1.1); const w = a * (1 - b); p.lerp(CLOSE_P, w); l.lerp(CLOSE_L, w); }
  else if (t >= 31.2 && t < 35.0) { const u = s5((t - 31.2) / 1.0); p.lerp(WIDE_P, u); l.lerp(WIDE_L, u); const sh = 0.09 * Math.exp(-((t - 34.65) ** 2) / 0.01); p.add(shake(t, sh)); }
  return [p, l];
}

// ---------- apply ----------
const m4b = new THREE.Matrix4();
function fireAt(t, sp) {
  const lvl = clamp(0.35 + 0.22 * (t - 31.3) + 0.3 * clamp(sp), 0, 1.6); const burst = Math.exp(-((t - 34.75) ** 2) / 0.06) * 1.8;
  flames.forEach((f, i) => { const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 2.1) * Math.sin(t * 7.3 + i); const L = lvl + burst; f.scale.set(f.userData.sc * (1 + 0.4 * burst), f.userData.sc * (0.5 + L) * (0.7 + 0.35 * fl), f.userData.sc * (1 + 0.4 * burst)); f.position.y = 0.06 + 0.1 * L; });
  fireLight.intensity = 6 * (lvl + burst * 2); return burst;
}
let MODE = 'main';
function apply(t) {
  tagsReset(); [LEAKBOX, LEAKMARK, PIPBOX, PIPTAG, SPLITLINE, ...SPLIT].forEach(d => d.style.display = 'none'); BURST.style.display = 'none';
  const loom = t >= 35.0; B.visible = !loom; FLOOR.visible = !loom; LOOM.visible = loom;
  const px = pist(t), v = vel(t), sp = Math.abs(v), k = idx(t), d = DIR[k], flow = FLOW[k];
  const kit = t >= 31.2 && t < 35.0; STOVE.visible = kit || t >= 30.6;
  MODE = (t >= 21.05 && t < 23.55) ? 'split' : 'main';
  // front wall
  const off = s5((t - 5.0) / 0.7) * (1 - s5((t - 30.7) / 0.6));
  FRONT.position.z = 1.4 * off; FRONT.position.y = -0.6 * off; FRONT.rotation.x = 1.2 * off; FRONT.visible = off < 0.98;
  FRONTM.forEach(m => { m.material.opacity = 1 - sstep(0.5, 0.95, off); m.material.depthWrite = off < 0.05; });
  FRONT.children.forEach(c => { if (!FRONTM.includes(c)) c.visible = off < 0.05; });
  // mechanism
  const opt = {}; const freeze = t >= 2.92 && t < 10.15;
  if (freeze) opt.noFlow = true;
  if (t >= 7.7 && t < 10.15) { opt.dl = 0.8 * (s5((t - 7.85) / 0.22) - s5((t - 8.4) / 0.22)); opt.dr = 0.8 * (s5((t - 8.65) / 0.2) - s5((t - 9.15) / 0.2)); opt.flap = t > 9.3 ? FA * Math.sin((t - 9.3) * 7) * Math.exp(-(t - 9.3) * 1.5) : FA; }
  if (t < 2.92) opt.noz = true; if (kit) { opt.noz = true; opt.inAmt = 0.0; }
  if (t >= 23.55 && t < 31.2) opt.noFlow = true;
  setMech(t, px, v, d, FLIPT[k], flow, opt);
  // leak + feathers
  const hide = t >= 23.55 && t < 27.78; FE.visible = !hide;
  featherMeshes.forEach((f, i) => { const kk = t >= 27.78 && t < 28.8 ? easeOutBack(clamp((t - 27.8 - (i % 40) * 0.009) / 0.28)) : 1; f.scale.setScalar(Math.max(0.001, kk)); });
  P.children[0].scale.set(1, hide ? 0.93 : 1, hide ? 0.955 : 1);
  FALL.visible = t >= 27.05 && t < 27.8; if (FALL.visible) { const uu = (t - 27.05) / 0.75; FALL.position.set(px + 0.18 * Math.sin(uu * 5), lerp(2.75, BY1 - 0.05, s5(uu)), 0.35 + 0.08 * Math.cos(uu * 4)); FALL.rotation.set(0.5 * Math.sin(uu * 6), uu * 2.5, 1.3 + 0.4 * Math.sin(uu * 4)); }
  const leak = hide ? 0.95 : 0; motes(t, px, 0, leak);
  glowL.intensity = 5 * win(t, 6.4, 7.7, 0.2, 0.3); glowR.intensity = 5 * win(t, 7.0, 7.7, 0.2, 0.3);
  // stove
  if (STOVE.visible) { const bu = fireAt(t, sp); if (bu > 0.05) { BURST.style.display = ''; BURST.style.opacity = clamp(bu / 1.8); } }
  // loom
  if (loom) { const uu = s5((t - 35.0) / 1.4); SHUT.position.x = lerp(-1.5, 1.5, uu); const prog = clamp((t - 35.15) / 1.7) * CR; const rows = Math.floor(prog);
    let n = 0; for (let r = 0; r < CR; r++) for (let c = 0; c < CC; c++) { const vis = r < rows || (r === rows && c / CC < prog - rows); if (!vis) continue; m4b.makeTranslation(-1.7 + c * 0.103, 0.42 + r * 0.103, 0.03); CLOTH.setMatrixAt(n, m4b); CLOTH.setColorAt(n, clothC[r * CC + c]); n++; }
    CLOTH.count = n; CLOTH.instanceMatrix.needsUpdate = true; CLOTH.instanceColor.needsUpdate = true; }
  // camera
  if (loom) { const u = s5((t - 35.0) / 2.6); camera.position.set(60.2, 1.6, lerp(6.4, 5.9, u)); LOOK.set(60.1, 1.45, 0); }
  else { const [p, l] = camAt(t, px); camera.position.copy(p); LOOK.copy(l); }
  camera.lookAt(LOOK); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  // ---- labels on main view ----
  if (MODE === 'main' && !loom) {
    tag(V3(px, BY1 - 0.15, BZ), '活塞板', win(t, 5.85, 7.7, 0.15, 0.2), '#FFC940', 0, -230);
    const ra = win(t, 6.4, 7.7, 0.15, 0.2), rb = win(t, 7.0, 7.7, 0.15, 0.2);
    tag(V3(-0.75, 1.35, 0.3), '左房间', ra, '#FF8A2A', 0, 120, 56); tag(V3(0.95, 1.35, 0.3), '右房间', rb, '#4FC3E8', 0, 120, 56);
    tag(V3(BX0, DOOR_Y, 0.25), '进气门', win(t, 7.8, 10.15, 0.12, 0.2), '#4FC3E8', 170, -190, 56);
    tag(V3(BX1, DOOR_Y, 0.25), '进气门', win(t, 8.6, 10.15, 0.12, 0.2), '#4FC3E8', -170, -190, 56);
    tag(V3(0, 0.55, 0.3), '换向摆门', win(t, 9.3, 10.15, 0.12, 0.2), '#FF8A2A', 0, 200, 56);
    if ((t >= 10.3 && t < 21.0) && sp > 0.06) { const a = clamp(sp / 0.18);
      tag(V3((BX0 + px) / 2, 1.5, 0.3), d < 0 ? '吹' : '吸', a, d < 0 ? '#FF8A2A' : '#4FC3E8', 0, 0, 96); tag(V3((px + BX1) / 2, 1.5, 0.3), d < 0 ? '吸' : '吹', a, d < 0 ? '#4FC3E8' : '#FF8A2A', 0, 0, 96); }
    tag(V3(BX1 + 0.05, DOOR_Y, 0.3), '它在吸气！', win(t, 13.0, 15.0, 0.15, 0.2), '#4FC3E8', -200, 230, 60);
    tag(V3(-1.7, 0.26, 0.2), '出风', win(t, 0.3, 2.8, 0.1, 0.2), '#FF8A2A', 120, 150, 64);
    // leak frame
    if (t >= 24.3 && t < 29.4) { const a = scr(V3(px - 0.3, BY1 + 0.03, BZ)), b = scr(V3(px + 0.3, BY1 - 0.12, BZ)); const ok = t >= 28.2;
      LEAKBOX.style.display = ''; LEAKBOX.style.left = a[0] + 'px'; LEAKBOX.style.top = a[1] + 'px'; LEAKBOX.style.width = (b[0] - a[0]) + 'px'; LEAKBOX.style.height = (b[1] - a[1]) + 'px'; LEAKBOX.style.borderColor = ok ? '#7ED957' : '#FF5148'; LEAKBOX.style.opacity = win(t, 24.3, 29.4, 0.15, 0.2);
      LEAKMARK.style.display = ''; LEAKMARK.style.left = ((a[0] + b[0]) / 2) + 'px'; LEAKMARK.style.top = (b[1] + 120) + 'px'; LEAKMARK.textContent = ok ? '✓ 不漏了' : '✗ 漏风'; LEAKMARK.style.color = ok ? '#7ED957' : '#FF5148'; LEAKMARK.style.fontSize = '80px'; LEAKMARK.style.opacity = LEAKBOX.style.opacity; }
  }
  // HUD
  hud(win(t, 9.9, 21.0, 0.25, 0.2), doorL.rotation.z, -doorR.rotation.z, d < 0);
  badgeEl.style.opacity = (win(t, 0.05, 2.9, 0.15, 0.15) + win(t, 31.2, 37.6, 0.3, 0.05)).toFixed(3);
  flashEl.style.background = '#120C08'; flashEl.style.opacity = sstep(TL.duration - 0.35, TL.duration, t).toFixed(3);
  headlines(t); captions(t);
}

// ---------- split + PiP rendering ----------
function loopPx(t, push) { const ph = ((t - 21.05) % 1.25) / 1.0; const u = s5(Math.min(ph, 1)); return push ? lerp(0.9, -0.9, u) : lerp(-0.9, 0.9, u); }
const SPLIT_P = V3(0.15, 1.5, 9.0), SPLIT_L = V3(0.15, 1.25, 0);
function renderFrame(t) {
  const sw = W * RSC, sh = H * RSC;
  renderer.setScissorTest(false); renderer.setViewport(0, 0, sw, sh);
  if (MODE === 'split') {
    renderer.clear(); renderer.setScissorTest(true);
    for (const push of [true, false]) {
      const ly = push ? 2.05 : 0.25; splitCam.position.set(0, ly + 0.25, 8.6); splitCam.lookAt(0, ly, 0); splitCam.updateProjectionMatrix(); splitCam.updateMatrixWorld(true);
      const px = loopPx(t, push), v = (loopPx(t + 0.004, push) - loopPx(t - 0.004, push)) / 0.008; const d = push ? -1 : 1;
      setMech(t, px, v, d, -9, t * 1.6, {});
      const y0 = push ? sh / 2 : 0; renderer.setViewport(0, y0, sw, sh / 2); renderer.setScissor(0, y0, sw, sh / 2); renderer.render(scene, splitCam);
      // labels for this half
      const vp = [0, push ? 0 : H / 2, W, H / 2]; const a = clamp(Math.abs(v) / 0.18);
      tag(V3((BX0 + px) / 2, 1.5, 0.3), d < 0 ? '吹' : '吸', a, d < 0 ? '#FF8A2A' : '#4FC3E8', 0, 0, 80, splitCam, vp); tag(V3((px + BX1) / 2, 1.5, 0.3), d < 0 ? '吸' : '吹', a, d < 0 ? '#4FC3E8' : '#FF8A2A', 0, 0, 80, splitCam, vp);
    }
    renderer.setScissorTest(false);
    SPLIT[0].style.display = ''; SPLIT[0].style.left = '50px'; SPLIT[0].style.top = '420px'; SPLIT[0].textContent = '推 ←';
    SPLIT[1].style.display = ''; SPLIT[1].style.left = '50px'; SPLIT[1].style.top = '985px'; SPLIT[1].textContent = '拉 →';
    SPLITLINE.style.display = '';
    return;
  }
  renderer.render(scene, camera);
  // PiP: slow-motion replay of the flap flip
  if (t >= 16.3 && t < 18.5) {
    const a = win(t, 16.3, 18.5, 0.2, 0.2); const x = 600, y = 1040, s = 420;
    const keep = FLAP.rotation.z; FLAP.rotation.z = lerp(FA, -FA, s5((t - 16.7) / 0.9));
    const pathsVis = Object.values(PATHS).map(p => [p.im.visible, p.tube.visible]); showPath(PATHS.exL, 0, 0); showPath(PATHS.exR, s5((t - 17.0) / 0.4), t * 1.2);
    pipCam.position.set(0.0, 0.85, 1.45); pipCam.lookAt(0, 0.72, 0); pipCam.updateProjectionMatrix(); pipCam.updateMatrixWorld(true);
    renderer.setScissorTest(true); const gx = x * RSC, gy = (H - y - s) * RSC, gs = s * RSC; renderer.setViewport(gx, gy, gs, gs); renderer.setScissor(gx, gy, gs, gs); renderer.render(scene, pipCam); renderer.setScissorTest(false);
    FLAP.rotation.z = keep;
    PIPBOX.style.display = ''; PIPBOX.style.left = (x - 8) + 'px'; PIPBOX.style.top = (y - 8) + 'px'; PIPBOX.style.width = s + 'px'; PIPBOX.style.height = s + 'px'; PIPBOX.style.opacity = a;
    PIPTAG.style.display = ''; PIPTAG.style.left = (x + 16) + 'px'; PIPTAG.style.top = (y + 14) + 'px'; PIPTAG.textContent = '慢放 · 摆门翻边'; PIPTAG.style.opacity = a;
  }
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); renderFrame(t); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await document.fonts.ready; window.__ready = true;
