/*!
 * app.js — 생년월일 수비학 + 타로 뽑기 (픽셀 도트 개편, 2026-11-18)
 * 계산: 운명 수(마스터 11·22·33 보존), 2027 개인년수, 탄생 카드
 * 뽑기: 뒤집힌 6장 중 3장을 골라 오늘 · 2027 · 조언으로 읽기
 * 저장: 의존성 없는 canvas PNG 생성 → 다운로드/공유
 */
(function (w, d) {
  'use strict';
  var N = w.NUM;
  var POS = ['오늘', '2027', '조언'];
  var MAX_PICK = 3;
  var ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
    'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

  /* ---------------- 계산 ---------------- */
  function dsum(n) { return String(n).split('').reduce(function (a, c) { return a + (+c); }, 0); }
  function isMaster(n) { return n === 11 || n === 22 || n === 33; }
  function reduceMaster(n) {
    var steps = [];
    while (n > 9 && !isMaster(n)) { n = dsum(n); steps.push(n); }
    return { value: n, steps: steps, master: isMaster(n) };
  }
  function reduce9(n) { while (n > 9) { n = dsum(n); } return n; }

  function calc(y, m, day) {
    var ry = reduceMaster(y), rm = reduceMaster(m), rd = reduceMaster(day);
    var sum = ry.value + rm.value + rd.value;
    var lp = reduceMaster(sum);
    var pyRaw = dsum(2027) + dsum(m) + dsum(day);
    var py = reduce9(pyRaw);

    var cardSum = m + day + y;
    while (cardSum > 22) { cardSum = dsum(cardSum); }
    var cardN = cardSum === 22 ? 0 : cardSum;

    var hidden = [];
    if (!lp.master) {
      [['해', ry], ['달', rm], ['일', rd]].forEach(function (p) {
        if (p[1].master) { hidden.push(p[1].value); }
      });
    }
    return {
      y: y, m: m, d: day, ry: ry, rm: rm, rd: rd,
      sum: sum, lp: lp.value, master: lp.master,
      py: py, pyRaw: pyRaw, card: cardN, hiddenMasters: hidden
    };
  }

  /* ---------------- 픽셀 글리프 ---------------- */
  function glyph(name, size, color, cls) {
    var g = N.GLYPH[name];
    if (!g) { return ''; }
    var rects = '', r, c;
    for (r = 0; r < g.length; r++) {
      for (c = 0; c < g[r].length; c++) {
        if (g[r].charAt(c) === '#') {
          rects += '<rect x="' + c + '" y="' + r + '" width="1" height="1"/>';
        }
      }
    }
    return '<svg class="' + (cls || '') + '" viewBox="0 0 12 12" width="' + size + '" height="' + size +
      '" fill="' + color + '" shape-rendering="crispEdges" aria-hidden="true">' + rects + '</svg>';
  }

  /* ---------------- 화면 도구 ---------------- */
  var $ = function (id) { return d.getElementById(id); };
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function buildSelects() {
    var by = $('by'), bm = $('bm'), bd = $('bd');
    var i, y = new Date().getFullYear();
    by.innerHTML = '<option value="" selected disabled>----</option>';
    for (i = y; i >= 1930; i--) { by.insertAdjacentHTML('beforeend', '<option value="' + i + '">' + i + '년</option>'); }
    bm.innerHTML = '<option value="" selected disabled>--</option>';
    for (i = 1; i <= 12; i++) { bm.insertAdjacentHTML('beforeend', '<option value="' + i + '">' + i + '월</option>'); }
    fillDays();
    by.addEventListener('change', function () { fillDays(); sync(); });
    bm.addEventListener('change', function () { fillDays(); sync(); });
    bd.addEventListener('change', sync);
  }

  function daysIn(y, m) { return new Date(y || 2000, m, 0).getDate(); }

  function fillDays() {
    var bd = $('bd'), y = +$('by').value || 2000, m = +$('bm').value || 1;
    var keep = bd.value, n = daysIn(y, m), i;
    bd.innerHTML = '<option value="" selected disabled>--</option>';
    for (i = 1; i <= n; i++) { bd.insertAdjacentHTML('beforeend', '<option value="' + i + '">' + i + '일</option>'); }
    if (keep && +keep <= n) { bd.value = keep; }
  }

  function sync() {
    var ok = $('by').value && $('bm').value && $('bd').value;
    $('btn-go').classList.toggle('is-ready', !!ok);
  }

  /* ---------------- 결과 렌더 ---------------- */
  var current = null;

  function render(r) {
    var L = N.LIFE[r.lp], PY = N.PY[r.py];
    var tarot = N.TAROT[r.card];
    var cat = N.CAT[r.lp] || { name: '고양이', line: '' };

    $('num-big').innerHTML = r.lp + '<small>번</small>';
    $('out-date').textContent = r.y + '.' + pad(r.m) + '.' + pad(r.d) + ' 양력';
    $('num-nick').textContent = L.nick;
    $('num-tag').textContent = L.tag;

    var catEl = $('num-cat');
    catEl.src = 'assets/cats/cat-' + r.lp + '.png?v=6';
    catEl.alt = cat.name + ' 도트 고양이';
    $('cat-name').textContent = cat.name;
    $('cat-line').textContent = cat.line;
    $('draw-hint').innerHTML = '내 <b>' + r.lp + '의 ' + N.AURA[r.lp] +
      ' 기운</b>으로 오늘 · 2027 · 조언 카드 <b>3장</b>을 골라보세요.';

    var stamp = $('stamp');
    if (r.master) {
      stamp.hidden = false;
      stamp.innerHTML = 'MASTER<span>' + r.lp + '</span>';
    } else { stamp.hidden = true; }

    var chips = ['<span class="chip on">2027년 · ' + r.py + '의 해</span>',
      '<span class="chip">태어난 날 카드 · ' + tarot.name + '</span>'];
    r.hiddenMasters.forEach(function (v) {
      chips.push('<span class="chip">숨은 ' + v + ' 기운</span>');
    });
    $('num-chips').innerHTML = chips.join('');

    // 스탯
    var names = [['intuition', '직관력'], ['drive', '행동력'], ['love', '애정운'], ['money', '재물감각']];
    $('stat-rows').innerHTML = names.map(function (n) {
      var v = L.stats[n[0]], hearts = '';
      for (var k = 0; k < 5; k++) {
        hearts += glyph('heart', 13, k < v ? '#D96E97' : '#C6D5A4', 'heart');
      }
      return '<div class="stat-row"><span class="stat-name">' + n[1] + '</span>' +
        '<span class="hearts" aria-hidden="true">' + hearts + '</span>' +
        '<span class="stat-val2">' + v + '/5</span></div>';
    }).join('');

    // 기질
    $('traits').innerHTML = L.traits.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    $('shadow').innerHTML = L.shadow.map(function (t) { return '<li>' + t + '</li>'; }).join('');

    // 2027
    $('py-num').textContent = r.py;
    $('py-title').textContent = PY.title;
    $('py-theme').textContent = PY.theme;
    $('py-kw1').textContent = PY.kw1;
    $('py-h1').textContent = PY.h1;
    $('py-kw2').textContent = PY.kw2;
    $('py-h2').textContent = PY.h2;
    $('py-tip').textContent = PY.tip;

    // 일·돈·관계
    $('ic-work').innerHTML = glyph('brief', 18, '#4B3A52');
    $('ic-money').innerHTML = glyph('coin', 18, '#4B3A52');
    $('ic-love').innerHTML = glyph('heart', 18, '#D96E97');
    $('tr-work').textContent = L.work;
    $('tr-money').textContent = L.money;
    $('tr-love').textContent = L.love;
    $('match-row').innerHTML = L.match.map(function (n) {
      return '<span class="numdot">' + n + '</span>';
    }).join('') + '<span class="fine">이 숫자들과 특히 잘 통해요</span>';
    $('avoid').textContent = L.avoid;

    // 태어난 날 카드
    $('birth-card').innerHTML =
      '<span class="tc-num">' + ROMAN[tarot.n] + '</span>' +
      '<span class="tc-art">' + glyph(N.ART[r.card], 40, '#4B3A52') + '</span>' +
      '<span class="tc-name">' + tarot.name + '</span>';
    $('birth-card').style.background = N.TINT[r.card % N.TINT.length];
    $('tarot-rn').textContent = ROMAN[tarot.n];
    $('tarot-name').textContent = tarot.name;
    $('tarot-en').textContent = tarot.en;
    $('tarot-line').textContent = tarot.line;

    // 계산 과정
    var lines = [];
    function step(label, num, red) {
      if (isMaster(num)) {
        return '<div class="calc-line"><span class="calc-k">' + label + '</span><span>' + num +
          ' → 마스터 수라 줄이지 않아요 → <b>' + red.value + '</b></span></div>';
      }
      var segs = [String(num)], cur = num;
      while (cur > 9 && !isMaster(cur)) {
        var nx = dsum(cur);
        segs.push(String(cur).split('').join(' + ') + ' = ' + nx);
        cur = nx;
      }
      var html = segs.map(function (s, i) {
        return i === segs.length - 1 ? '<b>' + s + '</b>' : s;
      }).join(' → ');
      return '<div class="calc-line"><span class="calc-k">' + label + '</span><span>' + html + '</span></div>';
    }
    lines.push(step('해', r.y, r.ry));
    lines.push(step('달', r.m, r.rm));
    lines.push(step('일', r.d, r.rd));
    lines.push((function () {
      var segs = [r.ry.value + ' + ' + r.rm.value + ' + ' + r.rd.value + ' = ' + r.sum], cur2 = r.sum;
      while (cur2 > 9 && !isMaster(cur2)) {
        var nx2 = dsum(cur2);
        segs.push(String(cur2).split('').join(' + ') + ' = ' + nx2 + (isMaster(nx2) ? ' (마스터 수)' : ''));
        cur2 = nx2;
      }
      var html2 = segs.map(function (s, i) { return i === segs.length - 1 ? '<b>' + s + '</b>' : s; }).join(' → ');
      return '<div class="calc-line"><span class="calc-k">합</span><span>' + html2 + '</span></div>';
    })());
    lines.push('<div class="calc-line"><span class="calc-k">2027</span><span>2+0+2+7 = 11, 여기에 ' + r.m + '월(' +
      dsum(r.m) + ') + ' + r.d + '일(' + dsum(r.d) + ') = ' + r.pyRaw + ' → <b>' + r.py + '</b></span></div>');
    lines.push('<div class="calc-line"><span class="calc-k">카드</span><span>' + r.m + ' + ' + r.d + ' + ' + r.y +
      ' = ' + (r.m + r.d + r.y) + ' → 22 이하로 줄이면 <b>' + r.card + '번</b> (' + tarot.name + ')</span></div>');

    var notes = ['11·22·33이 나오면 더 줄이지 않고 그대로 둬요. 이걸 마스터 수라고 해요.',
      '2027년 개인년수는 1~9로만 봐요. 2027은 2+0+2+7 = 11이라 기준값이 2예요.'];
    r.hiddenMasters.forEach(function (v) {
      notes.push('태어난 ' + (v === r.ry.value ? '해' : v === r.rm.value ? '달' : '날') + '에 ' + v +
        '가 있어서 ' + r.lp + '의 기질 위에 ' + v + '의 기운이 살짝 얹혀 있어요.');
    });
    notes.push('태어난 날 카드는 0~21번 메이저 아르카나로 맞춰요. 22가 나오면 0번(바보)이 돼요.');
    $('calc-body').innerHTML = lines.join('') + '<p class="calc-note">' + notes.join(' ') + '</p>';
  }

  /* ---------------- 타로 뽑기 ---------------- */
  var deck = [];       // spread에 깔린 6장의 타로 번호
  var picks = [];      // [{slot:0..2, card:n}]

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function dealDeck() {
    var all = [], i;
    for (i = 0; i < N.TAROT.length; i++) { all.push(i); }
    shuffle(all);
    return all.slice(0, 6);
  }

  function cardFaceHTML(card) {
    var t = N.TAROT[card];
    return '<span class="tc-num">' + ROMAN[t.n] + '</span>' +
      '<span class="tc-art">' + glyph(N.ART[card], 46, '#4B3A52') + '</span>' +
      '<span class="tc-name">' + t.name + '</span>';
  }

  function buildSpread() {
    var box = $('spread'), html = '', i;
    for (i = 0; i < deck.length; i++) {
      html += '<button type="button" class="tcard" data-i="' + i + '" aria-label="' + (i + 1) + '번째 카드 뽑기">' +
        '<span class="tc-inner">' +
        '<span class="tc-face tc-back"><img src="assets/pixel-card-back.webp" width="176" height="292" alt=""></span>' +
        '<span class="tc-face tc-front" style="background:' + N.TINT[deck[i] % N.TINT.length] + '">' +
        cardFaceHTML(deck[i]) + '</span>' +
        '</span></button>';
    }
    box.innerHTML = html;
  }

  function resetSlots() {
    for (var p = 0; p < MAX_PICK; p++) {
      var li = $('slots').children[p];
      li.classList.remove('done');
      $('slot-' + p).textContent = '—';
    }
  }

  function renderReadings() {
    var html = '';
    picks.forEach(function (pick) {
      var t = N.TAROT[pick.card];
      var text = pick.slot === 2 ? N.ADV[pick.card] : t.line;
      html += '<div class="reading">' +
        '<div class="r-head"><span class="r-pos">' + POS[pick.slot] + '</span>' +
        '<span class="r-name">' + t.name + '</span>' +
        '<span class="r-kw">' + t.kw + '</span></div>' +
        '<p class="r-text">' + text + '</p></div>';
    });
    if (!html) {
      html = '<p class="r-empty">카드를 고르면 순서대로 해석이 나와요.</p>';
    }
    $('readings').innerHTML = html;
    renderCombo();
  }

  /* ---------------- 수비학 × 타로 조합 ---------------- */
  function comboParts(r) {
    if (!r || picks.length < MAX_PICK) { return null; }
    var lp = r.lp, py = r.py;
    var c = picks.map(function (p) { return p.card; });
    var myFam = N.LFAM[lp];
    var pair = N.PAIR[myFam][N.CFAM[c[0]]];
    var punch = N.CACT[c[0]].t + ' ' + N.CACT[c[1]].y + ' ' + N.ADV[c[2]];
    return {
      punch: punch,
      syn: N.SIG[lp] + ' ' + pair.syn,
      year: N.PYPAIR[py][N.CFAM[c[1]]],
      act: N.FRAME[lp],
      watch: pair.watch,
      cards: c,
      color: N.PYCOLOR[py],
      luck: N.LUCKACT[lp]
    };
  }

  function renderCombo() {
    var box = $('combo-body');
    if (!box || !current) { return; }
    var r = current;
    var cb = comboParts(r);
    if (!cb) {
      box.innerHTML = '<p class="combo-empty">카드 3장을 다 고르면 <b>' + r.lp + '의 ' + N.AURA[r.lp] +
        ' 기운</b>과 뽑은 카드가 만났을 때의 해석이 여기에 나와요.</p>';
      return;
    }
    var t = function (i) { return N.TAROT[i]; };
    var rows = [
      ['내 숫자 × 오늘 카드', t(cb.cards[0]).name + ' · ' + t(cb.cards[0]).kw, cb.syn],
      ['2027 개인년수 × 2027 카드', t(cb.cards[1]).name + ' · ' + t(cb.cards[1]).kw, cb.year],
      ['조언 카드를 내 숫자에 쓰면', t(cb.cards[2]).name + ' · ' + t(cb.cards[2]).kw, cb.act]
    ];
    box.innerHTML =
      '<div class="combo-punch"><span class="cp-k">한 줄 요약</span><p>' + cb.punch + '</p></div>' +
      rows.map(function (row) {
        return '<div class="combo-item"><span class="ci-k">' + row[0] + '</span>' +
          '<span class="ci-t">' + row[1] + '</span><p>' + row[2] + '</p></div>';
      }).join('') +
      '<div class="combo-watch"><span class="cw-k">주의할 점</span><p>' + cb.watch + '</p></div>' +
      '<div class="combo-luck"><span class="cl-sw" style="background:' + cb.color.hex + '"></span>' +
      '<div><span class="cl-k">2027 행운 컬러 · ' + cb.color.name + '</span>' +
      '<p>' + cb.luck + '</p></div></div>';
  }

  function pickCard(i, btn) {
    if (picks.length >= MAX_PICK || !btn) { return; }
    if (btn.classList.contains('picked') || btn.classList.contains('spent')) { return; }
    var slot = picks.length;
    picks.push({ slot: slot, card: deck[i] });
    btn.classList.add('picked');
    btn.setAttribute('aria-pressed', 'true');
    btn.disabled = true;
    var slotLi = $('slots').children[slot];
    slotLi.classList.add('done');
    $('slot-' + slot).textContent = N.TAROT[deck[i]].name;
    renderReadings();
    if (picks.length === MAX_PICK) {
      Array.prototype.forEach.call($('spread').children, function (el) {
        if (!el.classList.contains('picked')) { el.classList.add('spent'); }
        el.disabled = true;
      });
    }
  }

  function newDraw(preset) {
    deck = dealDeck();
    picks = [];
    buildSpread();
    resetSlots();
    renderReadings();
    if (preset) {
      preset.forEach(function (card, k) {
        if (k < MAX_PICK && deck.indexOf(card) > -1) {
          pickCard(deck.indexOf(card), $('spread').children[deck.indexOf(card)]);
        }
      });
    }
  }

  /* ---------------- 화면 전환 ---------------- */
  function show(r) {
    current = r;
    render(r);
    newDraw();
    $('screen-in').classList.remove('is-on');
    $('screen-out').classList.add('is-on');
    d.body.classList.add('is-result');
    w.scrollTo(0, 0);
    watchBar();
  }

  function back() {
    $('screen-out').classList.remove('is-on');
    $('screen-in').classList.add('is-on');
    d.body.classList.remove('is-result');
    w.scrollTo(0, 0);
  }

  /* ---------------- PNG 카드 ---------------- */
  var F_BODY = '"Pretendard Variable", Pretendard, -apple-system, sans-serif';
  var F_PX = '"Galmuri11", monospace';
  var INK = '#4B3A52', INK2 = '#63516B', MUTE = '#8E7C93', PAPER = '#FFFDF6',
    CREAM = '#FFF7E7', LINE = '#E3D3BA', LCD = '#E9F2D4', PINK = '#D96E97', SKY = '#4E93B4';

  function rect(ctx, x, y, ww, hh, color) { ctx.fillStyle = color; ctx.fillRect(x, y, ww, hh); }

  function pxFrame(ctx, x, y, ww, hh, bg, border) {
    rect(ctx, x + 10, y + 10, ww, hh, 'rgba(75,58,82,.13)');
    rect(ctx, x, y, ww, hh, bg);
    ctx.strokeStyle = border; ctx.lineWidth = 6;
    ctx.strokeRect(x + 3, y + 3, ww - 6, hh - 6);
  }

  function wrapText(ctx, text, maxW, maxLines) {
    var out = [], line = '', i;
    for (i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '\n') { out.push(line); line = ''; continue; }
      if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
      else { line += ch; }
    }
    if (line) { out.push(line); }
    if (maxLines && out.length > maxLines) {
      out = out.slice(0, maxLines);
      out[maxLines - 1] = out[maxLines - 1].replace(/.$/, '…');
    }
    return out;
  }

  function drawGlyphCanvas(ctx, name, x, y, size, color) {
    var g = N.GLYPH[name];
    if (!g) { return; }
    var cell = size / 12;
    ctx.fillStyle = color;
    for (var r = 0; r < g.length; r++) {
      for (var c = 0; c < g[r].length; c++) {
        if (g[r].charAt(c) === '#') { ctx.fillRect(x + c * cell, y + r * cell, cell, cell); }
      }
    }
  }

  var catImg = null;
  var catCache = {};
  function loadCat(n) {
    var key = 'c' + n;
    if (!catCache[key]) {
      var im = new Image();
      im.src = 'assets/cats/cat-' + n + '.png?v=6';
      catCache[key] = im;
    }
    var img = catCache[key];
    if (img.complete && img.naturalWidth) { return Promise.resolve(img); }
    return new Promise(function (res) {
      img.onload = function () { res(img); };
      img.onerror = function () { res(null); };
    });
  }

  function pxLabel(ctx, txt, x, y, color, size) {
    ctx.fillStyle = color; ctx.font = (size || 18) + 'px ' + F_PX;
    ctx.textAlign = 'left';
    ctx.fillText(txt, x, y);
  }

  function pill(ctx, txt, x, y, bg, fg, border) {
    ctx.font = '24px ' + F_PX;
    var w = ctx.measureText(txt).width + 36;
    rect(ctx, x, y, w, 46, bg);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, 43); }
    ctx.fillStyle = fg; ctx.textAlign = 'left';
    ctx.fillText(txt, x + 18, y + 32);
    return w;
  }

  function rule(ctx, x, y, w) {
    ctx.strokeStyle = LINE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }

  function makeCard() {
    var r = current, L = N.LIFE[r.lp], PY = N.PY[r.py], tarot = N.TAROT[r.card];
    var cat = N.CAT[r.lp] || { name: '고양이', line: '' };
    var cb = comboParts(r);
    var W = 1080, HMAX = 3600;
    var cv = d.createElement('canvas');
    cv.width = W; cv.height = HMAX;
    var ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // 배경 + 모눈
    rect(ctx, 0, 0, W, HMAX, '#FFF9EC');
    ctx.fillStyle = 'rgba(126,158,116,.13)';
    for (var gx = 0; gx < W; gx += 36) { ctx.fillRect(gx, 0, 1, HMAX); }
    for (var gy = 0; gy < HMAX; gy += 36) { ctx.fillRect(0, gy, W, 1); }

    var M = 36, PW = W - M * 2, PX = M + 48, CW = W - PX * 2;

    rect(ctx, M, M, PW, HMAX - M * 2, PAPER);

    // 창 제목바
    rect(ctx, M + 3, M + 3, PW - 6, 48, '#F8AFC8');
    rect(ctx, M + 3, M + 47, PW - 6, 4, INK);
    pxLabel(ctx, 'MY_NUMBER.EXE', M + 26, M + 32, INK);
    ['#F8DE9A', '#CFE79A', '#FFFDF6'].forEach(function (cc, i) {
      var cx = M + PW - 40 - i * 30;
      ctx.beginPath(); ctx.arc(cx, M + 27, 9, 0, Math.PI * 2);
      ctx.fillStyle = cc; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
    });

    var y = M + 51 + 46;

    // 머리
    pxLabel(ctx, '수수수 웹툴', PX, y + 26, INK, 30);
    ctx.fillStyle = MUTE; ctx.font = '16px ' + F_PX; ctx.textAlign = 'right';
    ctx.fillText('MY LITTLE DESTINY', PX + CW, y + 22);
    ctx.textAlign = 'left';
    rule(ctx, PX, y + 44, CW);
    y += 76;

    /* ---------- 운명 수 + 고양이 ---------- */
    var heroTop = y;
    ctx.fillStyle = PINK; ctx.font = '170px ' + F_PX;
    ctx.fillText(String(r.lp), PX, heroTop + 148);
    var numW = ctx.measureText(String(r.lp)).width;
    ctx.fillStyle = INK2; ctx.font = '32px ' + F_PX;
    ctx.fillText('번', PX + numW + 16, heroTop + 138);
    pxLabel(ctx, '운명 수', PX + numW + 18, heroTop + 172, MUTE, 16);

    if (r.master) {
      var sx = PX + numW + 100, sy = heroTop + 26;
      ctx.strokeStyle = PINK; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.strokeRect(sx, sy, 132, 84);
      ctx.setLineDash([]);
      pxLabel(ctx, 'MASTER', sx + 18, sy + 32, PINK, 16);
      ctx.fillStyle = PINK; ctx.font = '36px ' + F_PX;
      ctx.fillText(String(r.lp), sx + 18, sy + 72);
    }

    if (catImg) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(catImg, PX + CW - 192, heroTop - 2, 192, 192);
    }

    y = heroTop + 232;
    ctx.fillStyle = INK; ctx.font = '46px ' + F_PX;
    ctx.fillText(L.nick, PX, y);
    y += 34;

    ctx.font = '28px ' + F_BODY; ctx.fillStyle = INK2;
    var tagLines = wrapText(ctx, L.tag, CW - 10, 2);
    for (var i = 0; i < tagLines.length; i++) { ctx.fillText(tagLines[i], PX, y + i * 42); }
    y += tagLines.length * 42 + 16;

    // 고양이 이름 + 한 줄
    pxLabel(ctx, cat.name, PX, y + 22, N.THEME[r.lp].accent, 23);
    y += 30;
    ctx.font = '23px ' + F_BODY; ctx.fillStyle = MUTE;
    var catLines = wrapText(ctx, cat.line, CW, 2);
    for (var j = 0; j < catLines.length; j++) { ctx.fillText(catLines[j], PX, y + 24 + j * 34); }
    y += 24 + catLines.length * 34 + 18;

    // 생일 칩
    ctx.font = '26px ' + F_PX;
    var chipTxt = r.y + '.' + pad(r.m) + '.' + pad(r.d) + '  양력';
    var chipW = ctx.measureText(chipTxt).width + 40;
    rect(ctx, PX, y, chipW, 50, CREAM);
    ctx.strokeStyle = LINE; ctx.lineWidth = 4; ctx.strokeRect(PX + 2, y + 2, chipW - 4, 46);
    ctx.fillStyle = INK2; ctx.fillText(chipTxt, PX + 20, y + 34);
    y += 50 + 30;

    /* ---------- 성향 요약 ---------- */
    rule(ctx, PX, y, CW); y += 26;
    pxLabel(ctx, '성향 요약', PX, y + 20, N.THEME[r.lp].accent, 20);
    y += 44;
    [L.traits[0], L.traits[1]].forEach(function (t) {
      ctx.fillStyle = N.THEME[r.lp].accent;
      ctx.fillRect(PX, y + 6, 12, 12);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.strokeRect(PX, y + 6, 12, 12);
      ctx.font = '26px ' + F_BODY; ctx.fillStyle = INK;
      var ls = wrapText(ctx, t, CW - 44, 2);
      for (var k = 0; k < ls.length; k++) { ctx.fillText(ls[k], PX + 34, y + 22 + k * 40); }
      y += ls.length * 40 + 24;
    });

    /* ---------- 2027 개인년수 ---------- */
    y += 6;
    rule(ctx, PX, y, CW); y += 26;
    ctx.fillStyle = SKY; ctx.font = '112px ' + F_PX;
    ctx.fillText(String(r.py), PX, y + 88);
    var pyW = ctx.measureText(String(r.py)).width;
    var cx0 = PX + pyW + 30;
    pxLabel(ctx, '2027 개인년수', cx0, y + 18, SKY, 18);
    ctx.fillStyle = INK; ctx.font = '34px ' + F_PX;
    ctx.fillText(PY.title, cx0, y + 62);
    var kx = cx0;
    kx += pill(ctx, PY.kw1, kx, y + 78, CREAM, INK, LINE) + 10;
    pill(ctx, PY.kw2, kx, y + 78, CREAM, INK, LINE);
    y += 148;

    ctx.font = '28px ' + F_BODY; ctx.fillStyle = INK2;
    var pyLines = wrapText(ctx, PY.theme, CW, 2);
    for (var m = 0; m < pyLines.length; m++) { ctx.fillText(pyLines[m], PX, y + m * 42); }
    y += pyLines.length * 42 + 30;

    /* ---------- 타로 3장 ---------- */
    rule(ctx, PX, y, CW); y += 26;
    pxLabel(ctx, 'TODAY · 2027 · ADVICE', PX, y + 18, INK2, 18);
    y += 32;
    var gap = 20, tw = (CW - gap * 2) / 3, th = 300;
    for (var n2 = 0; n2 < 3; n2++) {
      var bx = PX + n2 * (tw + gap), by = y;
      var pick = picks[n2];
      var tint = pick ? N.TINT[pick.card % N.TINT.length] : '#F3EBDC';
      rect(ctx, bx, by, tw, th, tint);
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeRect(bx + 2, by + 2, tw - 4, th - 4);
      ctx.font = '20px ' + F_PX; ctx.fillStyle = INK2; ctx.textAlign = 'left';
      ctx.fillText(POS[n2], bx + 18, by + 34);
      if (pick) {
        var tt = N.TAROT[pick.card];
        drawGlyphCanvas(ctx, N.ART[pick.card], bx + tw / 2 - 44, by + 92, 88, INK);
        ctx.fillStyle = INK; ctx.font = '28px ' + F_PX; ctx.textAlign = 'center';
        ctx.fillText(tt.name, bx + tw / 2, by + th - 66);
        ctx.fillStyle = INK2; ctx.font = '17px ' + F_PX;
        ctx.fillText(tt.kw, bx + tw / 2, by + th - 36);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = MUTE; ctx.font = '26px ' + F_PX; ctx.textAlign = 'center';
        ctx.fillText('—', bx + tw / 2, by + th / 2 + 10);
        ctx.textAlign = 'left';
      }
    }
    y += th + 26;

    /* ---------- 한 줄 총평 ---------- */
    if (cb) {
      ctx.font = '26px ' + F_BODY;
      var pbox = wrapText(ctx, cb.punch, CW - 64, 4);
      var ph = 62 + pbox.length * 40 + 26;
      rect(ctx, PX, y, CW, ph, '#FDF0F5');
      rect(ctx, PX, y, 10, ph, PINK);
      ctx.strokeStyle = LINE; ctx.lineWidth = 3;
      ctx.strokeRect(PX + 1.5, y + 1.5, CW - 3, ph - 3);
      pxLabel(ctx, '한 줄 요약', PX + 32, y + 34, PINK, 18);
      ctx.fillStyle = INK; ctx.font = '26px ' + F_BODY;
      for (var p = 0; p < pbox.length; p++) { ctx.fillText(pbox[p], PX + 32, y + 78 + p * 40); }
      y += ph + 28;

      /* 조합 해석 */
      pxLabel(ctx, '수비학 × 타로 조합', PX, y + 20, N.THEME[r.lp].accent, 20);
      y += 48;
      ctx.font = '26px ' + F_BODY; ctx.fillStyle = INK;
      var sLines = wrapText(ctx, cb.syn, CW, 3);
      for (var s = 0; s < sLines.length; s++) { ctx.fillText(sLines[s], PX, y + s * 40); }
      y += sLines.length * 40 + 20;
      ctx.fillStyle = INK2; ctx.font = '26px ' + F_BODY;
      var yLines = wrapText(ctx, cb.year, CW, 3);
      for (var v = 0; v < yLines.length; v++) { ctx.fillText(yLines[v], PX, y + v * 40); }
      y += yLines.length * 40 + 28;

      ctx.font = '25px ' + F_BODY;
      var wLines = wrapText(ctx, cb.watch, CW - 106, 2);
      var wh = 36 + wLines.length * 38 + 20;
      rect(ctx, PX, y, CW, wh, '#EAF4F8');
      ctx.strokeStyle = '#BFDCEA'; ctx.lineWidth = 3;
      ctx.strokeRect(PX + 1.5, y + 1.5, CW - 3, wh - 3);
      pxLabel(ctx, '주의', PX + 22, y + 32, SKY, 17);
      ctx.fillStyle = INK2; ctx.font = '25px ' + F_BODY;
      for (var w = 0; w < wLines.length; w++) { ctx.fillText(wLines[w], PX + 78, y + 34 + w * 38); }
      y += wh + 28;
    }

    /* ---------- 2027 행운 포인트 ---------- */
    rule(ctx, PX, y, CW); y += 26;
    pxLabel(ctx, '2027 행운 포인트', PX, y + 20, SKY, 20);
    y += 36;
    rect(ctx, PX, y, 62, 62, N.PYCOLOR[r.py].hex);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.strokeRect(PX + 1.5, y + 1.5, 59, 59);
    ctx.fillStyle = INK; ctx.font = '28px ' + F_PX;
    ctx.fillText(N.PYCOLOR[r.py].name, PX + 82, y + 34);
    pxLabel(ctx, '행운 컬러', PX + 82, y + 60, MUTE, 16);
    ctx.font = '25px ' + F_BODY; ctx.fillStyle = INK2;
    var lLines = wrapText(ctx, N.LUCKACT[r.lp], CW - 82, 2);
    for (var z = 0; z < lLines.length; z++) { ctx.fillText(lLines[z], PX + 82, y + 98 + z * 36); }
    y += Math.max(62, 98 + lLines.length * 36) + 30;

    /* ---------- 탄생 카드 ---------- */
    pxLabel(ctx, 'BIRTH CARD', PX, y + 16, MUTE, 17);
    y += 30;
    ctx.fillStyle = INK; ctx.font = '27px ' + F_PX;
    ctx.fillText(tarot.name + '  ·  ' + tarot.en, PX, y + 26);
    y += 26 + 30;

    // 푸터
    rule(ctx, PX, y, CW); y += 30;
    pxLabel(ctx, 'soosoosupernova.github.io/destiny-number', PX, y + 18, MUTE, 20);
    y += 40;
    ctx.fillStyle = MUTE; ctx.font = '18px ' + F_BODY;
    ctx.fillText('수비학·타로는 재미로 보는 참고용이에요.', PX, y + 16);

    var panelH = y + 60 - M;
    var bottom = M + panelH;
    if (bottom < HMAX) {
      rect(ctx, 0, bottom, W, HMAX - bottom, '#FFF9EC');
      ctx.fillStyle = 'rgba(126,158,116,.13)';
      var gx2, gy2;
      for (gx2 = 0; gx2 < W; gx2 += 36) { ctx.fillRect(gx2, bottom, 1, HMAX - bottom); }
      for (gy2 = Math.ceil(bottom / 36) * 36; gy2 < HMAX; gy2 += 36) { ctx.fillRect(0, gy2, W, 1); }
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.strokeRect(M + 3, M + 3, PW - 6, panelH - 6);

    var H = Math.ceil(M + panelH + 40);
    var out = d.createElement('canvas');
    out.width = W; out.height = H;
    out.getContext('2d').drawImage(cv, 0, 0);
    return out;
  }
  function canvasToBlob(cv) {
    return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
  }

  var IN_APP = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\/\d|DaumApps|BAND\//i.test(navigator.userAgent)
    || /[?&]qa_inapp=1/.test(location.search || '');

  /* 카톡·인스타 인앱 웹뷰는 blob: 주소 그림을 길게 눌러도 저장을 못 한다.
     미리보기에는 그림을 통째로 품은 data: 주소를 넣어 웹뷰가 바로 저장하게 한다. */
  function toDataUrl(cv) {
    try {
      var u = cv.toDataURL('image/png');
      return u && u.indexOf('data:image/png') === 0 ? u : '';
    } catch (e) {
      return '';
    }
  }

  function showPreview(url) {
    var box = $('savePreview');
    if (!box || !$('savePreviewImg')) { toast('이미지를 저장하지 못했어요. 화면을 캡처해 주세요.'); return; }
    $('savePreviewImg').src = url;
    var tip = $('saveTip');
    if (tip) { tip.hidden = !IN_APP; }
    box.hidden = false;
    try { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
  }

  function fileName() { return 'destiny-number-' + current.lp + '.png'; }

  function toast(msg, ttl) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('on'); }, ttl || 2600);
  }

  function fontsReady() {
    if (!d.fonts || !d.fonts.ready) { return Promise.resolve(); }
    var jobs = [];
    try {
      jobs.push(d.fonts.load('400 40px "Galmuri11"'));
      jobs.push(d.fonts.load('400 30px "Pretendard Variable"'));
      jobs.push(d.fonts.load('600 30px "Pretendard Variable"'));
    } catch (e) {}
    return Promise.all(jobs).then(function () { return d.fonts.ready; }).catch(function () {});
  }

  function savePng() {
    Promise.all([fontsReady(), loadCat(current.lp)]).then(function (res) {
      catImg = res[1];
      var cv = makeCard();
      if (IN_APP) {
        var dataUrl = toDataUrl(cv);
        if (dataUrl) { showPreview(dataUrl); return; }
      }
      canvasToBlob(cv).then(function (bin) {
        if (!bin) { toast('이미지를 만들지 못했어요. 화면을 캡처해 주세요.'); return; }
        var url = URL.createObjectURL(bin);
        if (IN_APP) { showPreview(url); return; }
        var a = d.createElement('a');
        a.href = url; a.download = fileName();
        d.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        toast('PNG 저장했어요. 사진첩에서 확인해 보세요.');
      });
    });
  }

  function shareText() {
    var L = N.LIFE[current.lp], PY = N.PY[current.py];
    var cat = N.CAT[current.lp] || { name: '고양이', line: '' };
    var cb = comboParts(current);
    var io = [];
    io.push('🐱 내 수비학 · 타로 결과');
    io.push('');
    io.push('🔢 운명 수 ' + current.lp + (current.master ? ' (마스터 수)' : '') + ' · ' + L.nick);
    io.push('🐾 ' + cat.name);
    io.push('“' + cat.line + '”');
    io.push('');
    io.push('✨ 2027년은 ' + current.py + '의 해 (' + PY.gloss + ')');
    io.push(N.TEND[current.lp] + ' ' + N.PYLEAD[current.py]);
    if (cb) {
      io.push('');
      io.push('🃏 오늘 [' + N.TAROT[cb.cards[0]].name + '] · 2027 [' + N.TAROT[cb.cards[1]].name +
        '] · 조언 [' + N.TAROT[cb.cards[2]].name + ']');
      io.push('');
      io.push('💬 한 줄 요약');
      io.push(cb.punch);
      io.push('');
      io.push('🍀 2027 행운 포인트');
      io.push(cb.color.name + ' · ' + cb.luck);
    }
    io.push('');
    io.push('👉 나도 해보기');
    io.push('https://soosoosupernova.github.io/destiny-number/');
    return io.join('\n');
  }

  function share() {
    var txt = shareText();
    Promise.all([fontsReady(), loadCat(current.lp)]).then(function (res) {
      catImg = res[1];
      return makeCard();
    }).then(function (cv) {
      return canvasToBlob(cv).then(function (bin) {
        var file = bin ? new File([bin], fileName(), { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], text: txt, title: '내 수비학·타로 리포트' }).catch(function () { copyText(txt); });
          return;
        }
        if (navigator.share) {
          navigator.share({ title: '내 수비학·타로 리포트', text: txt })
            .catch(function () { copyText(txt); });
          return;
        }
        savePng();
        if (!IN_APP) { toast('공유 기능이 없어 PNG로 저장했어요.'); }
      });
    });
  }

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('결과 문구를 복사했어요.'); }, function () { fallbackCopy(txt); });
      return;
    }
    fallbackCopy(txt);
  }

  function fallbackCopy(txt) {
    var ta = d.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    d.body.appendChild(ta); ta.select();
    try { d.execCommand('copy'); toast('결과 문구를 복사했어요.'); }
    catch (e) { toast('복사가 안 됐어요. 길게 눌러 복사해 주세요.'); }
    ta.remove();
  }

  /* ---------------- 고정 바 ---------------- */
  function watchBar() {
    var bar = $('actionbar');
    if (!bar || !d.body.classList.contains('is-result')) { return; }
    bar.classList.toggle('is-shown', (w.scrollY || 0) > 220);
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    var search = w.location.search || '';
    buildSelects();
    sync();
    fontsReady();

    $('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var y = +$('by').value, m = +$('bm').value, day = +$('bd').value;
      if (!y || !m || !day) {
        toast('생년월일을 먼저 골라 주세요.');
        $('by').focus();
        return;
      }
      if (day > daysIn(y, m)) { toast('그 달에는 그 날이 없어요. 날짜를 다시 골라 주세요.'); return; }
      show(calc(y, m, day));
    });

    $('spread').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.tcard') : null;
      if (!btn || !$('spread').contains(btn)) { return; }
      pickCard(+btn.getAttribute('data-i'), btn);
    });

    $('btn-redraw').addEventListener('click', function () {
      newDraw();
      toast('새로 섞었어요. 카드 3장을 골라 주세요.');
    });

    $('btn-back').addEventListener('click', back);
    $('btn-save').addEventListener('click', savePng);
    $('btn-share').addEventListener('click', share);
    $('btn-copy').addEventListener('click', function () { copyText(shareText()); });

    /* 카톡으로 보내기 — 제목은 「내 2027년은 N의 해」, 링크는 페이지 주소 */
    $('btn-kakao').addEventListener('click', function () {
      if (!current) { return; }
      var pageUrl = location.href.split('#')[0].split('?')[0];
      if (typeof window.ssKakaoShare !== 'function') {
        copyText(pageUrl);
        return;
      }
      window.ssKakaoShare({
        title: '내 2027년은 ' + current.py + '의 해',
        description: '생년월일로 보는 운명 수와 2027년 흐름, 타로 3장.',
        imageUrl: 'https://soosoosupernova.github.io/destiny-number/assets/share/kakao.png',
        url: pageUrl,
        buttonTitle: '내 2027년 숫자 보기'
      });
    });

    w.addEventListener('scroll', watchBar, { passive: true });

    // 확인용: ?d=1990-04-27 (주소에 남지 않게 지운다)
    var q = search.match(/[?&]d=(\d{4})-(\d{2})-(\d{2})/);
    if (q) {
      var yy = +q[1], mm = +q[2], dd = +q[3];
      if (daysIn(yy, mm) >= dd) {
        $('by').value = yy; fillDays(); $('bm').value = mm; fillDays(); $('bd').value = dd; sync();
        show(calc(yy, mm, dd));
        var cq = search.match(/[?&]cards=([\d,]+)/);
        if (cq) {
          var cs = cq[1].split(',').map(Number).slice(0, MAX_PICK);
          cs.forEach(function (card, k) {
            var idx = deck.indexOf(card);
            if (idx > -1) { pickCard(idx, $('spread').children[idx]); }
          });
          if (cs.length === MAX_PICK) { watchBar(); }
        }
        try { w.history.replaceState(null, d.title, w.location.pathname); } catch (err) {}
      }
    }

    // PNG 미리보기 (?pngprev=1) — 확인용
    if (/[?&]pngprev=1/.test(search) && current) {
      Promise.all([fontsReady(), loadCat(current.lp)]).then(function (res) {
        catImg = res[1];
        var cv = makeCard();
        cv.style.cssText = 'width:100%;max-width:420px;height:auto;display:block;margin:16px auto;border:2px solid #4B3A52';
        $('screen-out').appendChild(cv);
      });
    }

    watchBar();
  }

  w.NUMCALC = calc;
  if (d.readyState === 'loading') { d.addEventListener('DOMContentLoaded', init); } else { init(); }
})(window, document);
