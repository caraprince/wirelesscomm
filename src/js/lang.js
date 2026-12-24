/* Copyright 2026 caraprince | SPDX-License-Identifier: Apache-2.0 */
// 中英文切換：程式裡的文字一律寫中文，顯示前經過 T()；英文對照放在 lang-en.js 和 anim.js
const EN = {}, LANG = {now: 'zh', miss: new Set()};
const HAN = /[\u3400-\u9fff]/, NUM = /[−-]?\d+(?:[.,]\d+)*(?:×10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?%?/g;
// 找不到整句時，把數字換成 # 再找一次，例如「3 條」對應「# 條」
const T = s => {
  if (LANG.now === 'zh' || typeof s !== 'string') return s;
  if (!HAN.test(s)) return s.replace(/／/g, ' / ').replace(/、|，/g, ', ').replace(/　/g, ' ');
  if (s in EN) return EN[s];
  const n = s.match(NUM) || [], k = s.replace(NUM, '#'); let i = 0;
  if (k in EN) return EN[k].replace(/#/g, () => n[i++]);
  LANG.miss.add(s); return s;
};
// 同時寫下中文和英文，回傳中文當作索引
const both = (zh, en) => { EN[zh] = en; return zh; };
