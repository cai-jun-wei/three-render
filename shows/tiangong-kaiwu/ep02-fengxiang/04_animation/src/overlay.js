// ================= overlay helpers =================
const svg = document.getElementById('ov'); const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
const v2 = new THREE.Vector3();
function project(p) { v2.copy(p).project(camera); return [(v2.x * 0.5 + 0.5) * W, (-v2.y * 0.5 + 0.5) * H]; }
function worldOf(g, x, y, z) { return g.localToWorld(V3(x, y, z)); }
// arrow pool
const ARW = []; for (let k = 0; k < 8; k++) ARW.push(el('polygon', { fill: '#FF5148', stroke: '#2A1D14', 'stroke-width': 7, 'stroke-linejoin': 'round', opacity: 0 }));
const TXT = []; for (let k = 0; k < 8; k++) TXT.push(el('text', { 'font-family': 'NSC', 'font-weight': 900, 'font-size': 56, fill: '#fff', stroke: '#2A1D14', 'stroke-width': 12, 'paint-order': 'stroke', 'text-anchor': 'middle', opacity: 0 }));
const PL = []; for (let k = 0; k < 8; k++) PL.push(el('polyline', { fill: 'none', stroke: '#FF8A2A', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }));
let ai = 0, ti = 0, pi = 0;
function arrow([x0, y0], [x1, y1], w, color, a) { if (a <= 0.003) return; const e = ARW[ai++]; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; const ux = dx / L, uy = dy / L, nx = -uy, ny = ux; const hl = Math.min(L * 0.5, w * 1.6), hw = w * 1.15, sw = w * 0.5;
  const bx = x1 - ux * hl, by = y1 - uy * hl; const P = [[x0 + nx * sw, y0 + ny * sw], [bx + nx * sw, by + ny * sw], [bx + nx * hw, by + ny * hw], [x1, y1], [bx - nx * hw, by - ny * hw], [bx - nx * sw, by - ny * sw], [x0 - nx * sw, y0 - ny * sw]];
  e.setAttribute('points', P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')); e.setAttribute('fill', color); e.setAttribute('opacity', a.toFixed(3)); }
function label([x, y], s, a, size = 56, color = '#fff') { if (a <= 0.003) return; const e = TXT[ti++]; e.textContent = s; e.setAttribute('x', x.toFixed(1)); e.setAttribute('y', y.toFixed(1)); e.setAttribute('font-size', size); e.setAttribute('fill', color); e.setAttribute('opacity', a.toFixed(3)); }
function poly(pts, a, color = '#FF8A2A', w = 10) { if (a <= 0.003) return; const e = PL[pi++]; e.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')); e.setAttribute('stroke', color); e.setAttribute('stroke-width', w); e.setAttribute('opacity', a.toFixed(3)); }
