/* 수수수 웹툴 공통 카카오톡 공유 (Kakao SDK for JavaScript)
   카카오 JavaScript 키를 아래에 넣으면 켜진다.
   쓰는 곳: window.ssKakaoShare({ title, description, imageUrl, url, buttonTitle })
   - SDK는 처음 공유를 누를 때 한 번만 불러온다(2.8.5, developers.kakao.com 공식 안내 기준).
   - SDK 로드나 공유가 실패하면 링크를 복사하고 안내를 띄운다.
   - 실제 주소든 로컬(localhost)이든 똑같이 동작한다. 로컬 테스트는 카카오 JavaScript SDK 도메인에 등록한 http://localhost:8000 으로. */
(function () {
  'use strict';

  var KAKAO_JS_KEY = '9c8d0ccdb972fb3035c9708d031f20af'; // 카카오 JavaScript 키 (REST·Admin 키 아님)
  var SDK_VERSION = '2.8.5';
  var SDK_SRC = 'https://t1.kakaocdn.net/kakao_js_sdk/' + SDK_VERSION + '/kakao.min.js';
  var SDK_INTEGRITY = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
  var DEFAULT_IMAGE = 'https://soosoosupernova.github.io/og-image.png';

  var loading = null;
  var initTried = false;

  /* ───────── SDK 불러오기 ───────── */
  /* 2.8.5 번들은 Kakao.init()을 부른 뒤에야 Kakao.Share를 붙인다.
     그래서 로드 여부는 init 함수의 존재로만 판단한다. */
  function sdkReady() {
    return !!(window.Kakao && window.Kakao.init);
  }

  function loadSdk() {
    if (sdkReady()) { return Promise.resolve(true); }
    if (loading) { return loading; }
    loading = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = SDK_SRC;
      s.integrity = SDK_INTEGRITY;
      s.crossOrigin = 'anonymous';
      s.async = true;
      s.onload = function () { resolve(sdkReady()); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function initSdk() {
    if (!KAKAO_JS_KEY) { return false; }
    if (initTried && sdkReady() && window.Kakao.isInitialized()) { return true; }
    initTried = true;
    try {
      if (!window.Kakao.isInitialized()) { window.Kakao.init(KAKAO_JS_KEY); }
      return !!window.Kakao.isInitialized();
    } catch (e) {
      return false;
    }
  }

  /* ───────── 링크 복사 대체 ───────── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; })
        .catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ───────── 안내 토스트 (도구별 CSS를 건드리지 않게 이 파일이 직접 그린다) ───────── */
  function notify(msg) {
    var el = document.getElementById('ssKakaoToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ssKakaoToast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:28px', 'transform:translateX(-50%)',
        'max-width:calc(100vw - 40px)', 'box-sizing:border-box',
        'padding:13px 18px', 'border-radius:12px',
        'background:#241F33', 'color:#FFF6D8',
        'font:500 14px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard",sans-serif',
        'text-align:center', 'box-shadow:3px 3px 0 rgba(36,31,51,.22)',
        'z-index:2147483000', 'pointer-events:none',
        'opacity:0', 'transition:opacity .18s ease'
      ].join(';');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(notify.timer);
    notify.timer = setTimeout(function () { el.style.opacity = '0'; }, 2600);
  }

  function copyFallback(url) {
    copyText(url).then(function (ok) {
      notify(ok ? '링크를 복사했어요' : '링크가 길어서 복사하지 못했어요. 주소창의 링크를 복사해 주세요.');
    });
  }

  /* ───────── 이미지 주소 정리 (https 절대 주소 · PNG/JPG만) ───────── */
  function resolveImage(imageUrl) {
    var u = String(imageUrl || '');
    if (u && u.charAt(0) === '/') {
      u = location.protocol + '//' + location.host + u;
    }
    if (!/^https:\/\//i.test(u)) { return DEFAULT_IMAGE; }
    if (!/\.(png|jpe?g)(\?|#|$)/i.test(u)) { return DEFAULT_IMAGE; }
    return u;
  }

  function resolveUrl(url) {
    var u = String(url || '');
    if (/^https?:\/\//i.test(u)) { return u; }
    try { return new URL(u, location.href).href; } catch (e) { return location.href; }
  }

  /* ───────── 공개 함수 ───────── */
  window.ssKakaoShare = function (opts) {
    var o = opts || {};
    var url = resolveUrl(o.url);
    var title = String(o.title || document.title || '수수수 웹툴');
    var description = String(o.description || '');
    var buttonTitle = String(o.buttonTitle || '보러 가기');
    var imageUrl = resolveImage(o.imageUrl);

    function track() {
      if (typeof window.sstrack === 'function') {
        try { window.sstrack('share', { button: 'kakao' }); } catch (e) {}
      }
    }

    loadSdk().then(function (ok) {
      if (!ok || !initSdk() || !window.Kakao.Share || !window.Kakao.Share.sendDefault) {
        copyFallback(url);
        return;
      }
      try {
        window.Kakao.Share.sendDefault({
          objectType: 'feed',
          content: {
            title: title,
            description: description,
            imageUrl: imageUrl,
            link: { mobileWebUrl: url, webUrl: url }
          },
          buttons: [
            { title: buttonTitle, link: { mobileWebUrl: url, webUrl: url } }
          ]
        });
        track();
      } catch (e) {
        copyFallback(url);
      }
    });
  };
})();
