/* Copyright 2026 caraprince | SPDX-License-Identifier: Apache-2.0 */
// 3D 小工具：每個場景用同一套形狀、顏色和標籤
const PAL = {
  light: {bg: '#eef0e9', floor: '#dfe3d8', grid: '#c3cabb', ink: '#1b2320', mute: '#8b958e', solid: '#fbfcf8', sig: '#0b7a75', err: '#d3322a', ref: '#d98e04', out: '#4b4fc4', soft: '#a9cfc9', sys: '#a83a78', road: '#b9c0b4'},
  dark: {bg: '#101513', floor: '#1a211e', grid: '#34403a', ink: '#eef2ec', mute: '#7d8983', solid: '#39443f', sig: '#2fc0b4', err: '#ff6a5e', ref: '#f2b53a', out: '#9295ff', soft: '#2a5a55', sys: '#f07fbb', road: '#2a322e'}
};
let C = PAL.light;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Poly extends THREE.Curve {
  constructor(p) { super(); this.p = p; }
  getPoint(t, o = new THREE.Vector3()) { const n = this.p.length - 1, x = Math.min(t * n, n - 1e-6), i = Math.floor(x); return o.copy(this.p[i]).lerp(this.p[i + 1], x - i); }
}
class Builder {
  constructor(sym) { this.root = new THREE.Group(); this.labels = []; this.sym = sym || {}; this.keyed = {}; this.mats = new Map(); }
  mat(c, op = 1, o = {}) {
    const k = c + op + JSON.stringify(o); if (this.mats.has(k)) return this.mats.get(k);
    const m = new THREE.MeshStandardMaterial({color: C[c] || c, roughness: .72, metalness: 0, transparent: op < 1, opacity: op, side: THREE.DoubleSide, depthWrite: op >= .75, ...o});
    this.mats.set(k, m); return m;
  }
  add(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m.opacity >= .75; o.receiveShadow = true; o.userData.st = this.st; this.root.add(o); return o; }
  // k：公式符號，點到符號時對應物件會一起亮
  key(k, ...o) { (this.keyed[k] ||= []).push(...o.flat()); return o[0]; }
  box(x, y, z, w, h, d, c, op) { return this.add(new THREE.BoxGeometry(w, Math.max(h, .002), d), this.mat(c, op), x, y, z); }
  bar(x, z, w, h, d, c, op, y0 = 0) { return this.box(x, y0 + h / 2, z, w, Math.abs(h), d, c, op); }
  ball(x, y, z, r, c, op) { return this.add(new THREE.SphereGeometry(r, 20, 14), this.mat(c, op), x, y, z); }
  cyl(x, y, z, r1, r2, h, c, op, seg = 24) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), this.mat(c, op), x, y, z); }
  line(a, b, c, w = .025, op) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-5) return this.ball(...a, w, c, op); const o = this.cyl(0, 0, 0, w, w, L, c, op, 8); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; }
  dash(a, b, c, w = .02, n) { const A = V(...a), B = V(...b), L = A.distanceTo(B); n = n || Math.max(2, Math.round(L / .3)); const g = []; for (let i = 0; i < n; i++) { const p = A.clone().lerp(B, i / n), q = A.clone().lerp(B, (i + .55) / n); g.push(this.line(p.toArray(), q.toArray(), c, w)); } return g; }
  arrow(a, b, c, w = .04) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); if (L < .02) return [this.ball(...b, w * 1.5, c)]; const h = Math.min(w * 6, L * .5); d.normalize(); const e = B.clone().addScaledVector(d, -h), l = this.line(a, e.toArray(), c, w), k = this.add(new THREE.ConeGeometry(w * 2.6, h, 14), this.mat(c)); k.position.copy(B).addScaledVector(d, -h / 2); k.quaternion.setFromUnitVectors(V(0, 1, 0), d); return [l, k]; }
  // 兩端有箭頭的尺寸線
  dim(a, b, c = 'ink', w = .022) { const m = a.map((v, i) => (v + b[i]) / 2); return [...this.arrow(m, a, c, w), ...this.arrow(m, b, c, w)]; }
  curve(p, c, w = .05, op) { const v = p.map(q => q.isVector3 ? q : V(...q)); return this.add(new THREE.TubeGeometry(new Poly(v), Math.min(600, v.length * 2), w, 7), this.mat(c, op)); }
  // 曲線下方的薄面
  curtain(p, c, op = .28, y0 = 0) { const a = [], ix = []; p.forEach((q, i) => { a.push(q[0], y0, q[2], q[0], q[1], q[2]); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k, k + 1, k - 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); g.computeVertexNormals(); return this.add(g, this.mat(c, op)); }
  // 曲面：fn(u,v)→[x,y,z]，col(u,v,y)→顏色
  surf(nu, nv, fn, col, op = 1, wire) {
    const p = [], q = [], ix = [], t = new THREE.Color(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const w = fn(i / nu, j / nv); p.push(...w); t.set(col ? col(i / nu, j / nv, w[1]) : C.sig); q.push(t.r, t.g, t.b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = this.add(g, this.mat('#ffffff', op, {vertexColors: true})); m.castShadow = false;
    if (wire) { const a = []; const at = (i, j) => p.slice((j * (nu + 1) + i) * 3, (j * (nu + 1) + i) * 3 + 3); for (let j = 0; j <= nv; j += wire) for (let i = 0; i < nu; i++) a.push(...at(i, j), ...at(i + 1, j)); for (let i = 0; i <= nu; i += wire) for (let j = 0; j < nv; j++) a.push(...at(i, j), ...at(i, j + 1)); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); const l = new THREE.LineSegments(h, new THREE.LineBasicMaterial({color: C.ink, transparent: true, opacity: .16})); this.root.add(l); }
    return m;
  }
  floor(w = 13, d = 7.4, x = 0, z = 0) { const o = this.box(x, -.09, z, w, .14, d, 'floor'); o.castShadow = false; o.userData.floor = true; }
  // 三個軸都從左後下角出發
  axes(x, y, z, o = {}) { const [a, b, h, f, k] = [o.x0 ?? -6, o.x1 ?? 6.2, o.h ?? 4.6, o.z0 ?? -3, o.z1 ?? 3.2]; if (x) { this.arrow([a, 0, k - .1], [b, 0, k - .1], 'mute', .022); this.txt(x, [b, 0, k - .1], 'axis'); } if (y) { this.arrow([a, 0, f], [a, h, f], 'mute', .022); this.txt(y, [a, h, f], 'axis'); } if (z) { this.arrow([a, 0, f], [a, 0, k], 'mute', .022); this.txt(z, [a, 0, k], 'axis'); } }
  tick(s, p) { this.txt(s, p, 'tick'); }
  // 符號標籤；tex 可覆寫成運算式，v 是目前的數值
  lab(k, p, v, tex, c) { if (!this.sym[k]) throw Error('沒有定義符號 ' + k); this.labels.push({k, p: V(...p), html: `<b>${tex2html(tex || this.sym[k][0])}</b>` + (v != null ? `<i>${T(String(v))}</i>` : ''), c}); }
  txt(s, p = [0, 0, 0], cls = 'note') { const l = {p: V(...p), html: rich(String(s)), cls, s}; this.labels.push(l); return l; }
  // 動畫中改變標籤的文字、位置或顯示
  put(l, s, p, show = true) { l.off = !show; if (p) l.p.set(...p); if (s != null && s !== l.s) { l.s = s; l.html = rich(String(s)); if (l.el) { l.el.innerHTML = l.html; l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; } } }
  dispose() { const s = new Set(); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) s.add(o.material); }); this.mats.forEach(m => s.add(m)); s.forEach(m => m.dispose()); }
}
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const heat = t => t < .5 ? mix(C.soft, C.sig, t * 2) : mix(C.sig, C.ref, t * 2 - 1);
const range = (n, f) => Array.from({length: n}, (_, i) => f(i));
const span = (a, b, n, f) => range(n + 1, i => f(a + (b - a) * i / n, i));
const fx = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d).replace('-', '−') : '∞';
const pc = x => x >= .1 ? (x * 100).toFixed(0) + '%' : x >= .001 ? (x * 100).toPrecision(2) + '%' : sci(x);
const sci = x => { if (!(x > 0)) return '0'; if (x >= .01) return x.toPrecision(3); let e = Math.floor(Math.log10(x)), m = (x / 10 ** e).toFixed(1); if (m === '10.0') { m = '1.0'; e++; } return m + '×10' + String(e).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
// 文字：$...$ 是數學式，\S{key}{tex} 會變成可點的符號
const texCache = {};
const tex2html = (s, block) => { const t = T(s); return texCache[t + !!block] ||= katex.renderToString(t.replace(/\\S\{(\w+)\}/g, '\\htmlData{s=$1}'), {displayMode: !!block, trust: true, strict: false, throwOnError: true, output: 'html'}); };
const rich = s => T(s).replace(/\$([^$]+)\$/g, (_, t) => tex2html(t));
const STAGES = [], R = String.raw;
const sl = (k, name, min, max, step, val, unit = '', fmt) => ({k, name, min, max, step, val, unit, fmt});
const pick = (k, name, opts, val) => ({k, name, opts, val: val ?? opts[0][0]});
const again = (name = '重新抽樣') => ({k: 'seed', name, btn: true, val: 1});
