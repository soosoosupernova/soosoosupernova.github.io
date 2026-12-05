/* 관계 패턴 리포트 — 결과 카드 저장 (인스타 스토리 1080×1920 PNG)
   두 축(애착불안·애착회피) 평균 위치를 점으로 찍은 2축 그림 + 위치 이름 + 한 줄 설명 + 사이트 주소.
   문항 응답 원문은 카드에 담지 않는다. 두 축 점수는 각각 4문항 평균만 쓴다.
   쓰는 곳: window.RRCard.save(answers)  (answers: 16개 응답 배열, 1~5) */
(function () {
  'use strict';

  var INK = '#242338';
  var SOFT = '#625F76';
  var MUTE = '#858197';
  var PURPLE = '#7655E8';
  var PALE = '#F0EBFF';
  var MINT = '#269D87';
  var LINE = '#D9D4EC';
  var BG = '#F7F7FB';
  var FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", sans-serif';

  var IN_APP = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\/\d|DaumApps|BAND\//i.test(navigator.userAgent)
    || /[?&]qa_inapp=1/.test(location.search || '');

  function mean(a, start) {
    var s = 0;
    for (var i = 0; i < 4; i++) { s += Number(a[start + i] || 0); }
    return s / 4;
  }

  /* 위치 이름 — 진단·유형 판정이 아니라 이번 응답의 두 축 평균이 어디에 있는지 부르는 이름 */
  function position(anx, avo) {
    var hiA = anx >= 3, hiB = avo >= 3;
    if (hiA && hiB) return {
      name: '가까워지고 싶지만 부담스러운 편',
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

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW) {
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

  function draw(answers) {
    var anx = mean(answers, 0);
    var avo = mean(answers, 4);
    var pos = position(anx, avo);

    var cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = 1920;
    var ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    /* 배경 */
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 1080, 1920);
    var g = ctx.createRadialGradient(880, 260, 40, 880, 260, 620);
    g.addColorStop(0, 'rgba(118,85,232,.10)');
    g.addColorStop(1, 'rgba(118,85,232,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1100);
    var g2 = ctx.createRadialGradient(160, 1720, 30, 160, 1720, 520);
    g2.addColorStop(0, 'rgba(38,157,135,.10)');
    g2.addColorStop(1, 'rgba(38,157,135,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 1300, 1080, 620);

    /* 머리말 */
    ctx.fillStyle = PURPLE;
    ctx.font = '700 30px ' + FONT;
    ctx.fillText('RELATIONSHIP REPORT', 100, 178);

    ctx.fillStyle = INK;
    ctx.font = '800 78px ' + FONT;
    ctx.fillText('나의 관계 반응', 100, 274);

    ctx.fillStyle = SOFT;
    ctx.font = '400 34px ' + FONT;
    ctx.fillText('애착불안 · 애착회피 두 축으로 보기', 100, 336);

    /* 2축 지도 */
    var L = 170, T = 430, W = 740, H = 740;
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, L - 34, T - 34, W + 68, H + 68, 40);
    ctx.fill();
    ctx.strokeStyle = '#CFC8E8';
    ctx.lineWidth = 4;
    rr(ctx, L - 34, T - 34, W + 68, H + 68, 40);
    ctx.stroke();

    /* 사분면 옅은 칠 */
    ctx.fillStyle = 'rgba(118,85,232,.10)';
    ctx.fillRect(L + W / 2, T, W / 2, H / 2);
    ctx.fillStyle = 'rgba(38,157,135,.10)';
    ctx.fillRect(L, T + H / 2, W / 2, H / 2);

    ctx.strokeStyle = '#C6BFE2';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.moveTo(L + W / 2, T); ctx.lineTo(L + W / 2, T + H);
    ctx.moveTo(L, T + H / 2); ctx.lineTo(L + W, T + H / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    /* 축 이름 */
    ctx.fillStyle = MUTE;
    ctx.font = '500 28px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('애착불안 →', L + W / 2, T + H + 86);
    ctx.save();
    ctx.translate(L - 78, T + H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('애착회피 →', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.font = '400 24px ' + FONT;
    ctx.fillText('낮음', L, T + H + 40);
    ctx.textAlign = 'right';
    ctx.fillText('높음', L + W, T + H + 40);
    ctx.textAlign = 'left';
    ctx.fillText('높음', L - 18, T + 6);

    /* 점 */
    var px = L + (anx - 1) / 4 * W;
    var py = T + H - (avo - 1) / 4 * H;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(L, py);
    ctx.strokeStyle = 'rgba(118,85,232,.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, T + H);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 34, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(118,85,232,.16)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 19, 0, Math.PI * 2);
    ctx.fillStyle = PURPLE;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    /* 위치 이름 */
    ctx.textAlign = 'center';
    ctx.fillStyle = PURPLE;
    ctx.font = '700 27px ' + FONT;
    ctx.fillText('이번 응답의 위치', 540, 1322);

    ctx.fillStyle = INK;
    ctx.font = '800 60px ' + FONT;
    var nameLines = wrapLines(ctx, pos.name, 880);
    if (nameLines.length > 2) {
      ctx.font = '800 48px ' + FONT;
      nameLines = wrapLines(ctx, pos.name, 880);
    }
    var ny = 1398;
    nameLines.forEach(function (ln) {
      ctx.fillText(ln, 540, ny);
      ny += 68;
    });

    /* 한 줄 설명 */
    ctx.fillStyle = SOFT;
    ctx.font = '400 33px ' + FONT;
    var lineLines = wrapLines(ctx, pos.line, 820);
    lineLines.forEach(function (ln, i) {
      ctx.fillText(ln, 540, ny + 34 + i * 48);
    });

    /* 두 축 점수 */
    var sy = ny + 60 + lineLines.length * 48;
    ctx.font = '600 28px ' + FONT;
    ctx.fillStyle = SOFT;
    ctx.fillText('애착불안 ' + anx.toFixed(2) + ' / 5', 380, sy);
    ctx.fillStyle = MINT;
    ctx.fillText('애착회피 ' + avo.toFixed(2) + ' / 5', 700, sy);

    /* 꼬리말 */
    ctx.fillStyle = 'rgba(36,35,56,.06)';
    ctx.fillRect(100, 1730, 880, 2);
    ctx.fillStyle = INK;
    ctx.font = '700 30px ' + FONT;
    ctx.fillText('soosoosupernova.github.io/relationship-report', 540, 1792);
    ctx.fillStyle = MUTE;
    ctx.font = '400 25px ' + FONT;
    ctx.fillText('자기이해용 콘텐츠예요 · 심리검사나 진단이 아니에요', 540, 1842);

    return cv;
  }

  /* --------- 저장 / 미리보기 --------- */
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
    if (!answers || answers.length < 8) { done('결과를 먼저 확인해 주세요.'); return; }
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
        if (IN_APP) {
          showPreview(url);
          return;
        }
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
    var du = cv.toDataURL('image/png');
    showPreview(du);
  }

  window.RRCard = { save: save, draw: draw, position: position };
})();
