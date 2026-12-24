/* Copyright 2026 caraprince | SPDX-License-Identifier: Apache-2.0 */
// 全景：左邊發射端、中間城市（通道）、右邊接收端
const SPOT = {code: [-10, 7], mod: [-10, 4.1], pulse: [-10, 1.2], ofdm: [-10, -1.7], ma: [-10, -4.6], array: [-6.6, -7], path: [-2.2, -6.6], shadow: [2.4, -5.4], fading: [-3, -1], doppler: [.4, 4.9], delay: [3.1, -.6], div: [7.4, -7], eq: [10, -4.2], det: [10, -1], cap: [10, 2.2], chain: [10, 6.2]};
const GC = {tx: 'sig', ch: 'ref', rx: 'out', all: 'err'};
const MINI = {
  code(G, x, z) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) G.box(x - .6 + i * .4, .42, z - .4 + j * .4, .3, .3 + (i === 2 && j === 1 ? .35 : 0), .3, i === 2 && j === 1 ? 'err' : j === 0 ? 'sig' : 'soft'); },
  mod(G, x, z) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const h = .15 + ((i - 1.5) ** 2 + (j - 1.5) ** 2) * .16; G.cyl(x - .6 + i * .4, .26 + h / 2, z - .6 + j * .4, .03, .03, h, 'mute'); G.ball(x - .6 + i * .4, .3 + h, z - .6 + j * .4, .1, 'sig'); } },
  pulse(G, x, z) { [-.3, .3].forEach((o, i) => { const q = span(-2.4, 2.4, 60, t => [x + t * .36, .62 + (i ? -.0 : 0) + .85 * M.rcTime(t - (i ? .8 : -.8), .3), z + o]); G.curve(q, i ? 'out' : 'sig', .045); G.curtain(q, i ? 'out' : 'sig', .3, .28); }); },
  ofdm(G, x, z) { for (let n = 0; n < 5; n++) { const q = span(-.85, .85, 60, t => [x + t, .3 + 1 * M.sinc((t - (n - 2) * .34) / .34) ** 2, z + .6 - n * .3]); G.curve(q, 'sig', .03); G.curtain(q, 'sig', .3, .28); } },
  ma(G, x, z) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) G.bar(x - .6 + i * .4, z - .6 + j * .4, .35, .25 + ((i * 7 + j * 5) % 4) * .16, .35, UC[(i + j * 2) % 3], 1, .27); },
  array(G, x, z) { G.cyl(x, 2.1, z, .07, .2, 3.7, 'ink'); for (let i = 0; i < 4; i++) G.line([x - .2 + i * .045, .5 + i * .9, z], [x + .2 - i * .045, .9 + i * .9, z], 'mute', .02); [0, 2.1, 4.2].forEach(a => { const o = G.box(x + .3 * Math.cos(a), 3.7, z + .3 * Math.sin(a), .1, .9, .32, 'solid'); o.rotation.y = -a; }); G.ball(x, 4.1, z, .11, 'err'); },
  path(G, x, z) { for (let i = 0; i < 6; i++) G.bar(x - .8 + i * .32, z, .24, 1.5 * Math.pow(.62, i), .5, i ? 'ref' : 'sig', 1, .27); },
  shadow(G, x, z) { G.box(x - .25, 1, z - .1, .7, 1.5, .7, 'solid'); G.box(x + .5, .285, z - .1, .9, .02, .7, 'ink', .8); G.ball(x + .65, .42, z - .1, .13, 'ref'); },
  fading(G, x, z) { const q = span(-.9, .9, 90, t => [x + t, .55 + .5 * Math.abs(Math.cos(6 * t) + .5 * Math.sin(11 * t + 1)), z]); G.curve(q, 'ref', .045); G.curtain(q, 'ref', .35, .28); },
  doppler() {},
  delay(G, x, z) { [1, .7, .42, .22].forEach((h, i) => { G.cyl(x - .7 + i * .45, .27 + h * .55, z, .06, .06, h * 1.1, 'ref'); G.ball(x - .7 + i * .45, .3 + h * 1.1, z, .1, 'ref'); }); },
  div(G, x, z) { G.box(x, 1.15, z, 1, 1.7, .16, 'ink'); G.box(x, 1.15, z + .09, .86, 1.45, .02, 'out'); [-.4, 0, .4].forEach(o => { G.cyl(x + o, 2.4, z, .03, .03, .8, 'ink'); G.ball(x + o, 2.85, z, .09, 'out'); }); },
  eq(G, x, z) { G.curve(span(-.85, 0, 40, t => [x + t, .8 + .35 * Math.sin(t * 15), z]), 'err', .045); G.curve([[x, .8, z], [x + .85, .8, z]], 'out', .055); G.box(x, .8, z, .12, 1, .9, 'out', .45); },
  det(G, x, z) { G.surf(36, 36, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1; let s = 0; for (const i of [-.48, .48]) for (const j of [-.48, .48]) s += Math.exp(-((a - i) ** 2 + (b - j) ** 2) * 14); return [x + a * .85, .3 + s * .95, z + b * .85]; }, (u, v) => [[C.sig, C.ref], [C.soft, C.out]][+(u > .5)][+(v > .5)]); },
  cap(G, x, z) { [.7, .3, .95, .5].forEach((h, i) => { G.bar(x - .6 + i * .4, z, .39, h, .9, 'mute', 1, .27); if (h < .85) G.bar(x - .6 + i * .4, z, .39, .85 - h, .9, 'sig', .7, .27 + h); }); },
  chain(G, x, z) { const o = G.add(new THREE.TorusGeometry(.42, .13, 12, 30), G.mat('err'), x - .3, .85, z); o.rotation.y = .5; const p = G.add(new THREE.TorusGeometry(.42, .13, 12, 30), G.mat('solid'), x + .3, .85, z); p.rotation.set(1.3, 0, .3); }
};
function pano(G, vals) {
  G.box(-10, -.08, 1.2, 3.4, .3, 15.4, 'solid'); G.box(10, -.08, .9, 3.4, .3, 14, 'solid'); G.box(.2, -.16, -.7, 25.6, .14, 20, 'floor');
  G.box(0, -.07, 4.9, 16.4, .06, 1.7, 'road'); for (let i = 0; i < 12; i++) G.box(-7.6 + i * 1.4, -.03, 4.9, .6, .02, .07, 'solid');
  // 城市
  const r = M.rng(4), free = (x, z) => Object.values(SPOT).every(([a, b]) => Math.hypot(a - x, b - z) > 1.75) && Math.abs(z - 4.9) > 1.5; for (let x = -6.8; x <= 7.2; x += 1.55) for (let z = -9.4; z <= 8.6; z += 1.6) { const px = x + (r() - .5) * .4, pz = z + (r() - .5) * .4, k = r(); if (!free(px, pz) || k < .16) continue; if (k < .3) { G.cyl(px, .15, pz, .04, .05, .4, 'mute'); G.ball(px, .55, pz, .32, 'sig', 1); continue; } const h = .45 + r() * r() * (pz > 5 ? .7 : 2.2), w = .7 + r() * .4, d = .7 + r() * .35; G.box(px, h / 2 - .09, pz, w, h, d, 'solid'); for (let y = .28; y < h - .15; y += .3) G.box(px, y, pz, w + .015, .08, d + .015, C === PAL.dark && r() > .5 ? 'ref' : 'mute', C === PAL.dark ? .55 : .5); }
  STAGES.forEach((s, i) => { const [x, z] = SPOT[s.id]; G.st = s.id; if (s.id !== 'doppler') { G.cyl(x, .13, z, 1.2, 1.24, .22, 'solid', 1, 48); const t = G.add(new THREE.TorusGeometry(1.2, .05, 8, 60), G.mat(GC[s.g]), x, .24, z); t.rotation.x = Math.PI / 2; } MINI[s.id](G, x, z); const hit = G.add(new THREE.CylinderGeometry(1.25, 1.25, s.id === 'array' ? 4.4 : 1.9, 12), new THREE.MeshBasicMaterial({visible: false}), x, s.id === 'array' ? 2.2 : .95, z); hit.castShadow = false; const side = Math.abs(x) >= 10 ? Math.sign(x) : 0, y = side ? .3 : {array: 4.5, div: 3, shadow: 1.9, path: 1.9, doppler: .9}[s.id] || 1.7; G.labels.push({p: V(x + side * 1.45, y, z), side, st: s.id, html: `<em>${i + 1}</em><span>${s.short}</span>` + (vals && vals[s.id] ? `<i>${rich(vals[s.id])}</i>` : ''), cls: 'st ' + s.g + (vals && vals[s.id] ? ' val' : '')}); G.st = null; });
  // 車
  G.st = 'doppler'; const car = [G.box(0, .24, 5.2, 1.2, .3, .6, 'ref'), G.box(-.08, .5, 5.2, .65, .26, .52, 'ink')]; [-.38, .38].forEach(a => [-.3, .3].forEach(b => { const o = G.cyl(a, .09, 5.2 + b, .13, .13, .08, 'ink'); o.rotation.x = Math.PI / 2; car.push(o); })); G.st = null; const cx = car.map(o => o.position.x);
  // 訊號流
  const ids = STAGES.map(s => s.id).filter(i => i !== 'chain'), at = (i, y = .32) => V(SPOT[i][0], y, SPOT[i][1]); const tube = (l, c, y) => { const cv = new THREE.CatmullRomCurve3(l.map(i => at(i, y)), false, 'catmullrom', .3); return G.add(new THREE.TubeGeometry(cv, 80, .045, 7), G.mat(c)); }; tube(ids.slice(0, 6), 'sig', .1); tube(['div', 'eq', 'det', 'cap'], 'out', .1);
  const top = V(-6.6, 3.8, -7), rx = V(7.4, 2.8, -7), hits = [[V(-2.2, 1.9, -6.6)], [V(3.1, 1.4, -.6)], [V(-3, 1.1, -1)], [V(.4, .7, 5.2)]], rays = [[top, rx], ...hits.map(h => [top, ...h, rx])]; rays.forEach((q, i) => { for (let k = 1; k < q.length; k++) G.dash(q[k - 1].toArray(), q[k].toArray(), 'ref', i ? .018 : .035); });
  const rings = range(4, () => { const o = G.add(new THREE.TorusGeometry(1, .02, 6, 60), new THREE.MeshBasicMaterial({color: C.ref, transparent: true, opacity: .5}), top.x, top.y, top.z); o.rotation.x = Math.PI / 2; o.castShadow = false; return o; });
  const full = new THREE.CatmullRomCurve3([...ids.slice(0, 5).map(i => at(i, .3)), V(-6.9, .4, -6.7), top, rx, V(8.6, .4, -6.4), ...ids.slice(-3).map(i => at(i, .3))], false, 'catmullrom', .2), bits = range(9, i => G.ball(0, 0, 0, .13, i % 3 ? 'sig' : 'err')), move = t => { bits.forEach((b, i) => { const u = (t * .045 + i / 9) % 1; b.position.copy(full.getPoint(u)); }); rings.forEach((o, i) => { const u = (t * .28 + i / 4) % 1; o.scale.setScalar(.3 + u * 7); o.material.opacity = .55 * (1 - u); }); const x = ((t * 1.1 + 8) % 15) - 7.5; car.forEach((o, i) => o.position.x = cx[i] + x); }; move(0); G.root.children.filter(o => o.isMesh && bits.includes(o)).forEach(o => o.castShadow = false);
  return move;
}
STAGES.push({id: 'chain', g: 'all', name: '整條鏈串題', short: '整鏈串題', views: [
{id: 'calc', name: '從發射功率到錯誤率', cam: [0, 19, 21], tgt: [0, 0, -.6], pano: true,
 lead: '把整條鏈一次算完：從發射功率、路徑損耗、雜訊，一路算到錯誤率和中斷機率。調整任一參數，看各站的數值怎麼連動。',
 ctl: [sl('pt', '$P_{TX}$', 0, 46, 1, 30, 'dBm'), sl('gt', '$G_{TX}$', 0, 20, 1, 10, 'dBi'), sl('fc', '$f_c$', .4, 6, .1, 2, 'GHz'), sl('d', '距離 $d$', 1.5, 4, .02, 3, 'm', v => Math.round(10 ** v)), sl('n', '路徑損耗指數 $n$', 2, 5, .1, 3.5), sl('b', '頻寬 $B$', 5, 8, .1, 6, 'MHz', v => (10 ** (v - 6)).toFixed(1)), sl('nf', '雜訊指數 $F$', 0, 12, 1, 7, 'dB'), pick('m', '調變', [[1, 'BPSK'], [2, 'QPSK']], 2), sl('N', '接收天線 $N_r$', 1, 6, 1, 1), sl('br', '要求 $BER_{req}$', -6, -1, .25, -3, '', v => sci(10 ** v))],
 sym: {}, see: '各站標籤上的數值會跟著參數改變。右側公式照計算順序排列，點每一步的站名可以跳到該站複習原理。這裡固定 $d_{break}=10$ m、$G_{RX}=0$ dBi，並假設符號率等於頻寬。',
 q: ['只加一根獨立衰落的接收天線，什麼變化最大？', '平均 SNR 只多 3 dB，但錯誤率曲線的斜率加倍。高 SNR 時，Rayleigh 的錯誤率會從 $1/(4\\bar\\gamma_B)$ 變成大約 $3/(4\\bar\\gamma_B)^2$。'],
 ref: 'M Ch.3（95–103）、§5.4（133 起）、§12.1–12.2（279–297）、§13.5.1（326–328）', f: [],
 calc(p) { const d = 10 ** p.d, B = 10 ** p.b, PL = M.pathLoss(p.fc, d, p.n, 10), PR = p.pt + p.gt - PL, PN = M.noise(B, p.nf), snr = PR - PN, gb = snr - M.dB(p.m), g = M.un(gb), aw = M.ber.bpsk.aw(g * p.N), ray = M.berMRC(g, p.N), req = 10 ** p.br, gr = M.solveDec(M.ber.bpsk.aw, req, 0, 60), po = M.outMRC(gr / g, p.N); return {d, B, PL, PR, PN, snr, gb, aw, ray, req, gr, po}; },
 build(G, p) { const v = this.calc(p), t = pano(G, {code: '', mod: p.m === 2 ? 'QPSK' : 'BPSK', array: `$P_{TX}$ ${p.pt} dBm`, path: `$PL$ ${fx(v.PL, 1)} dB`, fading: `$P_{out}$ ${pc(v.po)}`, div: `$P_{RX}$ ${fx(v.PR, 1)} dBm`, eq: `$P_N$ ${fx(v.PN, 1)} dBm`, det: `$\\overline{BER}$ ${sci(v.ray)}`}); return {anim: t, read: [['平均 $\\gamma_B$（每支）', fx(v.gb, 1) + ' dB'], ['平均錯誤率', sci(v.ray), v.ray <= v.req ? 'ok' : 'bad'], ['中斷機率', pc(v.po)]]}; },
 steps(p) { const v = this.calc(p); return [
  ['path', '路徑損耗', R`PL=32+20\log_{10}f_c+20\log_{10}d_{break}+10n\log_{10}\frac{d}{d_{break}}`, `32 + ${fx(20 * Math.log10(p.fc), 1)} + 20 + ${fx(10 * p.n * Math.log10(v.d / 10), 1)} = ${fx(v.PL, 1)} dB`],
  ['path', '平均接收功率', R`P_{RX}=P_{TX}+G_{TX}+G_{RX}-PL`, `${p.pt} + ${p.gt} + 0 − ${fx(v.PL, 1)} = ${fx(v.PR, 1)} dBm`],
  ['path', '雜訊功率', R`P_N=-174+10\log_{10}B+F`, `−174 + ${fx(10 * Math.log10(v.B), 1)} + ${p.nf} = ${fx(v.PN, 1)} dBm`],
  ['mod', '每位元 SNR', R`\bar\gamma_B=\frac{\bar\gamma}{\log_2M},\quad \bar\gamma=P_{RX}-P_N`, `${fx(v.snr, 1)} − ${fx(M.dB(p.m), 1)} = ${fx(v.gb, 1)} dB`],
  ['det', '沒有衰落時的錯誤率', R`BER=Q\!\left(\sqrt{2N_r\gamma_B}\right)`, v.aw < 1e-30 ? '小於 10⁻³⁰' : sci(v.aw)],
  ['div', 'Rayleigh＋MRC 的平均錯誤率', p.N === 1 ? R`\overline{BER}=\tfrac12\Big[1-\sqrt{\tfrac{\bar\gamma_B}{1+\bar\gamma_B}}\Big]` : R`\overline{BER}=\left(\tfrac{1-b}{2}\right)^{N_r}\sum_{n=0}^{N_r-1}\tbinom{N_r-1+n}{n}\left(\tfrac{1+b}{2}\right)^n`, `${sci(v.ray)}，${v.ray <= v.req ? '達到要求' : '未達要求'}`],
  ['fading', '中斷機率', p.N === 1 ? R`P_{out}=1-e^{-\gamma_{req}/\bar\gamma_B}` : R`P_{out}=1-e^{-x}\sum_{k=0}^{N_r-1}\frac{x^k}{k!},\quad x=\frac{\gamma_{req}}{\bar\gamma_B}`, `γ_req = ${fx(M.dB(v.gr), 1)} dB，P_out = ${pc(v.po)}`]]; }}
]});
