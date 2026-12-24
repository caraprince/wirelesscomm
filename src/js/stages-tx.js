/* Copyright 2026 caraprince | SPDX-License-Identifier: Apache-2.0 */
// 發射端：編碼 → 調變 → 脈衝 → OFDM → 多重存取
STAGES.push({id: 'code', g: 'tx', name: '通道編碼與交錯', short: '編碼', views: [
{id: 'block', name: '區塊碼', cam: [5, 7, 11], tgt: [0, .8, 0],
 lead: '傳送前先加入多餘的位元，接收端就能找出並更正錯誤。每一直排是一個碼字：前面深色是資訊位元，後面淺色是多餘位元，跳起來的紅色是傳錯的位元。',
 ctl: [pick('n', '重複碼', [[1, '不編碼'], [3, '(3,1)'], [5, '(5,1)'], [7, '(7,1)']], 3), sl('p', '位元錯誤率 $p$', .01, .4, .01, .12), again()],
 sym: {R: [R`R_c`, '碼率：每個送出的位元帶有多少資訊'], k: ['k', '一個碼字裡的資訊位元數'], n: ['n', '一個碼字的總位元數'], t: ['t', '最多可更正的錯誤數'], j: ['j', '這個碼字實際錯了幾個位元'], p: ['p', '單一位元傳錯的機率'], Pw: ['P_w', '更正之後，碼字仍然錯誤的機率']},
 f: [['碼率', R`\S{R}{R_c}=\frac{\S{k}{k}}{\S{n}{n}}`, '頻譜效率也會乘上這個比例。'], ['碼字錯誤率', R`\S{Pw}{P_w}=1-\sum_{\S{j}{j}=0}^{\S{t}{t}}\binom{\S{n}{n}}{\S{j}{j}}\S{p}{p}^{\,\S{j}{j}}(1-\S{p}{p})^{\S{n}{n}-\S{j}{j}}`, '錯誤數不超過 $t$ 就救得回來，所以用 1 減掉救得回來的機率。', 1]],
 see: '(n,1) 重複碼用多數決解碼，$t=(n-1)/2$。碼字上方的方塊是解碼結果，紅色代表多數決也救不回來。',
 q: ['$p=0.1$ 時，(3,1) 重複碼的錯誤率是多少？', '$P_w=1-0.9^3-3(0.1)(0.9)^2=0.028$。錯誤率約降為 1/3.6，代價是速率只剩 1/3。'],
 ref: 'M §14.1.6（340）、§14.2.1（341）；G §8.1–8.2.1（238–241）；例題 M Ex 14.1（340）',
 build(G, p) {
  const n = p.n, t = (n - 1) / 2, r = M.rng(p.seed + 3), N = 12, dz = .8, z0 = -(n - 1) / 2 * dz; G.floor(13, 7.4); let done = {}, bad = 0;
  for (let i = 0; i < N; i++) { const x = -5.5 + i, e = []; for (let b = 0; b < n; b++) { const er = r() < p.p; if (er) e.push(b); const z = -z0 - b * dz, o = G.bar(x, z, .6, .55, .6, er ? 'err' : b === 0 ? 'sig' : 'soft', 1, er ? .5 : 0); if (b === 0) G.key('k', o); if (er) { G.key('p', o); if (!done.p) { done.p = 1; G.lab('p', [x, 1.1, z], pc(p.p)); } } }
   const f = e.length > t; bad += f; const o = G.bar(x, z0 - .95, .74, .74, .5, f ? 'err' : 'out', 1, .2); if (f) G.key('Pw', o); else if (e.length && !done.t) { done.t = 1; G.key('t', o); G.lab('t', [x, 1, z0 - .95], t); } if (e.length && !done.j && i > 3) { done.j = 1; G.lab('j', [x, .6, -z0 + .3], e.length); } }
  if (!done.t) G.lab('t', [-1.5, 1, z0 - .95], t); if (!done.j) G.lab('j', [1.5, .6, -z0 + .3], 0); if (!done.p) G.lab('p', [-3.5, .6, -z0], pc(p.p));
  G.key('n', G.dim([-6.15, .3, -z0 + .3], [-6.15, .3, z0 - .3])); G.lab('n', [-6.15, .35, 0], n); G.lab('k', [-5.5, .6, -z0], 1); G.lab('R', [5.9, .4, 0], fx(1 / n, 2), R`R_c=k/n`);
  let ok = 0; for (let j = 0; j <= t; j++) ok += M.comb(n, j) * p.p ** j * (1 - p.p) ** (n - j); const w = 1 - ok; G.lab('Pw', [4.5, 1, z0 - .95], pc(w)); G.txt('解碼結果', [-6.1, .5, z0 - .95]);
  return {read: [['碼字錯誤率 $P_w$', pc(w)], ['不編碼時', pc(p.p)], ['本次抽樣', `${bad}/${N} 錯`], ['碼率', '1/' + n]]}; }},
{id: 'inter', name: '交錯', cam: [4.5, 7, 11.5], tgt: [0, 1.2, 0],
 lead: '衰落常常一次吃掉一整串位元。交錯器先把位元打散再送出，解交錯之後，錯誤就分散到不同碼字，每個碼字只剩少量錯誤，編碼才救得回來。',
 ctl: [pick('D', '交錯深度 $D$', [[1, '1（不交錯）'], [2, '2'], [4, '4'], [8, '8']], 4), sl('b', '深衰落長度 $b$', 1, 16, 1, 4, '個符號'), sl('s', '衰落發生位置', 0, 40, 1, 18)],
 sym: {D: ['D', '交錯深度：同一碼字的相鄰位元，送出時隔幾個位置'], Ts: ['T_s', '一個符號的時間'], Tc: [R`T_{coh}`, '通道同調時間，也就是衰落持續多久'], b: ['b', '一次深衰落蓋住幾個符號'], e: [R`e_{max}`, '單一碼字分到的錯誤數上限']},
 f: [['打散的條件', R`\S{D}{D}\,\S{Ts}{T_s}\ \ge\ \S{Tc}{T_{coh}}`, '相鄰位元要隔超過同調時間，衰落才近似獨立。', 1], ['每個碼字分到的錯誤', R`\S{e}{e_{max}}=\left\lceil \frac{\S{b}{b}}{\S{D}{D}}\right\rceil,\qquad \S{b}{b}\approx\frac{\S{Tc}{T_{coh}}}{\S{Ts}{T_s}}`, '在一個交錯區塊內成立。突發錯誤跨到下一個區塊時，仍以畫面實際數到的為準。']],
 see: '後排是送出的順序，紅色區段落在深衰落。前方矩陣的每一橫列是一個碼字。把 $D$ 從 1 調到 8，紅點會從擠在同一列變成分散到各列。',
 q: ['交錯有什麼代價？能降低平均錯誤率嗎？', '代價是延遲和記憶體，要收滿一個區塊才能解交錯。它不改變原始的位元錯誤率，只改變錯誤的分布，所以要和編碼一起用才有效。'],
 ref: 'M §14.8.1（367）；G §8.2.10（254）',
 build(G, p) {
  const n = 7, W = 8, T = n * W, dx = 12 / T, X = i => -6 + (i + .5) * dx, er = Array(T).fill(0), cnt = Array(W).fill(0); G.floor(13.4, 8, 0, .3);
  const s = p.s, e = Math.min(T, s + p.b), z = -2.9; for (let i = 0; i < T; i++) { const hit = i >= s && i < e, B = p.D * n, blk = Math.floor(i / B), q = i % B, cw = blk * p.D + q % p.D, bit = Math.floor(q / p.D); if (hit) { er[cw * n + bit] = 1; cnt[cw]++; } const o = G.bar(X(i), z, dx * .8, .35, .5, hit ? 'err' : ['sig', 'out', 'ref', 'soft'][cw % 4], 1); if (hit) G.key('b', o); }
  const mid = (s + e) / 2, env = span(0, T, 160, i => [-6 + i * dx, 2.2 + .35 * Math.sin(i * .5) - 1.75 * Math.exp(-(((i - mid) / (p.b * .55 + .6)) ** 4)), z]); G.key('Tc', G.curve(env, 'ref', .045)); G.txt('訊號強度隨時間變化', [-4.5, 2.6, z]);
  G.dim([X(s) - dx / 2, .75, z + .3], [X(e - 1) + dx / 2, .75, z + .3], 'err'); G.lab('Tc', [X(mid), 1, z], null); G.lab('b', [X(mid) - dx / 2, .4, z + .4], p.b); G.lab('Ts', [X(3), .4, z + .3], null); G.key('Ts', G.dim([X(3) - dx / 2, .42, z + .3], [X(3) + dx / 2, .42, z + .3], 'ink', .012));
  for (let c = 0; c < W; c++) for (let b = 0; b < n; b++) { const h = er[c * n + b]; const o = G.bar((b - 3) * .9, -1.6 + c * .62, .7, h ? .55 : .2, .46, h ? 'err' : ['sig', 'out', 'ref', 'soft'][c % 4], 1); if (h) G.key('e', o); }
  const mx = Math.max(...cnt), mi = cnt.indexOf(mx); G.lab('e', [3.4, .4, -1.6 + mi * .62], mx); const de = Math.max(1, p.D); G.key('D', G.dim([-3.5, .3, -1.9], [-3.5, .3, -1.9 + de * .62], 'ink')); G.lab('D', [-3.6, .35, -1.9 + de * .31], p.D); G.txt('解交錯後：一列一個碼字', [4.6, .3, 2.6]);
  return {read: [['單一碼字最多錯', mx + ' 個'], ['(7,4) 碼可更正 1 個', mx <= 1 ? '全部救回' : `${cnt.filter(x => x > 1).length} 個碼字失敗`, mx <= 1 ? 'ok' : 'bad'], ['解交錯要等', p.D * n + ' 個符號']]}; }}
]});

const MODS = [['BPSK', 'BPSK'], ['QPSK', 'QPSK'], ['8-PSK', '8-PSK'], ['16-PSK', '16-PSK'], ['16-QAM', '16-QAM'], ['BFSK', 'BFSK（正交）']];
STAGES.push({id: 'mod', g: 'tx', name: '調變與訊號空間', short: '調變', views: [
{id: 'space', name: '訊號空間', cam: [5, 8, 9.5], tgt: [0, .6, 0],
 lead: '把每個符號畫成平面上的一點：點到原點距離的平方是符號能量，點和點的距離決定抗雜訊能力。柱子的高度就是該符號的能量。',
 ctl: [pick('m', '調變', MODS, '16-QAM')],
 sym: {f1: [R`\phi_1`, '第一個基底函數（同相軸，或 BFSK 的第一個頻率）'], f2: [R`\phi_2`, '第二個基底函數（正交軸，或 BFSK 的第二個頻率）'], s: ['s_m', '第 m 個符號的位置向量'], M: ['M', '星座點的數目'], Es: ['E_s', '平均符號能量，虛線圓的半徑是它的平方根'], Eb: ['E_b', '平均每位元能量'], dm: [R`d_{min}`, '最近兩點的距離，主導高 SNR 的錯誤率'], d: ['d', '最近距離的一半，也就是到判決邊界的距離'], pk: [R`|s|_{max}^2`, '能量最大的符號']},
 f: [['平均能量', R`\S{Es}{E_s}=\frac1{\S{M}{M}}\sum_{m}|\S{s}{s_m}|^2,\qquad \S{Eb}{E_b}=\frac{\S{Es}{E_s}}{\log_2\S{M}{M}}`, '', 1], ['16-QAM', R`\S{Es}{E_s}=10\,\S{d}{d}^2,\quad \S{dm}{d_{min}}=2\S{d}{d}=2\sqrt{\S{Es}{E_s}/10}`, '點放在 $\\pm d,\\pm3d$。', 1], ['M-PSK', R`\S{dm}{d_{min}}=2\sqrt{\S{Es}{E_s}}\,\sin\frac{\pi}{\S{M}{M}}`, '所有點在同一個圓上。', 1], ['符號的峰均比', R`\text{PAPR}=\frac{\S{pk}{|s|_{max}^2}}{\S{Es}{E_s}}`, '只看星座點，未計入脈衝成形造成的起伏。']],
 see: '先選 16-QAM 再選 16-PSK。平均能量相同時，16-PSK 的點擠在圓上，$d_{min}$ 比較小；但它的柱子一樣高，功率放大器比較好做。',
 q: ['平均能量相同，16-QAM 的 $d_{min}$ 比 16-PSK 大多少？', '$0.632\\sqrt{E_s}$ 對 $0.390\\sqrt{E_s}$，換成能量差 $20\\log_{10}(0.632/0.390)\\approx4.2$ dB。'],
 ref: 'M §11.2.4（252–254）、§11.3（254–270）；G §5.1（137–151）、§5.3（151–161）；例題 M Ex 11.2（265）',
 build(G, p) {
  const c = M.constel(p.m), s = 3, dm = M.dmin(c), pk = Math.max(...c.map(a => a[0] ** 2 + a[1] ** 2)), P = a => [a[0] * s, -a[1] * s]; G.floor(10.5, 9);
  G.arrow([-4.7, 0, 0], [4.8, 0, 0], 'mute', .025); G.arrow([0, 0, 4.2], [0, 0, -4.2], 'mute', .025); G.lab('f1', [4.8, 0, 0]); G.lab('f2', [0, 0, -4.2]);
  range(48, i => { const a = i / 48 * 2 * Math.PI, b = (i + .5) / 48 * 2 * Math.PI; G.key('Es', G.line([s * Math.cos(a), .02, s * Math.sin(a)], [s * Math.cos(b), .02, s * Math.sin(b)], 'ref', .022)); }); G.lab('Es', [-s * .94, 0, s * .34], '1');
  let pi = 0; c.forEach((a, i) => { const e = a[0] ** 2 + a[1] ** 2, [x, z] = P(a); if (e > c[pi][0] ** 2 + c[pi][1] ** 2 + 1e-6) pi = i; const o = [G.cyl(x, e * .6, z, .1, .1, e * 1.2, 'soft'), G.ball(x, e * 1.2 + .1, z, .19, 'sig')]; G.key('M', o); if (Math.abs(e - pk) < 1e-6) G.key('pk', o); });
  let i0 = 0, j0 = 1, bs = -99; c.forEach((a, i) => c.forEach((b, j) => { if (j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - dm) < 1e-6) { const t = -a[1] - b[1] + (a[0] + b[0]) * .4; if (t > bs) { bs = t; i0 = i; j0 = j; } } }));
  const [x1, z1] = P(c[i0]), [x2, z2] = P(c[j0]), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2; G.key('dm', G.dim([x1, .06, z1], [x2, .06, z2], 'err', .035)); G.lab('dm', [mx, .06, mz], fx(dm, 3)); G.key('d', G.line([x1, .2, z1], [mx, .2, mz], 'out', .04)); G.lab('d', [(x1 + mx) / 2, .2, (z1 + mz) / 2], fx(dm / 2, 3));
  const sm = c.findIndex((a, i) => i !== i0 && i !== j0 && a[0] <= 0 && a[1] >= 0), q = P(c[sm < 0 ? 0 : sm]); G.key('s', G.arrow([0, .1, 0], [q[0], .1, q[1]], 'out', .035)); G.lab('s', [q[0] * .55, .1, q[1] * .55]);
  const bit = Math.log2(c.length), w = P(c[pi]); G.lab('pk', [w[0], pk * 1.2 + .25, w[1]], fx(pk, 2)); G.lab('M', [4.4, 0, 3.6], c.length); G.key('Eb', G.bar(4.4, -3.4, .5, 1.2 / bit, .5, 'ref')); G.lab('Eb', [4.4, 1.2 / bit, -3.4], fx(1 / bit, 2));
  return {read: [['每符號位元數', bit], ['$d_{min}/\\sqrt{E_s}$', fx(dm, 3)], ['PAPR', `${fx(pk, 2)}（${fx(M.dB(pk), 1)} dB）`], ['$d_{min}^2/E_b$', fx(dm * dm * bit, 2)]]}; }}
]});

STAGES.push({id: 'pulse', g: 'tx', name: '脈衝成形與鄰頻干擾', short: '脈衝', views: [
{id: 'nyq', name: 'Nyquist 準則', cam: [4, 6, 11.5], tgt: [0, .7, 0],
 lead: '每個符號乘上一個脈衝再相加，就是送出的波形。脈衝的尾巴會拖到別的符號，但只要在取樣時刻剛好為零，就不會互相干擾（ISI）。',
 ctl: [sl('a', '滾降係數 $\\alpha$', 0, 1, .05, .35), sl('e', '取樣時間誤差', 0, .4, .02, 0, '$T_s$'), again('換一組符號')],
 sym: {s: [R`s_{LP}(t)`, '低通等效的發射波形，所有脈衝的總和'], c: ['c_i', '第 i 個符號，這裡取 ±1'], g: ['g(t)', '基本脈衝'], T: ['T_s', '符號間隔'], n: ['n', '取樣編號'], a: [R`\alpha`, '滾降係數：越大尾巴越短，占用頻寬越多']},
 f: [['脈衝振幅調變', R`\S{s}{s_{LP}(t)}=\sum_i \S{c}{c_i}\,\S{g}{g}(t-i\S{T}{T_s})`], ['Nyquist 準則', R`\S{g}{g}(\S{n}{n}\S{T}{T_s})=\delta[\S{n}{n}]=\begin{cases}1,&\S{n}{n}=0\\0,&\S{n}{n}\ne0\end{cases}`, '前提是通道沒有多徑延遲。', 1]],
 see: '後面每條帶子是一個符號的脈衝，最前面的粗線是總和。取樣誤差為 0 時，圓點剛好落在 ±1。把誤差拉大，再比較 $\\alpha=0$ 和 $\\alpha=1$ 的偏差。',
 q: ['$\\alpha$ 越大越好嗎？', '不是。$\\alpha$ 大，尾巴衰減快，對取樣誤差較不敏感；但占用頻寬是 $(1+\\alpha)/T_s$，頻譜效率會變差。'],
 ref: 'M §11.1–11.2.1（245–250）；G §5.5（165–168）',
 build(G, p) {
  const N = 7, r = M.rng(p.seed + 1), c = range(N, () => r() < .5 ? -1 : 1), X = t => (t - 3) * 1.45, y0 = 1.3, A = 1; G.floor(13, 8.6, 0, .2);
  for (let i = 0; i < N; i++) { const z = -3.4 + i * .72, q = span(-1.1, 7.1, 180, t => [X(t), y0 + A * c[i] * M.rcTime(t - i, p.a), z]); const o = G.curve(q, c[i] > 0 ? 'sig' : 'out', .032); G.key('g', o); G.curtain(q, c[i] > 0 ? 'sig' : 'out', .13, y0); G.key('c', G.ball(X(i), y0 + A * c[i], z, .1, c[i] > 0 ? 'sig' : 'out')); }
  const f = t => c.reduce((s, x, i) => s + x * M.rcTime(t - i, p.a), 0), zf = 2.9; G.key('s', G.curve(span(-1.1, 7.1, 260, t => [X(t), y0 + A * f(t), zf]), 'ink', .06)); G.line([X(-1.1), y0, zf], [X(7.1), y0, zf], 'mute', .012); let mx = 0;
  for (let i = 0; i < N; i++) { const v = f(i + p.e), er = Math.abs(v - c[i]); mx = Math.max(mx, er); G.dash([X(i + p.e), 0, zf], [X(i + p.e), y0 + v, zf], 'mute', .014); G.key('n', G.ball(X(i + p.e), y0 + A * v, zf, .13, er > .15 ? 'err' : 'ref')); }
  G.lab('s', [X(-.7), y0 + f(-.7), zf]); G.lab('g', [X(1), y0 + c[1], -3.4 + .72]); G.lab('c', [X(4), y0 + c[4], -3.4 + 4 * .72], c[4] > 0 ? '+1' : '−1'); G.key('T', G.dim([X(2), .12, zf + .4], [X(3), .12, zf + .4])); G.lab('T', [X(2.5), .12, zf + .4]); G.lab('n', [X(5 + p.e), y0 + f(5 + p.e), zf], 5); G.lab('a', [X(6.6), y0 + c[0] * M.rcTime(6.6, p.a), -3.4], fx(p.a, 2)); G.txt('時間 $t$', [6.2, .1, zf]);
  return {read: [['取樣點最大偏差（ISI）', fx(mx, 2), mx > .15 ? 'bad' : 'ok'], ['占用頻寬', `${fx(1 + p.a, 2)}/Ts`]]}; }},
{id: 'aci', name: '鄰頻干擾', cam: [3.5, 5.2, 11.5], tgt: [0, 1.5, 0],
 lead: '隔壁頻道的頻譜會漏進自己的接收濾波器。把干擾頻譜和接收濾波器相乘，重疊部分積分，就是鄰頻干擾功率。',
 ctl: [pick('r', '濾波器 $G(f)$', [[0, 'RC'], [1, 'RRC']], 1), sl('a', '滾降係數 $\\alpha$', .05, 1, .05, .5), sl('df', '載波間距 $\\Delta f$', .8, 2.2, .05, 1.25, '/Ts'), sl('snr', 'SNR', 0, 40, 1, 20, 'dB'), pick('k', '鄰居', [[2, '左右兩側'], [1, '只有一側']], 2)],
 sym: {G: ['G(f)', '發射和接收共用的濾波器'], a: [R`\alpha`, '滾降係數'], T: ['T_s', '符號時間，頻率軸以它的倒數為單位'], df: [R`\Delta f`, '兩個載波的間距'], W: [R`B_{edge}`, '單邊頻寬邊界'], SIR: [R`\text{SIR}`, '訊號對干擾功率比'], SNR: [R`\text{SNR}`, '訊號對雜訊功率比'], SINR: [R`\text{SINR}`, '訊號對干擾加雜訊功率比']},
 f: [['升餘弦占用頻寬', R`|f|\le \S{W}{B_{edge}}=\frac{1+\S{a}{\alpha}}{2\S{T}{T_s}}`, '$\\Delta f\\ge2B_{edge}$ 時完全不重疊。', 1], ['鄰頻 SIR', R`\S{SIR}{\text{SIR}}=\frac{\int|\S{G}{G(f)}|^4\,df}{\int|\S{G}{G}(f-\S{df}{\Delta f})|^2\,|\S{G}{G(f)}|^2\,df}`, '假設各用戶功率相同。這是單側鄰居的式子；左右兩側都有鄰居時干擾加倍，SIR 少 3 dB。', 1], ['合併雜訊', R`\S{SINR}{\text{SINR}}=\frac{1}{1/\S{SIR}{\text{SIR}}+1/\S{SNR}{\text{SNR}}}`, '全部用線性值，不是 dB。', 1]],
 see: '前排是自己的頻道，後排是右側的鄰居，紅色是漏進來的功率（濾波後）。同樣的間距下切換 RC 和 RRC，紅色面積會差很多。',
 q: ['為什麼發射和接收各放一個 RRC？', '兩個 RRC 相乘等於 RC，整體沒有 ISI；接收端又剛好是匹配濾波器，SNR 最大。代價是單一濾波器的截止較緩，鄰頻抑制比 RC 差。'],
 ref: 'M §11.1–11.2.1（245–250）；G §5.5（165–168）；例題 M Ex 11.1（249）',
 build(G, p) {
  const X = f => (f - .6) * 3.4, g = f => p.r ? Math.sqrt(M.rcSpec(f, p.a)) : M.rcSpec(f, p.a), H = 3; G.floor(13, 6.6); const cv = (fn, a, b, z, c, w = .05) => { const q = span(a, b, 220, f => [X(f), H * fn(f), z]); return [G.curve(q, c, w), G.curtain(q, c, .3)]; };
  G.arrow([-5.9, 0, 1.9], [6.2, 0, 1.9], 'mute', .022); G.txt('頻率 $f$', [6.2, 0, 1.9], 'axis');
  G.key('G', cv(g, -1.1, 1.1, 1.1, 'sig')); cv(f => g(f - p.df), p.df - 1.1, Math.min(p.df + 1.1, 2.4), -1.4, 'ref'); const sir = M.sirACI(p.df, p.a, p.r) / p.k, snr = M.un(p.snr), sinr = 1 / (1 / sir + 1 / snr);
  const ov = f => (g(f) * g(f - p.df)) ** 2, q = span(p.df - 1.05, 1.05, 160, f => [X(f), H * Math.sqrt(Math.max(0, ov(f))), 1.12]); if (q.length && p.df < 2.1) G.key('SIR', G.curtain(q, 'err', .9), G.curve(q, 'err', .04)); G.txt('漏進來的干擾', [X(p.df * .5), .25 + H * Math.sqrt(ov(p.df / 2)), 1.12]);
  const we = (1 + p.a) / 2; G.key('W', G.dash([X(we), 0, 1.1], [X(we), 2, 1.1], 'ink', .025)); G.lab('W', [X(we), 2, 1.1], fx(we, 2) + '/Ts'); G.key('df', G.dim([X(0), 3.35, 0], [X(p.df), 3.35, 0])); G.lab('df', [X(p.df / 2), 3.35, 0], fx(p.df, 2) + '/Ts'); G.lab('G', [X(-.25), H, 1.1]); G.key('a', G.line([X((1 - p.a) / 2), .05, 1.3], [X(we), .05, 1.3], 'out', .06)); G.lab('a', [X(-.5), H * g(.5), 1.1], fx(p.a, 2)); G.key('T', G.dim([X(-.5), -.0, 2.4], [X(.5), 0, 2.4], 'ink')); G.lab('T', [X(0), 0, 2.4], null, '1/T_s');
  const y = d => M.clamp(d, 0, 45) / 45 * 3, b = (x, v, c, k) => { G.key(k, G.bar(x, 2.7, .5, Math.max(.03, y(v)), .5, c)); G.lab(k, [x, y(v), 2.7], v > 90 ? '∞' : fx(v, 1)); }; b(3.3, M.dB(sir) > 90 ? 99 : M.dB(sir), 'err', 'SIR'); b(4.5, p.snr, 'soft', 'SNR'); b(5.7, M.dB(sinr), 'out', 'SINR');
  return {read: [['SIR', sir > 1e9 ? '不重疊' : fx(M.dB(sir), 1) + ' dB'], ['SINR', fx(M.dB(sinr), 1) + ' dB'], ['受限於', sir < snr ? '鄰頻干擾' : '雜訊']]}; }}
]});

STAGES.push({id: 'ofdm', g: 'tx', name: 'OFDM', short: 'OFDM', views: [
{id: 'orth', name: '正交子載波', cam: [4.5, 5.5, 11], tgt: [0, 1.2, 0],
 lead: '把高速資料拆成很多條低速子載波。每條的頻譜會重疊，但在別條的峰值處剛好為零，所以互不干擾。一旦頻率偏移，零點就對不準。',
 ctl: [pick('N', '子載波數 $N$', [[4, '4'], [8, '8'], [12, '12']], 8), sl('e', '頻率偏移 $\\varepsilon$', 0, .5, .01, 0, 'Δf')],
 sym: {df: [R`\Delta f`, '子載波間距，維持正交的最小值'], T: ['T_s', '有用的符號時間（不含 CP）'], W: ['W', '總頻寬'], N: ['N', '子載波數'], e: [R`\varepsilon`, '頻率偏移除以子載波間距'], ici: [R`P_{ICI}`, '其他子載波漏進來的功率']},
 f: [['正交的最小間距', R`\S{df}{\Delta f}=\frac{1}{\S{T}{T_s}}=\frac{\S{W}{W}}{\S{N}{N}}`, '', 1], ['為什麼正交', R`\int_0^{\S{T}{T_s}}e^{\,j2\pi(n-m)\S{df}{\Delta f}\,t}\,dt=\begin{cases}\S{T}{T_s},&n=m\\0,&n\ne m\end{cases}`, '剛好積滿整數個週期，結果為零。'], ['頻率偏移造成的 ICI', R`\frac{\S{ici}{P_{ICI}}}{P_{sig}}=\frac{\sum_{m\ne0}\text{sinc}^2(m+\S{e}{\varepsilon})}{\text{sinc}^2(\S{e}{\varepsilon})}`, '$\\text{sinc}(x)=\\sin(\\pi x)/(\\pi x)$，各子載波功率相同。考試重點是成因：頻偏、Doppler 或 CP 不足。']],
 see: '每片帶子是一條子載波，往後排開只是方便觀看。紅點是取樣位置上其他子載波漏進來的量。$\\varepsilon=0$ 時紅點全部貼在地面。',
 q: ['子載波數 $N$ 加倍、總頻寬不變，對什麼有利、對什麼不利？', '$T_s=N/W$ 加倍，CP 的比例變小，更能抵抗延遲擴散；但 $\\Delta f$ 減半，對 Doppler 和頻率偏移更敏感，PAPR 也更高。'],
 ref: 'M §19.1–19.2（475–477）、§19.7（490–493）；G §12.1–12.2（369–373）',
 build(G, p) {
  const N = p.N, w = 10 / (N + 1), X = f => (f - (N - 1) / 2) * w, Z = n => 1.8 - n * 4.4 / N, m = N >> 1, H = 2.8; G.floor(13.4, 7); G.arrow([-6.3, 0, 2.6], [6.4, 0, 2.6], 'mute', .022); G.txt('頻率 $f$', [6.4, 0, 2.6], 'axis');
  for (let n = 0; n < N; n++) { const q = span(-1.3, N + .3, 260, f => [X(f), H * M.sinc(f - n) ** 2, Z(n)]), o = [G.curve(q, n === m ? 'sig' : 'soft', n === m ? .05 : .03), G.curtain(q, n === m ? 'sig' : 'soft', n === m ? .4 : .2)]; G.key('N', o); }
  let I = 0; const s = M.sinc(p.e) ** 2; for (let n = 0; n < N; n++) { const a = M.sinc(m + p.e - n) ** 2; if (n !== m) I += a; G.key('ici', G.ball(X(m + p.e), H * a, Z(n), n === m ? .12 : .09, n === m ? 'ref' : 'err')); } G.key('e', G.line([X(m + p.e), .02, 2.6], [X(m + p.e), .02, Z(N - 1)], 'ref', .025));
  G.lab('e', [X(m + p.e), .02, 2.6], fx(p.e, 2)); G.key('df', G.dim([X(0), .06, 2.25], [X(1), .06, 2.25])); G.lab('df', [X(.5), .06, 2.25]); G.key('W', G.dim([X(-.5), 0, 3.1], [X(N - .5), 0, 3.1], 'out')); G.lab('W', [X(1.2), 0, 3.1], null); G.lab('N', [X(N - 1), H, Z(N - 1)], N); G.key('T', G.dash([X(m - 1), 0, Z(m)], [X(m - 1), 1.2, Z(m)], 'ink')); G.lab('T', [X(m - 1), 1.2, Z(m)], null, '1/T_s'); G.lab('ici', [X(m + p.e), H * M.sinc(1 - p.e) ** 2, Z(m + 1)], I / s < 1e-9 ? '0' : fx(M.dB(I / s), 0) + ' dB');
  return {read: [['中間子載波的 ICI', I / s < 1e-9 ? '0（完全正交）' : fx(M.dB(I / s), 1) + ' dB', p.e > .1 ? 'bad' : 'ok'], ['剩餘訊號功率', pc(s)], ['ICI 造成的 SIR 上限', I / s < 1e-9 ? '∞' : fx(-M.dB(I / s), 1) + ' dB']]}; }},
{id: 'cp', name: '循環字首', cam: [3, 6.5, 11.5], tgt: [0, 1, 0],
 lead: '把符號尾端複製到最前面，當作緩衝。只要多徑延遲不超過這段長度，FFT 視窗裡就只有同一個符號，寬頻通道變成許多個簡單的乘法。',
 ctl: [sl('cp', '字首長度 $T_{cp}$', 0, .35, .01, .2, 'Ts'), sl('tm', '最大延遲 $\\tau_{max}$', .02, .35, .01, .12, 'Ts'), sl('a', '第二條路徑振幅', 0, .95, .05, .7)],
 sym: {cp: [R`T_{cp}`, '循環字首長度'], T: ['T_s', '有用的符號時間，也是 FFT 視窗長度'], tm: [R`\tau_{max}`, '最大額外延遲'], y: ['y_k', '第 k 個子載波的接收值'], H: ['H_k', '通道在第 k 個子載波的增益'], c: ['c_k', '送出的符號'], n: ['n_k', '雜訊'], ch: [R`\hat c_k`, '等化後的符號'], eta: [R`\eta`, '有用時間占整個符號的比例']},
 f: [['沒有 ISI 的條件', R`\S{cp}{T_{cp}}>\S{tm}{\tau_{max}}`, '', 1], ['單抽頭等化', R`\S{y}{y_k}=\S{H}{H_k}\S{c}{c_k}+\S{n}{n_k},\qquad \S{ch}{\hat c_k}=\frac{\S{y}{y_k}}{\S{H}{H_k}}`, '線性卷積變成循環卷積，FFT 之後各子載波獨立。', 1], ['代價', R`\S{eta}{\eta}=\frac{\S{T}{T_s}}{\S{T}{T_s}+\S{cp}{T_{cp}}}`, '速率和 SNR 都要乘上這個比例。', 1]],
 see: '前排是直達路徑，中排是延遲路徑，框框是 FFT 視窗。把 $\\tau_{max}$ 調到超過 $T_{cp}$，上一個符號會以紅色闖進視窗。後排柱子是各子載波的 $|H_k|$。',
 q: ['$T_{cp}=T_s/4$ 時，速率和 SNR 損失多少？', '$\\eta=1/1.25=0.8$，速率剩 80%，SNR 損失 $10\\log_{10}0.8\\approx-0.97$ dB。'],
 ref: 'M §19.3–19.4.2（478–483）；G §12.2（370–373）',
 build(G, p) {
  const L = 1 + p.cp, u = 3.7, X = t => -3.6 + t * u, h = .55, clip = (a, b) => [Math.max(a, -.62), Math.min(b, 2.62)]; G.floor(13.4, 8.4, 0, -.2);
  const row = (z, dl, amp) => { for (let i = -1; i < 3; i++) { const s = i * L + dl, seg = (a, b, c, k) => { const [x, y] = clip(a, b); if (y - x < .004) return; const o = G.bar((X(x) + X(y)) / 2, z, (y - x) * u - .02, h * amp + .05, .7, c); if (k) G.key(k, o); return o; }; seg(s - p.cp, s, 'ref', 'cp'); seg(s, s + 1 - p.cp, i === 0 ? 'sig' : 'soft'); seg(s + 1 - p.cp, s + 1, i === 0 ? 'out' : 'soft'); } };
  row(2.2, 0, 1); row(1.1, p.tm, Math.max(.1, p.a)); const bad = p.tm > p.cp; if (bad) G.key('tm', G.bar((X(0) + X(p.tm - p.cp)) / 2, 1.1, (p.tm - p.cp) * u, h * p.a + .35, .78, 'err'));
  for (const [a, b] of [[0, 0], [1, 1]]) G.line([X(a), 0, 3], [X(a), 1.35, 3], 'ink', .03), G.line([X(a), 1.35, 3], [X(a), 1.35, .5], 'ink', .03), G.line([X(a), 0, .5], [X(a), 1.35, .5], 'ink', .03); G.key('T', G.dim([X(0), 1.35, 3], [X(1), 1.35, 3])); G.lab('T', [X(.5), 1.35, 3]); G.txt('FFT 視窗', [X(.82), 1.35, .5]);
  G.lab('cp', [X(-p.cp / 2), .6, 2.2], fx(p.cp, 2) + ' Ts'); G.key('tm', G.dim([X(L - p.cp), .75, 1.65], [X(L - p.cp + p.tm), .75, 1.65], bad ? 'err' : 'ink')); G.lab('tm', [X(L - p.cp + p.tm / 2), .75, 1.65], fx(p.tm, 2) + ' Ts'); G.txt('直達路徑', [-6.2, .3, 2.2]); G.txt('延遲路徑', [-6.2, .3, 1.1]); G.txt('複製到前面', [X(1 - p.cp / 2), .6, 2.2]); if (bad) G.txt('上一個符號闖進來', [X((p.tm - p.cp) / 2), .8, 1.1]);
  const N = 16, D = p.tm * N; for (let k = 0; k < N; k++) { const a = 2 * Math.PI * k * D / N, H = Math.hypot(1 + p.a * Math.cos(a), p.a * Math.sin(a)), x = -5.6 + k * .62; G.key('H', G.bar(x, -2.9, .34, H, .4, 'sig')); if (k === 3) G.lab('H', [x, H, -2.9], fx(H, 2)); if (k === 7) { G.key('y', G.bar(x, -1.7, .34, H * .8 + .1, .34, 'ref')); G.lab('y', [x, H * .8 + .1, -1.7]); } }
  G.txt('子載波 $k$', [4.5, 0, -2.9], 'axis'); G.key('c', G.bar(-3.7, -1.7, .34, .8, .34, 'soft')); G.lab('c', [-3.7, .8, -1.7]); G.key('n', G.bar(1, -1.7, .34, .1, .34, 'err')); G.lab('n', [1, .1, -1.7]); G.key('ch', G.bar(3.2, -1.7, .34, .85, .34, 'out')); G.lab('ch', [3.2, .85, -1.7]); const et = 1 / L; G.key('eta', G.bar(5.9, -2.2, .4, et * 2, .4, 'out'), G.bar(5.9, -2.2, .4, (1 - et) * 2, .4, 'ref', 1, et * 2)); G.lab('eta', [5.9, 2, -2.2], pc(et));
  return {read: [['符號間干擾', bad ? '有，字首太短' : '沒有', bad ? 'bad' : 'ok'], ['速率剩下', pc(et)], ['SNR 損失', fx(-M.dB(et), 2) + ' dB']]}; }},
{id: 'papr', name: 'IFFT 與 PAPR', cam: [4.5, 6, 11], tgt: [0, 1.4, 0],
 lead: '發射端用 IFFT 把所有子載波加在一起。相位剛好對齊時會疊出很高的峰值，功率放大器必須預留餘裕（back-off）。',
 ctl: [pick('N', '子載波數 $N$', [[4, '4'], [8, '8'], [16, '16']], 8), pick('m', '子載波相位', [[0, '隨機 QPSK'], [1, '全部對齊']], 0), again('換一組資料')],
 sym: {s: ['s_k', '第 k 個時間取樣'], c: ['c_n', '第 n 個子載波上的符號'], N: ['N', '子載波數'], n: ['n', '子載波編號'], k: ['k', '時間取樣編號'], T: ['T_s', '符號時間'], pk: [R`|s|^2_{max}`, '峰值功率'], av: [R`\overline{|s|^2}`, '平均功率']},
 f: [['IFFT', R`\S{s}{s_k}=\frac{1}{\sqrt{\S{T}{T_s}}}\sum_{\S{n}{n}=0}^{\S{N}{N}-1}\S{c}{c_n}\,e^{\,j2\pi\S{n}{n}\S{k}{k}/\S{N}{N}}`, '', 1], ['峰均比', R`\text{PAPR}=\frac{\S{pk}{|s|^2_{max}}}{\S{av}{\overline{|s|^2}}}\ \le\ \S{N}{N}\cdot\text{PAPR}_{mod}`, '所有子載波同相時到達上限。', 1]],
 see: '後面細線是各子載波的實部，前面實心曲線是瞬時功率。切到「全部對齊」，$t=0$ 會出現 $N$ 倍平均功率的尖峰。',
 q: ['$N=64$、QPSK，最壞的 PAPR 是多少 dB？', 'QPSK 本身的 PAPR 是 1，最壞為 64 倍，$10\\log_{10}64\\approx18$ dB。實際上所有子載波同相的機率非常低。'],
 ref: 'M §19.3（478）、§19.6（487–490）；G §12.2（370–373）',
 build(G, p) {
  const N = p.N, r = M.rng(p.seed + 5), ph = range(N, () => p.m ? 0 : Math.PI / 4 + Math.floor(r() * 4) * Math.PI / 2), X = t => -5.6 + t * 11.2; G.floor(13, 7.6); G.txt('時間 $t$', [6.1, 0, 2.7], 'axis');
  for (let n = 0; n < N; n++) { const z = -3.3 + n * 4.2 / N; G.key('c', G.ball(-6.1, 1.2, z, .09, 'out')); G.key('n', G.curve(span(0, 1, 40 + n * 9, t => [X(t), 1.2 + .55 / Math.sqrt(N) * 1.6 * Math.cos(2 * Math.PI * n * t + ph[n]), z]), 'soft', .025)); }
  const S = t => { let a = 0, b = 0; for (let n = 0; n < N; n++) { a += Math.cos(2 * Math.PI * n * t + ph[n]); b += Math.sin(2 * Math.PI * n * t + ph[n]); } return (a * a + b * b) / N; }, H = 3.8 / N, q = span(0, 1, 420, t => [X(t), Math.max(.01, H * S(t)), 2.4]); let mx = 0, mt = 0; for (let i = 0; i <= 4000; i++) { const v = S(i / 4000); if (v > mx + 1e-9) { mx = v; mt = i / 4000; } }
  G.curtain(q, 'sig', .45); G.curve(q, 'sig', .05); G.key('av', G.dash([X(0), H, 2.45], [X(1), H, 2.45], 'ref', .03)); for (let k = 0; k < N; k++) G.key('s', G.ball(X(k / N), H * S(k / N), 2.4, .1, 'out')); G.key('pk', G.dash([X(mt), 0, 2.4], [X(mt), H * mx, 2.4], 'err', .03), G.ball(X(mt), H * mx, 2.4, .13, 'err'));
  G.lab('pk', [X(mt), H * mx, 2.4], fx(mx, 1) + ' 倍'); G.lab('av', [X(.97), H, 2.45], '1'); G.lab('c', [-6.1, 1.2, -3.3 + 4.2 / N]); G.lab('n', [X(.8), 1.5, -3.3 + (N - 1) * 4.2 / N], N - 1); G.lab('N', [X(.45), 1.5, -3.3], N); const kk = N / 4 | 0 || 1; G.lab('s', [X(kk / N), H * S(kk / N), 2.4]); G.lab('k', [X(kk / N), 0, 2.4], kk); G.key('T', G.dim([X(0), 0, 3.1], [X(1), 0, 3.1])); G.lab('T', [X(.6), 0, 3.1]);
  return {read: [['PAPR', `${fx(mx, 2)} 倍（${fx(M.dB(mx), 1)} dB）`, mx > .8 * N ? 'bad' : ''], ['理論最壞', `${N} 倍（${fx(M.dB(N), 1)} dB）`]]}; }}
]});

const UC = ['sig', 'ref', 'out'];
STAGES.push({id: 'ma', g: 'tx', name: '多重存取與排程', short: '多重存取', views: [
{id: 'grid', name: '資源分配', cam: [6.5, 7.5, 9.5], tgt: [0, .8, 0],
 lead: '多個使用者共用時間和頻率。固定切開最簡單；OFDMA 把資源切成小格，基地台可以把每一格交給當下通道最好的人。',
 ctl: [pick('m', '方式', [['fd', 'FDMA'], ['td', 'TDMA'], ['rr', 'OFDMA 輪流'], ['mx', 'OFDMA 最大 SNR'], ['pf', 'OFDMA 比例公平']], 'pf'), sl('d', '最遠使用者距離 $d$', .3, 10, .1, 3, 'km'), again('換一組通道')],
 sym: {g: [R`\gamma_k`, '使用者 k 在這一格的瞬時 SNR'], R: ['R_k', '使用者 k 在這一格能達到的速率'], Ra: [R`\bar R_k`, '使用者 k 到目前為止的平均速率'], ks: ['k^*', '被選中的使用者'], Tg: ['T_g', '保護時間，要蓋過傳播延遲'], Bg: ['B_g', '保護頻帶'], d: ['d', '基地台到使用者的距離']},
 f: [['最大 SNR 排程', R`\S{ks}{k^*}=\arg\max_k\ \S{g}{\gamma_k}`, '總速率最高，但通道差的人可能分不到。'], ['比例公平', R`\S{ks}{k^*}=\arg\max_k\ \frac{\S{R}{R_k}}{\S{Ra}{\bar R_k}}`, '每個人都在自己相對較好的時候傳。', 1], ['TDMA 保護時間', R`\S{Tg}{T_g}\ \gtrsim\ \frac{\S{d}{d}}{c}`, '3 km 約需 10 µs；若要涵蓋來回時間差則加倍。', 1]],
 see: '顏色代表使用者，高度是那一格的速率 $\\log_2(1+\\gamma)$。三人的平均 SNR 分別是 18、10、4 dB。比較「最大 SNR」和「比例公平」的總速率與公平性。',
 q: ['為什麼 OFDMA 有多用戶分集，單純的 FDMA 沒有？', '每個使用者在不同頻率、時間各自衰落。OFDMA 可以逐格選人，使用者越多，越容易有人正處在高峰。FDMA 固定頻帶，遇到衰落只能承受。'],
 ref: 'M §17.2.1（424–425）、§17.3（429–431）、§19.9（497–498）；G §14.2（399–400）、§14.6（414–415）',
 build(G, p) {
  const T = 12, F = 8, r = M.rng(p.seed + 11), av = [18, 10, 4], ph = range(3, () => range(7, () => [r() * 6.28, (r() - .5) * 1.3, (r() - .5) * 2.2])), g = (u, t, f) => { let a = 0, b = 0; for (const [h, x, y] of ph[u]) { a += Math.cos(h + x * t + y * f); b += Math.sin(h + x * t + y * f); } return M.un(av[u]) * (a * a + b * b) / 7; };
  const X = t => (t - 5.5) * .95, Z = f => (3.5 - f) * .72, sum = [0, 0, 0], cnt = [0, 0, 0], avg = [1, 1, 1]; G.floor(13.2, 7.6); G.txt('時間', [6.3, 0, 3.3], 'axis'); G.txt('頻率', [-6.3, 0, -3.3], 'axis'); let best = null, gb, gt;
  for (let t = 0; t < T; t++) { const now = [0, 0, 0]; for (let f = 0; f < F; f++) { let u; const R0 = range(3, k => Math.log2(1 + g(k, t, f))); if (p.m === 'fd') u = [0, 0, -1, 1, 1, -1, 2, 2][f]; else if (p.m === 'td') u = t % 4 === 3 ? -1 : t >> 2; else if (p.m === 'rr') u = (t + f) % 3; else if (p.m === 'mx') u = R0.indexOf(Math.max(...R0)); else { const w = R0.map((x, k) => x / avg[k]); u = w.indexOf(Math.max(...w)); }
    if (u < 0) { const o = G.bar(X(t), Z(f), .88, .05, .66, 'mute', .35); p.m === 'fd' ? (gb = f, G.key('Bg', o)) : (gt = t, G.key('Tg', o)); continue; } const v = R0[u]; sum[u] += v; cnt[u]++; now[u] += v; const o = G.bar(X(t), Z(f), .84, .06 + v * .36, .62, UC[u]); if (!best || v > best.v) best = {v, t, f, u, o}; } avg.forEach((_, k) => avg[k] = .8 * avg[k] + .2 * now[k] / F * 3 + .001); }
  G.key('g', best.o); G.key('ks', best.o); G.lab('g', [X(best.t), .1 + best.v * .36, Z(best.f)], fx(M.dB(2 ** best.v - 1), 0) + ' dB'); G.lab('ks', [X(best.t), .02 + best.v * .2, Z(best.f) + .31], '使用者 ' + 'ABC'[best.u]); const R1 = sum.map(x => x / (T * F)), tot = R1.reduce((a, b) => a + b, 0), J = tot ** 2 / (3 * R1.reduce((a, b) => a + b * b, 0));
  R1.forEach((x, k) => { const o = G.bar(6.3, -1.6 + k * 1.3, .5, .05 + x * .9, .7, UC[k]); G.key('Ra', o); G.txt('ABC'[k], [6.3, 0, -1.6 + k * 1.3 + .4], 'tick'); }); G.lab('Ra', [6.3, .05 + R1[0] * .9, -1.6], fx(R1[0], 2)); const q = p.seed % 2 ? 9 : 5; const o2 = G.cyl(X(q), .03, Z(6), .05, .05, .06, 'ink'); G.key('R', o2); G.lab('R', [X(q), .9, Z(6)], null);
  if (gb == null) { G.key('Bg', G.dim([X(-.6), .05, Z(4.5)], [X(-.6), .05, Z(3.5)])); } if (gt == null) G.key('Tg', G.dim([X(3.5), .05, 3.2], [X(4.5), .05, 3.2])); G.lab('Bg', [X(-.6), .1, Z(gb ?? 4)], gb == null ? '不需要' : null); G.lab('Tg', [X(gt ?? 4), .1, 3.2], p.m === 'fd' ? '不需要' : gt == null ? '由 CP 吸收' : fx(p.d / .3, 1) + ' µs');
  G.cyl(-6.3, .6, 3.2, .04, .12, 1.2, 'ink'); G.key('d', G.arrow([-6.3, 1.1, 3.2], [-3.6, .35, 3.7], 'ref', .025)); G.lab('d', [-5, .8, 3.4], fx(p.d, 1) + ' km');
  return {read: [['總速率', fx(tot, 2) + ' bit/s/Hz'], ['A／B／C 分到', cnt.map(x => pc(x / (T * F))).join('、')], ['公平指數（1 最公平）', fx(J, 2), J < .6 ? 'bad' : 'ok'], ['傳播延遲', fx(p.d / .299792, 1) + ' µs']]}; }},
{id: 'aloha', name: 'ALOHA 與 CSMA', cam: [4, 6.5, 11.5], tgt: [0, 1.3, 0],
 lead: '沒有人統一安排時，大家想傳就傳，封包重疊就會碰撞。對齊時槽可以把危險時間減半；先聽再傳（CSMA）又能避開大部分碰撞。',
 ctl: [pick('m', '方式', [['a', '純 ALOHA'], ['s', '時槽 ALOHA'], ['c', 'CSMA']], 'a'), sl('G', '提供負載 $G$', .05, 3, .05, .5), again()],
 sym: {S: ['S', '吞吐量：平均每個封包時間成功幾個'], G: ['G', '提供負載：平均每個封包時間嘗試幾次'], T: ['T_p', '一個封包的時間'], vt: ['T_v', '脆弱時間：這段期間有人傳就會碰撞']},
 f: [['純 ALOHA', R`\S{S}{S}=\S{G}{G}\,e^{-2\S{G}{G}},\quad \S{vt}{T_v}=2\S{T}{T_p}`, '$G=0.5$ 時最大，約 18.4%。', 1], ['時槽 ALOHA', R`\S{S}{S}=\S{G}{G}\,e^{-\S{G}{G}},\quad \S{vt}{T_v}=\S{T}{T_p}`, '$G=1$ 時最大，約 36.8%。', 1]],
 see: '前面五條軌道是五個使用者，紅色封包發生碰撞。後面是吞吐量曲線，圓點是目前的負載。CSMA 沒有列公式，數值來自模擬（感測延遲設為封包時間的 5%）。',
 q: ['純 ALOHA 的脆弱時間為什麼是兩個封包長？', '自己的封包開始前一個封包時間內，或傳送期間內，只要有別人開始傳就會重疊，合計 $2T_p$。Poisson 到達時，這段時間沒有別人的機率是 $e^{-2G}$，所以 $S=Ge^{-2G}$。'],
 ref: 'M §17.4.1–17.4.2（431–434）；G §14.5（412–414）',
 build(G, p) {
  const sim = (L, seed) => { const r = M.rng(seed), a = []; let t = 0; while (t < L) { t += -Math.log(1 - r()) / p.G; let s = p.m === 's' ? Math.ceil(t) : t; if (p.m === 'c' && a.some(q => q.s < s - .05 && q.s + 1 > s)) continue; a.push({s, u: Math.floor(r() * 5)}); } return a; };
  const stat = L => { const r = M.rng(77); let t = 0, ok = 0, last = [], tx = []; while (t < L) { t += -Math.log(1 - r()) / p.G; const s = p.m === 's' ? Math.ceil(t) : t; if (p.m === 'c' && tx.length && tx.slice(-8).some(q => q < s - .05 && q + 1 > s)) continue; tx.push(s); } tx.forEach((s, i) => { if (!((i && s - tx[i - 1] < .9999) || (i + 1 < tx.length && tx[i + 1] - s < .9999))) ok++; }); return ok / L; };
  const cur = p.m === 'a' ? g => g * Math.exp(-2 * g) : g => g * Math.exp(-g), S = p.m === 'c' ? stat(6000) : cur(p.G), a = sim(11, p.seed + 40).filter(q => q.s < 11), X = t => -5.6 + t; G.floor(13, 8.6, 0, .1); let hit = 0;
  for (let u = 0; u < 5; u++) { G.line([-5.8, .02, .2 + u * .75], [6.2, .02, .2 + u * .75], 'mute', .012); G.txt('U' + (u + 1), [-6.1, 0, .2 + u * .75], 'tick'); } if (p.m === 's') range(12, i => G.line([X(i), .02, 0], [X(i), .02, 3.5], 'mute', .012));
  let ref = null; a.forEach((q, i) => { const c = a.some((w, j) => j !== i && Math.abs(w.s - q.s) < .9999); hit += c; const o = G.bar(X(q.s + .5), .2 + q.u * .75, .97, .42, .5, c ? 'err' : 'sig'); if (!ref || Math.abs(q.s - 4) < Math.abs(ref.s - 4)) ref = {...q, o}; }); G.txt('時間', [6.3, 0, 3.6], 'axis');
  ref ||= {s: 4, u: 2}; { const z = .2 + ref.u * .75, w = p.m === 'a' ? [ref.s - 1, ref.s + 1] : p.m === 's' ? [ref.s, ref.s + 1] : [ref.s - .05, ref.s + .05]; G.key('T', G.dim([X(ref.s), .5, z], [X(ref.s + 1), .5, z])); G.lab('T', [X(ref.s + .75), .5, z]); G.key('vt', G.box((X(w[0]) + X(w[1])) / 2, .7, 1.7, w[1] - w[0], 1.4, 3.8, 'ref', .22)); G.lab('vt', [X(w[0]), 1.4, .2], p.m === 'a' ? '2 Tp' : p.m === 's' ? '1 Tp' : '0.1 Tp'); }
  const GX = g => -5.6 + g * 3.8, H = 6; const cv = (f, c, w) => { const q = span(0, 3, 90, g => [GX(g), H * f(g), -3.4]); G.curve(q, c, w); return q; }; cv(g => g * Math.exp(-2 * g), p.m === 'a' ? 'sig' : 'soft', p.m === 'a' ? .06 : .03); cv(g => g * Math.exp(-g), p.m === 's' ? 'sig' : 'soft', p.m === 's' ? .06 : .03); G.txt('純 ALOHA', [GX(2), H * 2 * Math.exp(-4), -3.4]); G.txt('時槽 ALOHA', [GX(2.2), H * 2.2 * Math.exp(-2.2), -3.4]);
  G.arrow([-5.6, 0, -3.4], [6.2, 0, -3.4], 'mute', .02); G.arrow([-5.6, 0, -3.4], [-5.6, 4, -3.4], 'mute', .02); G.key('S', G.dash([GX(p.G), 0, -3.4], [GX(p.G), H * S, -3.4], 'ref', .03), G.ball(GX(p.G), H * S, -3.4, .15, 'ref')); G.lab('S', [GX(p.G), H * S, -3.4], fx(S, 3)); G.key('G', G.ball(GX(p.G), 0, -3.4, .1, 'out')); G.lab('G', [GX(p.G), 0, -3.4], fx(p.G, 2));
  return {read: [['吞吐量 $S$', pc(S)], ['畫面中的碰撞', `${hit}/${a.length} 個封包`, hit ? 'bad' : 'ok'], ['最佳負載', p.m === 'a' ? 'G = 0.5' : p.m === 's' ? 'G = 1' : '視感測延遲而定']]}; }},
{id: 'dup', name: 'FDD 與 TDD', cam: [3, 6.5, 11], tgt: [0, .8, 0],
 lead: '上行和下行要分開，才不會互相蓋掉。FDD 用兩段不同的頻率同時收發；TDD 用同一段頻率輪流收發，換方向時要等電波走完來回。',
 ctl: [pick('m', '雙工方式', [['f', 'FDD'], ['t', 'TDD']], 't'), sl('d', '離基地台的距離 $d$', .3, 30, .1, 6, 'km'), sl('T', 'TDD 週期 $T_{dup}$', .5, 10, .5, 1, 'ms'), sl('Fd', 'FDD 雙工間隔 $F_{dup}$', 5, 200, 5, 90, 'MHz'), sl('tc', '同調時間 $T_{coh}$', .5, 50, .5, 10, 'ms'), sl('bc', '同調頻寬 $B_{coh}$', .1, 10, .1, 1, 'MHz')],
 sym: {d: ['d', '手機到基地台的距離'], Td: [R`T_{dead}`, '手機從停止發射到開始接收的空檔'], T: [R`T_{dup}`, 'TDD 上下行切換一輪的時間'], F: [R`F_{dup}`, 'FDD 上下行的頻率間隔'], Tc: [R`T_{coh}`, '同調時間'], Bc: [R`B_{coh}`, '同調頻寬']},
 f: [['TDD 的空檔', R`\S{Td}{T_{dead}}=\frac{2\S{d}{d}}{c}`, '細胞越大，浪費越多。', 1], ['TDD 上下行通道相同', R`\S{T}{T_{dup}}\ll\S{Tc}{T_{coh}}`, '慢速環境容易成立，可以由上行估計下行。', 1], ['FDD 上下行通道相同', R`\S{F}{F_{dup}}\ll\S{Bc}{B_{coh}}`, '實際上幾乎不成立，所以 FDD 需要回授通道資訊。', 1]],
 see: '橫軸是時間，深度是頻率。綠色是下行，紫色是上行，紅色是 TDD 換方向的空檔。黃色框是通道幾乎不變的範圍：上行和下行要落在同一個框裡，才能互相代用。空檔以外的長度為示意。',
 q: ['細胞半徑 15 km，TDD 的空檔是多少？', '$2\\times15000/(3\\times10^8)=100$ µs。如果週期是 1 ms，就損失 10%。所以大細胞較常用 FDD，小細胞和 WLAN 適合 TDD。'],
 ref: 'M §17.5（436–437）',
 build(G, p) {
  const t = p.m === 't', dead = 2 * p.d / 299.792, X = u => -5.4 + u * 5.2, zD = -1.6, zU = 1.2; G.floor(13.2, 8); G.arrow([-5.6, .01, 3.4], [6.2, .01, 3.4], 'mute', .022); G.txt('時間', [6.2, 0, 3.4], 'axis'); G.arrow([-5.9, .01, 3.2], [-5.9, .01, -3.4], 'mute', .022); G.txt('頻率', [-5.9, 0, -3.4], 'axis'); const sh = Math.min(.9, dead / p.T);
  if (t) { for (let i = 0; i < 2; i++) { const g = Math.min(.42, sh); const w = (1 - g) / 2; G.bar(X(i + w / 2), 0, w * 5.2 - .03, .8, 1.4, 'sig'); const o = G.bar(X(i + w + w / 2), 0, w * 5.2 - .03, .8, 1.4, 'out'); G.key('Td', G.bar(X(i + 1 - g / 2), 0, Math.max(.04, g * 5.2 - .02), .5, 1.4, 'err')); } } else { G.bar(0, zD, 10.6, .8, 1.1, 'sig'); G.bar(0, zU, 10.6, .8, 1.1, 'out'); } G.txt('下行', t ? [X(.2), .8, 0] : [-3.6, .8, zD]); G.txt('上行', t ? [X(.68), .8, 0] : [-3.6, .8, zU]);
  G.lab('Td', t ? [X(1), .5, .2] : [4.6, .8, zU], t ? fx(dead * 1000, 1) + ' µs' : 'FDD 沒有'); G.key('T', G.dim([X(0), 1.35, .7], [X(1), 1.35, .7])); G.lab('T', [X(.5), 1.35, .7], fx(p.T, 1) + ' ms'); G.key('F', G.dim([5.7, .3, zD], [5.7, .3, zU])); G.lab('F', [5.7, .3, (zD + zU) / 2], t ? 'TDD 為 0' : p.Fd + ' MHz'); const cw = M.clamp(p.tc / p.T, .06, 2) * 5.2, cd = t ? 1.8 : M.clamp(p.bc / p.Fd * 2.8, .06, 2.8), cx = -5.4 + cw / 2, cz = t ? 0 : zU; const bx = G.box(cx, 1, cz, cw, 2, cd, 'ref', .3); G.key('Tc', bx); G.key('Bc', bx); G.lab('Tc', [cx + cw / 2, 2, cz], fx(p.tc, 1) + ' ms'); G.lab('Bc', [-5.4, 2, cz - cd / 2], fx(p.bc, 1) + ' MHz'); G.cyl(-6, .5, 4.1, .04, .12, 1, 'ink'); const xd = -5 + p.d / 30 * 9; G.box(xd, .22, 4.1, .2, .42, .1, 'out'); G.key('d', G.arrow([-5.9, .3, 4.1], [xd - .15, .3, 4.1], 'ink', .02)); G.lab('d', [(xd - 6) / 2, .3, 4.1], fx(p.d, 1) + ' km');
  const rec = t ? p.T <= p.tc / 10 : p.Fd <= p.bc / 10; return {read: [['換向空檔', t ? fx(dead * 1000, 1) + ' µs' : '沒有'], ['空檔占一個週期', t ? pc(Math.min(1, dead / p.T)) : '0%', t && sh > .1 ? 'bad' : 'ok'], ['上下行通道可互相代用', rec ? '可以' : '不行，需要回授', rec ? 'ok' : 'bad']]}; }}
]});
