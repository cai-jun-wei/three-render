const hlRoot = document.getElementById('hl');
const hlEls = HL.map(([a, b, html, top]) => { const d = document.createElement('div'); d.className = 'h'; d.innerHTML = html; d.style.top = (top - 250) + 'px'; d.style.opacity = 0; hlRoot.appendChild(d); return d; });
function headlines(t) { HL.forEach(([a, b], i) => { const d = hlEls[i]; const on = t >= a && t < b; if (!on) { d.style.display = 'none'; return; } d.style.display = ''; const age = t - a; const k = easeOutBack(age / 0.28); d.style.opacity = Math.min(1, age / 0.08) * (1 - sstep(b - 0.08, b, t)); d.style.transform = `scale(${lerp(0.55, 1, k)})`; }); }
// captions
const PH = TL.phrases.map((p, i, arr) => ({ ...p, show: i < arr.length - 1 ? Math.min(arr[i + 1].start - 0.04, p.end + 0.8) : p.end + 1.0 }));
const capEl = document.getElementById('cap'); const capSpans = PH.map(p => p.g.map(g => { const s = document.createElement('span'); s.textContent = g.text; return s; }));
let curPh = -2;
function captions(t) {
  let idx = -1; for (let i = 0; i < PH.length; i++) if (t >= PH[i].start - 0.06 && t < PH[i].show) idx = i;
  if (idx !== curPh) { capEl.innerHTML = ''; if (idx >= 0) capSpans[idx].forEach(s => capEl.appendChild(s)); curPh = idx; }
  if (idx < 0) { capEl.style.opacity = 0; return; }
  const p = PH[idx]; const age = t - (p.start - 0.06);
  capEl.style.transform = `scale(${lerp(0.9, 1, easeOutBack(age / 0.2))})`; capEl.style.opacity = Math.min(1, age / 0.08);
  p.g.forEach((g, j) => { const on = t >= g.start - 0.03 && (j === p.g.length - 1 || t < p.g[j + 1].start - 0.03); capSpans[idx][j].style.color = on ? '#FFC940' : '#ffffff'; });
}

function camLook(p, q, fov = 32) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }
function shadowAt(c, ext = 5) { key.position.copy(c).add(V3(4, 9, 6)); key.target.position.copy(c); key.target.updateMatrixWorld(); const sc = key.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
function orbit(c, r, az, el_, fov, look) { const p = V3(c.x + r * Math.sin(az) * Math.cos(el_), c.y + r * Math.sin(el_), c.z + r * Math.cos(az) * Math.cos(el_)); camLook(p, look || c, fov); }
