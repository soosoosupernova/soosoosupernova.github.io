/* 수수수 웹툴 공통 방문 통계 (Google Analytics 4)
   GA_ID에 측정 ID(G-로 시작)를 넣으면 켜진다. 비어 있거나 실제 주소가 아니면 아무것도 불러오지 않는다.
   보내는 것: 페이지 조회, 결과 화면 도달, 카드 저장, 공유, 공유 링크로 들어온 방문, 다른 도구로 이동.
   보내지 않는 것: 입력한 이름, 생년월일, 고른 칸 같은 입력값. */
(function () {
  'use strict';

  var GA_ID = 'G-CY947N5JD5'; // 수수수 웹툴 GA4 측정 ID
  var HOST = 'soosoosupernova.github.io';

  window.sstrack = function () {};
  if (!/^G-[A-Z0-9]+$/.test(GA_ID) || location.hostname !== HOST) { return; }

  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(tag);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_ID);

  var tool = location.pathname.split('/').filter(Boolean)[0] || 'home';
  if (/\.html$/.test(tool)) { tool = 'home'; }

  function track(name, params) {
    var p = params || {};
    p.tool = tool;
    gtag('event', name, p);
  }
  window.sstrack = track;

  /* 공유 링크로 들어온 방문: 도구마다 공유 주소에 붙는 값이 다르다 */
  var SHARED = {
    'winter-bingo': /[?&]s=/,
    'taste-bingo': /[?&]b=/,
    '2027-talisman': /[?&]type=/
  };
  var q = location.search || '';
  if (tool === 'taste-bingo' && /[?&]r=/.test(q)) {
    track('reply_link_visit');
  } else if (SHARED[tool] && SHARED[tool].test(q)) {
    track('shared_link_visit');
  }

  /* 결과 화면 도달: 한 번만 기록 */
  var RESULT = {
    '2027-talisman': '#result.on',
    '2027-keyring': '#s-result.is-on',
    'destiny-number': '#screen-out.is-on',
    'taste-bingo': '#s-board:not([hidden])'
  };
  if (RESULT[tool] && window.MutationObserver) {
    var seen = false;
    var check = function () {
      if (seen || !document.querySelector(RESULT[tool])) { return; }
      seen = true;
      track('result_view');
      if (obs) { obs.disconnect(); }
    };
    var obs = new MutationObserver(check);
    var start = function () {
      obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
      check();
    };
    if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }
  }

  /* 버튼 클릭: 저장, 공유, 내 것 만들기, 다른 도구로 이동 */
  var SAVE = { saveBtn: 1, cardBtn: 1, friendCard: 1, bonusSaveBtn: 1, 'btn-save': 1, profileBtn: 1 };
  var SHARE = { shareBtn: 1, copyBtn: 1, replyBtn: 1, 'btn-share': 1, 'btn-copy': 1 };
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('button, a') : null;
    if (!el) { return; }
    var id = el.id || '';
    if (SAVE[id]) { track('card_save', { button: id }); }
    else if (SHARE[id]) { track('share', { button: id }); }
    else if (id === 'mineBtn') { track('make_own_click'); }
    else if (el.getAttribute('data-next')) { track('next_tool_click', { to: el.getAttribute('data-next') }); }
  }, true);
})();
