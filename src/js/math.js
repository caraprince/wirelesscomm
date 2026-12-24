/* Copyright 2026 caraprince | SPDX-License-Identifier: Apache-2.0 */
// 數學工具：全部是純函式，沒有畫面相關的東西
const M = (() => {
  const {PI, sqrt, exp, log, log10, log2, sin, cos, abs, pow, min, max, floor} = Math;
  const dB = x => 10 * log10(max(x, 1e-30)), un = d => pow(10, d / 10);
  const clamp = (x, a, b) => min(b, max(a, x));
  const integ = (f, a, b, n = 400) => { // Simpson
    const h = (b - a) / n; let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return s * h / 3;
  };
  // Craig 形式，任何 x >= 0 都穩定
  const Q = x => x < 0 ? 1 - Q(-x) : integ(t => { const s = sin(t); return s < 1e-9 ? (x === 0 ? 1 : 0) : exp(-x * x / (2 * s * s)); }, 0, PI / 2, 120) / PI;
  const Qinv = p => { let a = -8, b = 8; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; Q(m) > p ? a = m : b = m; } return (a + b) / 2; };
  const J0 = x => integ(t => cos(x * sin(t)), 0, PI, 80) / PI;
  const I0e = x => integ(t => exp(x * (cos(t) - 1)), 0, PI, 200) / PI; // I0(x)·e^-x
  const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  const rng = seed => { let a = (seed * 7919 + 13) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const gauss = r => sqrt(-2 * log(1 - r())) * cos(2 * PI * r());
  const sinc = x => abs(x) < 1e-9 ? 1 : sin(PI * x) / (PI * x);
  const rcTime = (t, a) => { const d = 1 - pow(2 * a * t, 2); return abs(d) < 1e-6 ? PI / 4 * sinc(1 / (2 * a)) : sinc(t) * cos(PI * a * t) / d; };
  const rcSpec = (f, a) => { f = abs(f); const l = (1 - a) / 2, h = (1 + a) / 2; return f <= l ? 1 : f >= h ? 0 : .5 * (1 + cos(PI / a * (f - l))); };
  // 同一個 G 用在發射與接收；df 以 1/Ts 為單位
  const sirACI = (df, a, root) => { const g2 = f => root ? rcSpec(f, a) : pow(rcSpec(f, a), 2); const S = integ(f => g2(f) ** 2, -1, 1, 2000), I = integ(f => g2(f) * g2(f - df), -1, 1 + df, 4000); return I < 1e-12 ? Infinity : S / I; };
  const pathLoss = (fGHz, d, n, dbk) => 32 + 20 * log10(fGHz) + (d <= dbk ? 20 * log10(d) : 20 * log10(dbk) + 10 * n * log10(d / dbk));
  const noise = (B, F) => -174 + 10 * log10(B) + F;
  const suzukiOut = (Mg, s) => integ(x => exp(-x * x / (2 * s * s)) / (s * sqrt(2 * PI)) * (1 - exp(-un(-(Mg + x)))), -7 * s, 7 * s, 600);
  const solveDec = (f, y, a, b) => { for (let i = 0; i < 60; i++) { const m = (a + b) / 2; f(m) > y ? a = m : b = m; } return (a + b) / 2; };
  const ricePdf = (r, K) => { // 平均功率歸一為 1
    const s2 = 1 / (2 * (K + 1)), A = sqrt(K / (K + 1)); return r / s2 * exp(-((r - A) ** 2) / (2 * s2)) * I0e(r * A / s2); };
  const riceOut = (g, K) => integ(r => ricePdf(r, K), 0, sqrt(g), 160);
  const ber = {
    bpsk: {aw: g => Q(sqrt(2 * g)), ray: g => .5 * (1 - sqrt(g / (1 + g))), ap: g => 1 / (4 * g)},
    bfsk: {aw: g => Q(sqrt(g)), ray: g => .5 * (1 - sqrt(g / (2 + g))), ap: g => 1 / (2 * g)},
    dbpsk: {aw: g => .5 * exp(-g), ray: g => 1 / (2 * (1 + g)), ap: g => 1 / (2 * g)}
  };
  const berMRC = (g, N) => { const b = sqrt(g / (1 + g)); let s = 0; for (let n = 0; n < N; n++) s += comb(N - 1 + n, n) * pow((1 + b) / 2, n); return pow((1 - b) / 2, N) * s; };
  const berMRCap = (g, N) => pow(1 / (4 * g), N) * comb(2 * N - 1, N);
  const berRiceD = (g, K) => (1 + K) / (2 * (1 + K + g)) * exp(-K * g / (1 + K + g));
  const outSC = (x, N) => pow(1 - exp(-x), N);
  const outMRC = (x, N) => { let s = 0, t = 1; for (let k = 0; k < N; k++) { s += t; t *= x / (k + 1); } return max(0, 1 - exp(-x) * s); };
  const ergodic = g => integ(u => { const x = -log(1 - u); return log2(1 + g * x); }, 0, 1 - 1e-9, 4000);
  const waterfill = (floors, P) => { const s = [...floors].sort((a, b) => a - b); let mu = 0; for (let k = s.length; k > 0; k--) { mu = (P + s.slice(0, k).reduce((a, b) => a + b, 0)) / k; if (mu > s[k - 1]) break; } return {mu, p: floors.map(f => max(0, mu - f))}; };
  // 複數線性方程 A x = b；元素為 [re, im]
  const csolve = (A, b) => { const n = b.length, m = A.map((r, i) => [...r.map(c => [...c]), [...b[i]]]); const mul = (a, c) => [a[0] * c[0] - a[1] * c[1], a[0] * c[1] + a[1] * c[0]], inv = a => { const d = a[0] ** 2 + a[1] ** 2; return [a[0] / d, -a[1] / d]; };
    for (let i = 0; i < n; i++) { let q = i; for (let r = i; r < n; r++) if (Math.hypot(...m[r][i]) > Math.hypot(...m[q][i])) q = r; [m[i], m[q]] = [m[q], m[i]]; const iv = inv(m[i][i]); m[i] = m[i].map(c => mul(c, iv)); for (let r = 0; r < n; r++) if (r !== i) { const k = m[r][i]; m[r] = m[r].map((c, j) => { const t = mul(k, m[i][j]); return [c[0] - t[0], c[1] - t[1]]; }); } }
    return m.map(r => r[n]); };
  const viterbi = (u, f) => { // BPSK、記憶長度 2；狀態 = (d[n-1], d[n-2])，起始為 (-1,-1)
    const val = s => [s & 2 ? 1 : -1, s & 1 ? 1 : -1]; let m = [0, Infinity, Infinity, Infinity]; const hist = [];
    for (const x of u) { const nm = Array(4).fill(Infinity), from = Array(4).fill(-1); for (let s = 0; s < 4; s++) { if (m[s] === Infinity) continue; const [a, b] = val(s); for (const d of [-1, 1]) { const ns = (d > 0 ? 2 : 0) | (s >> 1), c = m[s] + (x - f[0] * d - f[1] * a - f[2] * b) ** 2; if (c < nm[ns]) { nm[ns] = c; from[ns] = s; } } } hist.push({m: nm, from}); m = nm; }
    let s = m.indexOf(min(...m)); const best = m[s], path = [s]; for (let n = hist.length - 1; n >= 0; n--) { s = hist[n].from[s]; path.unshift(s); }
    return {hist, path, best, d: path.slice(1).map(x => x & 2 ? 1 : -1)}; };
  const constel = k => { const p = []; if (k === 'BPSK') p.push([-1, 0], [1, 0]); else if (k === 'BFSK') p.push([1, 0], [0, 1]); else if (k === '16-QAM') { for (const a of [-3, -1, 1, 3]) for (const b of [-3, -1, 1, 3]) p.push([a / sqrt(10), b / sqrt(10)]); } else { const n = {QPSK: 4, '8-PSK': 8, '16-PSK': 16}[k], o = k === 'QPSK' ? PI / 4 : 0; for (let i = 0; i < n; i++) p.push([cos(2 * PI * i / n + o), sin(2 * PI * i / n + o)]); } return p; };
  const dmin = p => { let m = 9; p.forEach((a, i) => p.forEach((b, j) => { if (j > i) m = min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); })); return m; };
  const af = (N, x) => abs(sin(x / 2)) < 1e-6 ? N : abs(sin(N * x / 2) / sin(x / 2));
  return {dB, un, clamp, integ, Q, Qinv, J0, I0e, comb, rng, gauss, sinc, rcTime, rcSpec, sirACI, pathLoss, noise, suzukiOut, solveDec, ricePdf, riceOut, ber, berMRC, berMRCap, berRiceD, outSC, outMRC, ergodic, waterfill, csolve, viterbi, constel, dmin, af};
})();
if (typeof module !== 'undefined') module.exports = M;
