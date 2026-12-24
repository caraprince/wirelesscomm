/* Copyright 2026 caraprince | SPDX-License-Identifier: Apache-2.0 */
// 使用統計（Google Analytics）：只在正式網址啟用，本機試看不會計入。不送出任何輸入內容。
// 欄位：stage 站名、view 站名／分頁、step 動畫第幾步、ui_lang 介面語言。名稱固定用中文，兩種語言的紀錄才會合在一起。
const Stats = (() => {
  const ID = 'G-JX5D7W3H7J', on = location.hostname === 'caraprince.github.io', seen = new Set();
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  if (on) {
    gtag('js', new Date());
    // SameSite=None：嵌在部落格的 iframe 裡才存得住訪客識別碼
    gtag('config', ID, {cookie_flags: 'SameSite=None;Secure', allow_google_signals: false, allow_ad_personalization_signals: false});
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s);
  }
  const send = (name, o = {}) => { if (on) gtag('event', name, {...o, ui_lang: LANG.now}); };
  const once = (name, o) => { const k = name + JSON.stringify(o); if (!seen.has(k)) { seen.add(k); send(name, o); } }; // 動畫會循環播放，每次開啟網頁只記一次
  const at = (s, v) => ({stage: s.name, view: `${s.name}／${v.name}`});
  return {
    view: (s, v) => send('view_stage', at(s, v)),
    formulas: s => send('anim_to_formulas', {stage: s.name}),
    step: (s, i) => once('anim_step', {stage: s.name, step: i + 1}),
    done: s => once('anim_complete', {stage: s.name}),
    answer: (s, v) => once('open_answer', at(s, v)),
    lang: () => send('change_language'),
  };
})();
