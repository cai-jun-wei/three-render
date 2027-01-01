
// ================== overlays ==================
// ---------- overlay: svg, tags, boxes ----------
const svg = document.getElementById('ov'); const SNS = 'http://www.w3.org/2000/svg';
const pv3 = new THREE.Vector3(); const scr = (p, cam = camera) => { pv3.copy(p).project(cam); return [(pv3.x * 0.5 + 0.5) * W, (-pv3.y * 0.5 + 0.5) * H]; };
const TAGS = []; for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;font-family:NSC;font-weight:900;white-space:nowrap;transform:translate(-50%,-50%);-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill;display:none'; document.body.appendChild(d);
  const ln = document.createElementNS(SNS, 'line'); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-linecap', 'round'); svg.appendChild(ln); const dot = document.createElementNS(SNS, 'circle'); dot.setAttribute('r', 11); dot.setAttribute('stroke', '#2A1D14'); dot.setAttribute('stroke-width', 4); svg.appendChild(dot); TAGS.push({ d, ln, dot }); }
let ti = 0;
function tag(p, text, a, color = '#FFC940', dx = 0, dy = -140, size = 64) {
  if (a <= 0.01) return; const T = TAGS[ti++]; const [x, y] = scr(p); const k = easeOutBack(clamp(a * 1.4));
  T.d.style.display = ''; T.d.textContent = text; T.d.style.color = color; T.d.style.fontSize = size + 'px'; T.d.style.left = (x + dx) + 'px'; T.d.style.top = (y + dy) + 'px'; T.d.style.opacity = a; T.d.style.transform = `translate(-50%,-50%) scale(${lerp(0.6, 1, k)})`;
  const len = Math.hypot(dx, dy) || 1; T.ln.setAttribute('x1', x + dx - dx / len * size * 0.6); T.ln.setAttribute('y1', y + dy - dy / len * size * 0.6); T.ln.setAttribute('x2', x); T.ln.setAttribute('y2', y); T.ln.setAttribute('stroke', color); T.ln.setAttribute('opacity', a);
  T.dot.setAttribute('cx', x); T.dot.setAttribute('cy', y); T.dot.setAttribute('fill', color); T.dot.setAttribute('opacity', a);
}
function tagsReset() { ti = 0; TAGS.forEach(T => { T.d.style.display = 'none'; T.ln.setAttribute('opacity', 0); T.dot.setAttribute('opacity', 0); }); }
const mkBox = (css) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;display:none;' + css; document.body.appendChild(d); return d; };
const PIPBOX = mkBox('border:6px solid #FFF3E0;border-radius:36px;box-shadow:0 18px 44px rgba(0,0,0,.5)');
const PIPTAG = mkBox('font-family:NSC;font-weight:900;font-size:42px;color:#2A1D14;background:#FFF3E0;padding:4px 22px;border-radius:24px;white-space:nowrap;box-shadow:0 6px 14px rgba(0,0,0,.35)');
// juice gauge
const GA = mkBox('left:24px;top:540px;width:170px;height:720px;'); GA.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;text-align:center;font-family:NSC;font-weight:900;font-size:40px;line-height:1.15;color:#fff;white-space:nowrap;-webkit-text-stroke:9px #2A1D14;paint-order:stroke fill">甘蔗<br>里的汁</div><div id="gtube" style="position:absolute;left:55px;top:120px;width:60px;height:580px;border-radius:30px;background:linear-gradient(90deg,rgba(255,255,255,.18),rgba(255,255,255,.04) 40%,rgba(255,255,255,.22));box-shadow:0 0 0 5px rgba(255,243,224,.9),0 10px 24px rgba(0,0,0,.4);overflow:hidden"><div id="gfill" style="position:absolute;left:6px;right:6px;bottom:6px;border-radius:24px;background:linear-gradient(#EFFF7A,#B8D82A)"></div></div>';
const gfill = GA.querySelector('#gfill'), gtube = GA.querySelector('#gtube');
// minimap (ox walking a circle)
const MM = document.createElementNS(SNS, 'g'); svg.appendChild(MM);
MM.innerHTML = '<rect x="-150" y="-150" width="300" height="300" rx="28" fill="rgba(30,20,14,.82)" stroke="#FFC940" stroke-width="7"/><circle r="105" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-dasharray="14 12"/><line id="mmpole" x1="0" y1="0" x2="105" y2="0" stroke="#D9A66B" stroke-width="10" stroke-linecap="round"/><circle r="22" fill="#B98450" stroke="#2A1D14" stroke-width="5"/><g id="mmox"><ellipse rx="26" ry="17" fill="#8B5A2B" stroke="#2A1D14" stroke-width="4"/><circle cx="24" cy="0" r="11" fill="#8B5A2B" stroke="#2A1D14" stroke-width="4"/><path d="M28,-9 L38,-19 M28,9 L38,19" stroke="#F3EAD8" stroke-width="5" stroke-linecap="round"/></g><text y="128" text-anchor="middle" font-family="NSC" font-weight="900" font-size="30" fill="#FFC940">俯视</text>';
const mmpole = MM.querySelector('#mmpole'), mmox = MM.querySelector('#mmox');
// cross-section (2D)
const XS = document.createElementNS(SNS, 'g'); svg.appendChild(XS);
XS.innerHTML = '<rect x="0" y="0" width="470" height="470" rx="20" fill="#3A2618"/><rect id="xl" y="60" width="120" height="350" rx="16" fill="#B98450" stroke="#2A1D14" stroke-width="6"/><rect id="xr" y="60" width="120" height="350" rx="16" fill="#B98450" stroke="#2A1D14" stroke-width="6"/><ellipse id="xc" cx="235" cy="235" fill="#6FAE3A" stroke="#2A1D14" stroke-width="6"/><ellipse id="xj" cx="235" cy="235" fill="#D8F04A"/><g id="xd"></g>';
const xl = XS.querySelector('#xl'), xr = XS.querySelector('#xr'), xc = XS.querySelector('#xc'), xj = XS.querySelector('#xj'), xd = XS.querySelector('#xd');
for (let i = 0; i < 10; i++) { const c = document.createElementNS(SNS, 'circle'); c.setAttribute('r', 12); c.setAttribute('fill', '#D8F04A'); c.setAttribute('stroke', '#2A1D14'); c.setAttribute('stroke-width', 3); xd.appendChild(c); }
const BA = document.createElementNS(SNS, 'g'); svg.appendChild(BA);
BA.innerHTML = [-1].map(s => `<g class="ba" data-s="${s}"><path d="M0,0 L-120,0" stroke="#2A1D14" stroke-width="34" stroke-linecap="round"/><path d="M0,0 L-120,0" stroke="#4FC3E8" stroke-width="20" stroke-linecap="round"/><path d="M24,0 L-14,-34 L-14,34 Z" fill="#4FC3E8" stroke="#2A1D14" stroke-width="7" stroke-linejoin="round"/></g>`).join('');
const glowEl = mkBox('left:0;top:0;width:1080px;height:1920px;background:linear-gradient(100deg,rgba(255,220,120,0) 30%,rgba(255,220,120,.5) 50%,rgba(255,220,120,0) 70%);background-size:200% 100%;background-repeat:no-repeat;mix-blend-mode:screen');
const NEXT = mkBox('left:0;right:0;top:1700px;text-align:center;font-family:NSC;font-weight:900;font-size:46px;color:#FFE7B8;-webkit-text-stroke:10px #2A1D14;paint-order:stroke fill'); NEXT.textContent = '下集预告：甜汁怎么变成糖？';

const HL = [
  [0.15, 4.85, '<div class="big">两根木头</div><div class="mid o">榨干甘蔗？</div>', 200],
  [5.1, 8.9, '<div class="mid">跟压面条一样</div>', 240],
  [9.1, 12.5, '<div class="mid">牛绕圈 <span class="o">→</span> 辊转</div>', 240],
  [12.8, 17.55, '<div class="mid o">一根带一根</div>', 240],
  [17.8, 21.3, '<div class="big b">往里卷</div>', 220],
  [21.5, 24.95, '<div class="mid">缝比甘蔗细</div>', 240],
  [25.2, 27.3, '<div class="mid g">流进桶里</div>', 240],
  [27.5, 29.45, '<div class="mid r">还没榨干！</div>', 240],
  [29.7, 33.15, '<div class="mid o">折起来再压</div>', 240],
  [33.4, 36.3, '<div class="big g">一滴不剩</div>', 220],
  [36.5, 38.5, '<div class="big o">一桶甜汁</div>', 220],
  [38.6, 42.6, '<div class="big o">关注我</div><div class="sm">带你看更多</div><div class="sm">古人的巧思</div>', 200],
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
const badgeEl = document.getElementById('badge'); const flashEl = document.getElementById('flash');


// ---------- camera ----------
const M1 = [V3(12.3, 9.5, 3.9), V3(0.3, 0.8, 0)];
const CK = [
  [0, V3(1.0, 2.0, 3.6), V3(0, 1.1, 0.1)], [4.2, V3(0.8, 1.8, 3.0), V3(0, 1.1, 0.0)],
  [5.8, ...M1], [8.7, V3(11.8, 9.3, 5.2), V3(0.3, 0.8, 0)],
  [10.0, V3(4, 17, 10), V3(-0.4, 0.2, 0)], [12.4, V3(3, 17.5, 11), V3(-0.4, 0.2, 0)],
  [13.6, V3(0.9, 5.4, 1.6), V3(0, 2.05, 0)], [17.0, V3(0.5, 5.2, 1.1), V3(0, 2.05, 0)],
  [18.2, V3(12.0, 9.0, 5.0), V3(0.2, 0.85, 0)], [21.0, V3(12.2, 9.2, 3.6), V3(0.2, 0.85, 0)],
  [22.0, V3(8.4, 6.8, 3.0), V3(0.0, 1.0, -0.6)], [24.6, V3(7.9, 6.4, 2.5), V3(0.0, 1.0, -0.6)],
  [25.6, V3(5.0, 2.8, 3.2), V3(1.6, 0.45, 0.55)], [27.0, V3(4.6, 2.6, 3.0), V3(1.6, 0.45, 0.55)],
  [28.0, ...M1], [33.0, V3(11.5, 9.0, 6.0), V3(0.3, 0.8, 0)], [36.0, V3(12.5, 9.6, 2.5), V3(0.3, 0.8, 0)],
  [36.8, V3(4.2, 2.4, 2.8), V3(2.0, 0.35, 0.6)], [38.3, V3(3.8, 2.2, 2.6), V3(2.0, 0.35, 0.6)],
  [39.3, V3(5, 15, 12), V3(-0.4, 0.3, 0)], [42.6, V3(3.5, 16, 13), V3(-0.4, 0.3, 0)],
];
const _cl = new THREE.Vector3();
function setCam(t) { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++; const [t0, p0, l0] = CK[i], [t1, p1, l1] = CK[i + 1]; const u = s5((t - t0) / (t1 - t0));
  camera.position.lerpVectors(p0, p1, u); _cl.lerpVectors(l0, l1, u); camera.lookAt(_cl); camera.updateMatrixWorld(true); }
const pipCam = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
let PIP = null;

function apply(t) {
  setCam(t); tagsReset(); dimAll(1);
  const a = angAt(t); rollers[0].g.rotation.y = a; rollers[1].g.rotation.y = -a;
  const gl = win(t, 9.0, 12.6, 0.3, 0.3), gr = win(t, 12.7, 17.6, 0.3, 0.3);
  rollers[0].m.emissive.set('#FF8A2A').multiplyScalar(0.12 * gl); rollers[1].m.emissive.set('#FF8A2A').multiplyScalar(0.08 * gr); rollers.forEach(r => r.tm.emissive.set('#FF8A2A').multiplyScalar(0.12 * gr));
  const oxv = Math.max(win(t, 9.4, 13.3, 0.4, 0.4), sstep(38.8, 39.6, t)); poleM.opacity = oxv; POLE.visible = oxv > 0.01; ox(t, a, oxv); dust(t); juiceFx(t);
  const arcA = win(t, 14.0, 21.3, 0.3, 0.3); ARC.forEach(A => { A.g.visible = arcA > 0.01; A.m.opacity = arcA; });
  BLU.forEach(B => B.g.visible = false);
  const bA = win(t, 17.9, 21.3, 0.25, 0.3); BA.setAttribute('opacity', bA);
  if (bA > 0.01) { const [gx, gy] = scr(V3(0, 1.75, 0.9)); const ph = (t * 1.3) % 1; [...BA.children].forEach(g => { g.setAttribute('transform', `translate(${gx - 40 + 70 * ph},${gy}) scale(1.3)`); }); }
  setCane(caneAt(t)); drops(t, t < 4.7 ? 0.6 : 0);
  const lv = bucketAt(t) * BKH; LIQ.visible = lv > 0.035; LIQ.scale.y = Math.max(lv, 0.001); LIQ.position.y = lv / 2 + 0.02;
  const gold = win(t, 36.4, 38.6, 0.2, 0.6); liqM.emissiveIntensity = 0.15 + 0.9 * gold;
  // gauge
  const ga = win(t, 18.0, 37.6, 0.3, 0.4); GA.style.display = ga > 0.01 ? '' : 'none'; GA.style.opacity = ga; const gv = gaugeAt(t); gfill.style.height = (568 * gv) + 'px';
  const fl = win(t, 27.4, 29.5, 0.1, 0.2) * (0.5 + 0.5 * Math.sin(t * 14)); gtube.style.boxShadow = `0 0 0 5px #2A1D14, 0 0 0 ${10 * fl}px rgba(255,81,72,${fl})`;
  // minimap
  const ma = 0; MM.setAttribute('opacity', ma); if (ma > 0.01) { const k = easeOutBack(clamp((t - 9.0) / 0.35)); const ang = -a * 180 / Math.PI; MM.setAttribute('transform', `translate(870,620) scale(${lerp(0.7, 1.15, k)})`); mmpole.setAttribute('transform', `rotate(${ang})`); const rr = ang * Math.PI / 180; mmox.setAttribute('transform', `translate(${105 * Math.cos(rr)},${105 * Math.sin(rr)}) rotate(${ang + 90})`); }
  // cross-section (S6)
  const xa = win(t, 21.4, 24.95, 0.25, 0.25); XS.setAttribute('opacity', xa); XS.style.display = xa > 0.01 ? '' : 'none';
  if (xa > 0.01) { const u = s5((t - 22.3) / 1.2); const X0 = 560, Y0 = 900; XS.setAttribute('transform', `translate(${X0},${Y0})`); const rx = lerp(100, 26, u), ry = lerp(100, 150, u); xl.setAttribute('x', 235 - rx - 120); xr.setAttribute('x', 235 + rx); xc.setAttribute('rx', rx); xc.setAttribute('ry', ry); xj.setAttribute('rx', Math.max(0.1, (rx - 14) * (1 - u))); xj.setAttribute('ry', Math.max(0.1, (ry - 14) * (1 - u)));
    [...xd.children].forEach((c, i) => { const ph = ((t - 22.3) * 1.3 + i / 10) % 1; const on = t > 22.5; const dir = i % 2 ? -1 : 1; c.setAttribute('cx', 235 + (i % 3 - 1) * 14); c.setAttribute('cy', 235 + dir * (ry + 20 + ph * 110)); c.setAttribute('opacity', on ? (1 - ph) : 0); }); }
  // props for PiP
  dough(t); towel(t);
  PIP = null;
  if (t >= 5.0 && t < 8.95) PIP = { a: win(t, 5.0, 8.95, 0.25, 0.25), cp: V3(DX + 3.6, 2.6, 3.4), cl: V3(DX, 0.7, -0.6), tag: '压面条' };
  if (t >= 21.4 && t < 24.95) PIP = { a: xa, svg: true, tag: '横截面' };
  if (t >= 30.9 && t < 33.2) PIP = { a: win(t, 30.9, 33.2, 0.25, 0.25), cp: V3(TX + 0.2, 1.3, 4.3), cl: V3(TX, 1.2, 0), tag: '拧毛巾' };
  // tags
  tag(V3(-CX, RY1, 0.3), '木辊', win(t, 11.2, 12.6, 0.15, 0.2), '#FFC940', 0, -130);
  tag(V3(0, RY1 - 0.1, 0.0), '木齿像梳子', win(t, 14.0, 17.3, 0.2, 0.2), '#FFC940', 0, 260);
  tag(V3(0.9, BASE_TOP + 0.05, 0.62), '槽', win(t, 25.4, 27.3, 0.2, 0.2), '#D8F04A', 0, 130);
  glowEl.style.display = gold > 0 ? '' : 'none'; glowEl.style.opacity = gold; glowEl.style.backgroundPosition = `${lerp(-1100, 1100, clamp((t - 36.4) / 1.3))}px 0`;
  NEXT.style.display = t > 39.0 ? '' : 'none'; NEXT.style.opacity = win(t, 39.2, 42.6, 0.3, 0.05);
  badgeEl.style.opacity = (win(t, 0.05, 3.5, 0.15, 0.2) + win(t, 38.5, 42.6, 0.3, 0.05)).toFixed(3);
  flashEl.style.background = '#120C08'; flashEl.style.opacity = sstep(TL.duration - 0.35, TL.duration, t).toFixed(3);
  headlines(t); captions(t);
}
function renderFrame(t) {
  const sw = W * RSC, sh = H * RSC; renderer.setScissorTest(false); renderer.setViewport(0, 0, sw, sh); composer.render();
  PIPBOX.style.display = 'none'; PIPTAG.style.display = 'none';
  if (PIP) { const x = 560, y = 900, s = 470;
    if (!PIP.svg) { pipCam.position.copy(PIP.cp); pipCam.lookAt(PIP.cl); pipCam.updateProjectionMatrix(); pipCam.updateMatrixWorld(true);
      renderer.setScissorTest(true); const gx = x * RSC, gy = (H - y - s) * RSC, gs = s * RSC; renderer.setViewport(gx, gy, gs, gs); renderer.setScissor(gx, gy, gs, gs); renderer.render(scene, pipCam); renderer.setScissorTest(false); }
    PIPBOX.style.display = ''; PIPBOX.style.left = (x - 8) + 'px'; PIPBOX.style.top = (y - 8) + 'px'; PIPBOX.style.width = s + 'px'; PIPBOX.style.height = s + 'px'; PIPBOX.style.opacity = PIP.a;
    PIPTAG.style.display = ''; PIPTAG.style.left = (x + 14) + 'px'; PIPTAG.style.top = (y + 14) + 'px'; PIPTAG.textContent = PIP.tag; PIPTAG.style.opacity = PIP.a; }
}
window.__events = PASSES;
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); renderFrame(t); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await TEX_READY; await document.fonts.ready; window.__ready = true;
