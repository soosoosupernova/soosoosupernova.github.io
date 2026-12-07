/* 관계 패턴 리포트 — 결과 카드 저장 (인스타 스토리 1080×1920 PNG)
   배치안 A(한 장 정보형): 위치 이름 + 2축 지도(축소) + 두 축 점수 칼럼 + 해석 습관/갈등 대응 1위 타일.
   담는 데이터는 네 가지뿐 — ① 애착불안 평균 ② 애착회피 평균 ③ 위치 이름 4종 중 1개 + 한 줄 설명
   ④ C(관계 해석 습관)·D(갈등 대응 행동) 4문항 중 1위 항목. 문항 원문은 카드에 담지 않는다.
   콘텐츠는 안전 영역(y260~1660) 안에만 그린다. 인스타 스토리 상·하단 UI에 가리지 않게.
   쓰는 곳: window.RRCard.save(answers)  (answers: 16개 응답 배열, 1~5) */
(function () {
  'use strict';

  /* ---------- 색·타이포 ---------- */
  var INK = '#2A2740';
  var SOFT = '#625F76';
  var MUTE = '#8E8AA3';
  var PURPLE = '#7655E8';
  var MINT = '#269D87';
  var PALE = '#F0EBFF';
  var LINE = '#E4E0F3';
  var BG = '#F7F7FB';
  var CARD = '#FFFFFF';
  var DOT = '#D9D4EE';
  var TRACK = '#EFEDF5';

  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  var IN_APP = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\/\d|DaumApps|BAND\//i.test(navigator.userAgent)
    || /[?&]qa_inapp=1/.test(location.search || '');

  /* ---------- 데이터 ---------- */
  function mean(a, start) {
    var s = 0;
    for (var i = 0; i < 4; i++) { s += Number(a[start + i] || 0); }
    return s / 4;
  }

  /* 4문항 중 1위 항목 (동점이면 먼저 나온 문항) */
  function topItem(a, start) {
    var max = -1, ix = 0;
    for (var i = 0; i < 4; i++) {
      var v = Number(a[start + i] || 0);
      if (v > max) { max = v; ix = i; }
    }
    return { score: max, index: ix };
  }

  /* 카드용 요약 라벨 — 10자 안쪽. 사이트 본문 라벨과 같은 뜻을 짧게 옮긴 것 */
  var C_SHORT = ['거리감으로 읽기', '배려 부족으로 읽기', '반복될 일로 예상', '부정적 해석에 머물기'];
  var D_SHORT = ['입장 조율', '대화 미루기', '관계 위한 양보', '감정 실어 밀어붙이기'];

  /* 분면 짧은 이름 (카드 그래프용, 7자 안쪽) */
  function quadName(hiA, hiB) {
    if (hiA && hiB) { return '다가감과 부담'; }
    if (hiA) { return '확인하고 싶음'; }
    if (hiB) { return '혼자 정리함'; }
    return '편하게 오감';
  }

  /* 위치 이름 — 진단·유형 판정이 아니라 이번 응답의 두 축 평균이 어디에 있는지 부르는 이름.
     이름의 줄 나눔은 데이터에 직접 넣는다(자동 줄바꿈이 '편' 한 글자만 떨어뜨리는 문제 방지). */
  function position(anx, avo) {
    var hiA = anx >= 3, hiB = avo >= 3;
    if (hiA && hiB) return {
      name: '가까워지고 싶지만\n부담스러운 편',
      line: '다가가고 싶은 마음과 혼자 있고 싶은 마음이 함께 움직여요.'
    };
    if (hiA) return {
      name: '먼저 확인하고 싶은 편',
      line: '관계의 온도와 상대의 반응을 먼저 확인하고 싶어 하는 마음이 커요.'
    };
    if (hiB) return {
      name: '혼자 정리하고 싶은 편',
      line: '감정이 불편할 때 혼자 정리할 시간이 필요한 편이에요.'
    };
    return {
      name: '편하게 오가는 편',
      line: '가까움과 거리 사이에서 크게 흔들리지 않는 편이에요.'
    };
  }

  /* 3.0 ±0.25 안이면 분면 이름 하나로 단정하지 않고 '경계 근처' 칩을 붙인다 */
  function nearBoundary(anx, avo) {
    return Math.abs(anx - 3) <= 0.25 || Math.abs(avo - 3) <= 0.25;
  }

  /* ---------- 그리기 도구 ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function setFont(ctx, weight, size) {
    ctx.font = weight + ' ' + size + 'px ' + FONT;
  }

  function wrap(ctx, text, maxW) {
    var words = String(text).split(' ');
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width <= maxW || !cur) { cur = t; }
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) { lines.push(cur); }
    return lines;
  }

  /* 이름은 수동 줄바꿈을 먼저 쓰고, 한 줄이 폭을 넘을 때만 그 줄을 감는다 */
  function nameLines(ctx, name, maxW) {
    var out = [];
    String(name).split('\n').forEach(function (seg) {
      if (ctx.measureText(seg).width <= maxW) { out.push(seg); }
      else { out = out.concat(wrap(ctx, seg, maxW)); }
    });
    return out;
  }

  function text(ctx, str, x, y, font, color, align) {
    if (font) { ctx.font = font; }
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  }

  /* ---------- 카드 ---------- */
  function draw(answers) {
    var anx = mean(answers, 0);
    var avo = mean(answers, 4);
    var pos = position(anx, avo);
    var c = topItem(answers, 8);
    var d = topItem(answers, 12);
    var near = nearBoundary(anx, avo);

    var cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = 1920;
    var ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    var M = 72, CW = 936;            /* 좌우 여백 72, 콘텐츠 폭 936 */
    var hasLS = 'letterSpacing' in ctx;

    /* ---------- 배경 ---------- */
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 1080, 1920);

    var g1 = ctx.createRadialGradient(930, 210, 40, 930, 210, 720);
    g1.addColorStop(0, 'rgba(118,85,232,.20)');
    g1.addColorStop(1, 'rgba(118,85,232,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 1080, 1000);

    var g2 = ctx.createRadialGradient(120, 1640, 30, 120, 1640, 560);
    g2.addColorStop(0, 'rgba(38,157,135,.16)');
    g2.addColorStop(1, 'rgba(38,157,135,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 1180, 1080, 740);

    /* ---------- ① 헤더 (y270–340) ---------- */
    if (hasLS) { ctx.letterSpacing = '0.14em'; }
    text(ctx, 'RELATIONSHIP REPORT', M, 300, '700 24px ' + FONT, PURPLE, 'left');
    if (hasLS) { ctx.letterSpacing = '0px'; }
    text(ctx, '나의 관계 반응', M, 348, '700 36px ' + FONT, INK, 'left');

    /* ---------- ② 결과 이름 (y384–748, 블록 세로 중앙) ---------- */
    var chipH = 46;
    var chipFont = '600 26px ' + FONT;
    ctx.font = chipFont;
    var chipW = ctx.measureText('이번 응답의 위치').width + 40;
    var chip2W = 0;
    if (near) {
      ctx.font = '600 24px ' + FONT;
      chip2W = ctx.measureText('경계 근처').width + 34;
    }

    var nameSize = 64;
    setFont(ctx, '800', nameSize);
    var nLines = nameLines(ctx, pos.name, CW);
    if (nLines.length > 2) {
      nameSize = 54;
      setFont(ctx, '800', nameSize);
      nLines = nameLines(ctx, pos.name, CW);
    }
    if (nLines.length > 2) { nLines = nLines.slice(0, 2); }
    var nameLH = 80;
    setFont(ctx, '500', 30);
    var dLines = wrap(ctx, pos.line, CW - 20);
    if (dLines.length > 2) { dLines = dLines.slice(0, 2); }
    var descLH = 44;

    var heroH = 128 + nLines.length * nameLH + (dLines.length - 1) * descLH;
    var heroTop = 384 + Math.max(0, (364 - heroH) / 2);

    /* 칩 */
    var cyChip = heroTop;
    ctx.fillStyle = 'rgba(118,85,232,.10)';
    rr(ctx, M, cyChip, chipW, chipH, chipH / 2);
    ctx.fill();
    text(ctx, '이번 응답의 위치', M + 20, cyChip + 30, chipFont, PURPLE, 'left');

    if (near) {
      var cx2 = M + chipW + 10;
      ctx.fillStyle = '#EFEDF5';
      rr(ctx, cx2, cyChip, chip2W, chipH, chipH / 2);
      ctx.fill();
      text(ctx, '경계 근처', cx2 + 17, cyChip + 30, '600 24px ' + FONT, SOFT, 'left');
    }

    /* 이름 */
    var nameTop = cyChip + chipH + 26;
    setFont(ctx, '800', nameSize);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    var by = nameTop + 52;
    nLines.forEach(function (ln) {
      ctx.fillText(ln, M, by);
      by += nameLH;
    });

    /* 한 줄 설명 */
    var descTop = nameTop + nLines.length * nameLH + 18;
    setFont(ctx, '500', 30);
    ctx.fillStyle = SOFT;
    var dy = descTop + 30;
    dLines.forEach(function (ln) {
      ctx.fillText(ln, M, dy);
      dy += descLH;
    });

    /* ---------- ③ 그래프 카드 (y760–1280) ---------- */
    var GX = M, GY = 760, GW = CW, GH = 520;
    ctx.fillStyle = CARD;
    rr(ctx, GX, GY, GW, GH, 32);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.5;
    rr(ctx, GX, GY, GW, GH, 32);
    ctx.stroke();

    var PX = 150, PY = 794, PW = 390, PH = 390;
    var PAD = 26;
    var x0 = PX + PAD, x1 = PX + PW - PAD;   /* 176 – 514 */
    var y0 = PY + PAD, y1 = PY + PH - PAD;   /* 820 – 1158 */
    var midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
    var mapX = function (v) { return x0 + (v - 1) / 4 * (x1 - x0); };
    var mapY = function (v) { return y1 - (v - 1) / 4 * (y1 - y0); };

    var hiA = anx >= 3, hiB = avo >= 3;

    /* 응답이 들어간 분면만 12% 칠 */
    ctx.fillStyle = 'rgba(118,85,232,.12)';
    ctx.fillRect(hiA ? midX : x0, hiB ? y0 : midY, hiA ? x1 - midX : midX - x0, hiB ? midY - y0 : y1 - midY);

    /* 5×5 점 격자 */
    ctx.fillStyle = DOT;
    for (var i = 0; i < 5; i++) {
      for (var j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.arc(mapX(i + 1), mapY(j + 1), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* 분면 경계선 */
    ctx.strokeStyle = 'rgba(118,85,232,.18)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(midX, y0); ctx.lineTo(midX, y1);
    ctx.moveTo(x0, midY); ctx.lineTo(x1, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    /* 점 위치 (분면 이름 배치에 먼저 쓴다) */
    var px = mapX(clamp(anx)), py = mapY(clamp(avo));

    /* 네 분면 이름 — 지금 분면만 보라 700.
       지금 분면은 점과 겹치면 분면 안에서 가장 먼 모서리로 옮긴다. */
    function quadLabel(bx0, by0, bx1, by1, name, on, defIdx) {
      var font = on ? '700 22px ' + FONT : '500 22px ' + FONT;
      var color = on ? PURPLE : MUTE;
      ctx.font = font;
      var w = ctx.measureText(name).width;
      var cands = [
        { x: bx0 + 8, y: by0 + 34, align: 'left' },
        { x: bx1 - 8, y: by0 + 34, align: 'right' },
        { x: bx0 + 8, y: by1 - 16, align: 'left' },
        { x: bx1 - 8, y: by1 - 16, align: 'right' }
      ];
      function gap(c) {
        var lx = c.align === 'left' ? c.x : c.x - w;
        var rx = lx + w;
        var dx = px < lx ? lx - px : (px > rx ? px - rx : 0);
        var dy = py < c.y - 22 ? (c.y - 22) - py : (py > c.y + 6 ? py - (c.y + 6) : 0);
        return Math.sqrt(dx * dx + dy * dy);
      }
      var pick = cands[defIdx || 0];
      if (on && gap(pick) < 28) {
        /* 위쪽 모서리면 점 아래로, 아래쪽 모서리면 점 위로 밀어 본다 */
        var shifted = { x: pick.x, y: pick.y, align: pick.align };
        if (pick.y <= by0 + 40) { shifted.y = Math.min(by1 - 16, py + 52); }
        else { shifted.y = Math.max(by0 + 34, py - 34); }
        if (gap(shifted) >= 28) { pick = shifted; }
        else {
          var best = pick;
          cands.forEach(function (c) { if (gap(c) > gap(best)) { best = c; } });
          pick = best;
        }
      }
      text(ctx, name, pick.x, pick.y, font, color, pick.align);
    }
    quadLabel(x0, midY, midX, y1, quadName(false, false), !hiA && !hiB, 0);
    quadLabel(x0, y0, midX, midY, quadName(false, true), !hiA && hiB, 0);
    quadLabel(midX, midY, x1, y1, quadName(true, false), hiA && !hiB, 1);
    quadLabel(midX, y0, x1, midY, quadName(true, true), hiA && hiB, 1);

    /* 축 눈금 1·5 */
    var tick = '500 20px ' + FONT;
    text(ctx, '1', x0, 1212, tick, MUTE, 'center');
    text(ctx, '5', x1, 1212, tick, MUTE, 'center');
    text(ctx, '1', x0 - 28, y1, tick, MUTE, 'right');
    text(ctx, '5', x0 - 28, y0 + 8, tick, MUTE, 'right');

    /* 축 이름 */
    text(ctx, '애착불안', (PX + PW / 2), 1246, '500 24px ' + FONT, SOFT, 'center');
    ctx.save();
    ctx.translate(x0 - 62, midY);
    ctx.rotate(-Math.PI / 2);
    text(ctx, '애착회피', 0, 0, '500 24px ' + FONT, SOFT, 'center');
    ctx.restore();

    /* 점 */
    ctx.strokeStyle = 'rgba(118,85,232,.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(x0, py); ctx.lineTo(px, py);
    ctx.moveTo(px, y1); ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(118,85,232,.16)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.fillStyle = PURPLE;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    /* 오른쪽 점수 칼럼 */
    var CX = 604, CBW = 364;
    var colTop = 880;
    drawScore(CX, colTop, '애착불안', anx, PURPLE, CBW);
    drawScore(CX, colTop + 178, '애착회피', avo, MINT, CBW);

    function drawScore(cx, top, label, val, color, bw) {
      text(ctx, label, cx, top + 26, '600 26px ' + FONT, SOFT, 'left');
      setFont(ctx, '800', 56);
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      var num = val.toFixed(2);
      ctx.fillText(num, cx, top + 92);
      var nw = ctx.measureText(num).width;
      text(ctx, '/ 5', cx + nw + 10, top + 92, '500 28px ' + FONT, MUTE, 'left');

      ctx.fillStyle = TRACK;
      rr(ctx, cx, top + 112, bw, 12, 6);
      ctx.fill();
      var pct = Math.max(0, Math.min(1, (val - 1) / 4));
      if (pct > 0) {
        ctx.fillStyle = color;
        rr(ctx, cx, top + 112, Math.max(12, bw * pct), 12, 6);
        ctx.fill();
      }
    }

    /* ---------- ④ 경향 타일 (y1318–1552) ---------- */
    text(ctx, '자주 나타난 반응', M, 1322, '700 28px ' + FONT, INK, 'left');

    var tileY = 1344, tileH = 208, tileW = 456;
    drawTile(M, tileY, tileW, tileH, '해석 습관', C_SHORT[c.index] || '', c.score, PURPLE);
    drawTile(M + tileW + 24, tileY, tileW, tileH, '갈등 대응', D_SHORT[d.index] || '', d.score, MINT);

    function drawTile(cx, ty, tw, th, cat, label, score, color) {
      ctx.fillStyle = CARD;
      rr(ctx, cx, ty, tw, th, 32);
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.5;
      rr(ctx, cx, ty, tw, th, 32);
      ctx.stroke();

      var tx = cx + 28, innerW = tw - 56;
      text(ctx, cat, tx, ty + 50, '600 24px ' + FONT, SOFT, 'left');
      var catW = ctx.measureText(cat).width;
      text(ctx, '1위', tx + catW + 8, ty + 50, '800 24px ' + FONT, color, 'left');

      setFont(ctx, '700', 34);
      ctx.fillStyle = INK;
      var lab = wrap(ctx, label, innerW);
      if (lab.length > 2) { lab = lab.slice(0, 2); }
      var ly = ty + (lab.length > 1 ? 104 : 124);
      lab.forEach(function (ln) {
        ctx.fillText(ln, tx, ly);
        ly += 42;
      });

      /* 점수는 숫자 없이 5칸 미터로만 (공개 게시 민감도) */
      var segW = 60, segGap = 8, segY = ty + th - 36;
      for (var k = 0; k < 5; k++) {
        ctx.fillStyle = k < score ? color : '#EDEAF7';
        rr(ctx, tx + k * (segW + segGap), segY, segW, 10, 5);
        ctx.fill();
      }
    }

    /* ---------- ⑤ 푸터 (y1590–1655) ---------- */
    ctx.fillStyle = 'rgba(36,35,56,.07)';
    ctx.fillRect(M, 1578, CW, 2);
    text(ctx, 'soosoosupernova.github.io/relationship-report', 540, 1612, '700 28px ' + FONT, INK, 'center');
    text(ctx, '자기이해용 콘텐츠예요 · 심리검사나 진단이 아니에요', 540, 1652, '500 24px ' + FONT, MUTE, 'center');

    /* 개발용 안전 영역 확인: ?qa_safe=1 */
    if (/[?&]qa_safe=1/.test(location.search || '')) {
      ctx.fillStyle = 'rgba(255,0,0,.10)';
      ctx.fillRect(0, 0, 1080, 260);
      ctx.fillRect(0, 1660, 1080, 260);
    }

    return cv;
  }

  function clamp(v) { return Math.max(1, Math.min(5, v)); }

  /* ---------- 폰트 로드 (줄바꿈 측정 전에 Pretendard를 실제로 받아 둔다) ---------- */
  var fontPromise = null;
  function loadFonts() {
    if (fontPromise) { return fontPromise; }
    if (!document.fonts || !document.fonts.load) {
      fontPromise = Promise.resolve(false);
      return fontPromise;
    }
    var sample = '가까워지고 싶지만 부담스러운 편 애착불안 회피 이번 응답의 위치 관계 해석 습관 갈등 대응 0123456789/.';
    var specs = [
      '800 64px "Pretendard Variable"',
      '700 36px "Pretendard Variable"',
      '700 28px "Pretendard Variable"',
      '600 26px "Pretendard Variable"',
      '500 30px "Pretendard Variable"',
      '500 22px "Pretendard Variable"',
      '800 56px "Pretendard Variable"'
    ];
    fontPromise = Promise.all(specs.map(function (s) {
      return document.fonts.load(s, sample).catch(function () { return null; });
    })).then(function () {
      return document.fonts.ready ? document.fonts.ready.then(function () { return true; }) : true;
    }).catch(function () { return false; });
    return fontPromise;
  }

  /* ---------- 저장 / 미리보기 ---------- */
  function ensurePreview() {
    var box = document.getElementById('rrCardPreview');
    if (box) { return box; }
    box = document.createElement('div');
    box.id = 'rrCardPreview';
    box.style.cssText = 'margin:16px 0 0;padding:14px;border:1px solid #e8e6f0;border-radius:16px;background:#fff;text-align:center';
    box.innerHTML = '<p style="font-size:12px;color:#858197;margin:0 0 10px">아래 이미지를 길게 눌러 저장해주세요.</p>' +
      '<img id="rrCardPreviewImg" alt="관계 패턴 리포트 결과 카드" style="width:100%;max-width:360px;border-radius:12px">' +
      '<p id="rrCardTip" style="display:none;font-size:11px;color:#858197;margin:8px 0 0;line-height:1.6">길게 눌러도 저장이 안 되면 카톡 오른쪽 위 ⋯에서 ‘다른 브라우저로 열기’를 눌러 주세요.</p>';
    var anchor = document.getElementById('result') || document.body;
    anchor.appendChild(box);
    return box;
  }

  function done(msg) {
    var t = document.getElementById('rr-toast');
    if (t && t.classList && t.classList.contains('rr-toast')) {
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(done.timer);
      done.timer = setTimeout(function () { t.classList.remove('show'); }, 2600);
      return;
    }
    if (!t) {
      t = document.createElement('div');
      t.id = 'rr-toast';
      t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:calc(100% - 40px);padding:11px 16px;border-radius:12px;background:#242338;color:#fff;font-size:13px;z-index:9999;text-align:center';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(done.timer);
    done.timer = setTimeout(function () { t.style.display = 'none'; }, 2600);
  }

  function save(answers) {
    if (!answers || answers.length < 16 || answers.indexOf(0) !== -1) { done('결과를 먼저 확인해 주세요.'); return; }
    loadFonts().then(function () {
      var cv;
      try { cv = draw(answers); } catch (e) { done('카드를 만들지 못했어요. 한 번 더 눌러주세요.'); return; }
      var fname = 'relationship-report-card.png';

      function showPreview(url) {
        var box = ensurePreview();
        document.getElementById('rrCardPreviewImg').src = url;
        document.getElementById('rrCardTip').style.display = IN_APP ? 'block' : 'none';
        box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }

      if (IN_APP) {
        var dataUrl = '';
        try { dataUrl = cv.toDataURL('image/png'); } catch (e) {}
        if (dataUrl) { showPreview(dataUrl); return; }
      }

      if (cv.toBlob) {
        cv.toBlob(function (blob) {
          if (!blob) { done('카드를 만들지 못했어요.'); return; }
          var url = URL.createObjectURL(blob);
          if (IN_APP) { showPreview(url); return; }
          var a = document.createElement('a');
          a.href = url;
          a.download = fname;
          a.rel = 'noopener';
          document.body.appendChild(a);
          a.click();
          a.remove();
          done('결과 카드를 저장했어요. (1080×1920)');
          setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
        }, 'image/png');
        return;
      }
      showPreview(cv.toDataURL('image/png'));
    });
  }

  window.RRCard = { save: save, draw: draw, position: position, ready: loadFonts };
})();
