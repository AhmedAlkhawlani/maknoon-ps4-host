/* مِفتاح مكنون — بوابة تشغيل محرّك wobkot (PS4 9.00 – 14.02).
   ES5 خالص، بلا أي لمس لنواة المحرّك.

   مسؤوليتان فقط:
   1) بوابة AppCache: لا تُحمِّل src/main.js قبل استقرار الحزمة (IDLE)،
      ومعالجتها لحدث error كوضع أوفلاين مؤكَّد إن كان الكاش مثبّتاً سابقاً.
   2) خطاف النجاح window.mkReady: يناديه src/kernel.js بعد post_jailbreak()
      مباشرةً — فيُرسل إشعار notify-v*.bin بالبصمة الذهبية عبر BinLoader
      ويعرض بطاقة التوقيع الذهبية في منتصف الشاشة. */
(function () {
  "use strict";

  var app = window.applicationCache || null;
  var hadCache = app ? app.status !== 0 : false;
  var domReady = false;
  var wantBoot = false;
  var started = false;
  var notified = false;

  function msgEl() { return document.getElementById("msgs"); }

  function show(text) {
    var el = msgEl();
    if (el) { el.innerHTML = text; }
  }

  function showCard() {
    var e = document.getElementById("mkReady");
    if (e) { e.style.display = "block"; }
  }

  /* ------------------------------------------------------------------ *
   * إشعار البصمة الذهبية: نُرسل أحد notify-v*.bin إلى BinLoader الخاص
   * بـ GoldHEN (9020 ثم 9090). نُعيد المحاولة إن لم يستجب المنفذ بعد،
   * لأن خادم BinLoader يحتاج لحظةً ليقف بعد تحميل البصمة.
   * ------------------------------------------------------------------ */
  var PORTS = [9020, 9090];
  var CARDS = [
    "../payloads/notify/notify-v1.bin",
    "../payloads/notify/notify-v2.bin",
    "../payloads/notify/notify-v3.bin",
    "../payloads/notify/notify-v4.bin",
    "../payloads/notify/notify-v5.bin"
  ];

  function postBin(buf, port, cb) {
    var x = new XMLHttpRequest();
    var done = false;
    function fin(ok) { if (done) { return; } done = true; cb(ok); }
    try {
      x.open("POST", "http://127.0.0.1:" + port + "/", true);
      x.setRequestHeader("Content-Type", "text/plain;charset=x-user-defined");
      x.onload = function () { fin(true); };
      x.onerror = function () { fin(false); };
      x.send(buf);
    } catch (e) { fin(false); return; }
    setTimeout(function () { fin(false); }, 2500);
  }

  function retry(n) {
    if (notified || n >= 6) { return; }
    setTimeout(function () { sendNotify(n); }, 1500);
  }

  function sendNotify(n) {
    if (notified) { return; }
    n = n || 0;
    var port = PORTS[n % PORTS.length];
    var file = CARDS[Math.floor(Math.random() * CARDS.length)];
    var r = new XMLHttpRequest();
    r.responseType = "arraybuffer";
    r.open("GET", file, true);
    r.onload = function () {
      if (r.status && r.status !== 200) { retry(n + 1); return; }
      postBin(r.response, port, function (ok) {
        if (ok) {
          notified = true;
          show("تم تفعيل GoldHEN — وصل إشعار مكنون &#9819;");
          return;
        }
        retry(n + 1);
      });
    };
    r.onerror = function () { retry(n + 1); };
    r.send();
  }

  /* خطاف النجاح — يناديه kernel.js بعد post_jailbreak(). */
  window.mkReady = function () {
    var html = document.documentElement;
    if (html && html.setAttribute) { html.setAttribute("data-mk-ready", "1"); }
    showCard();
    if (!notified) { setTimeout(function () { sendNotify(0); }, 1500); }
  };

  /* ------------------------------------------------------------------ *
   * تشغيل المحرّك: نُحمِّل src/main.js (نقطة دخول wobkot) مرة واحدة فقط.
   * ------------------------------------------------------------------ */
  function loadEngine() {
    if (started) { return; }
    started = true;
    show('<span class="good">الحزمة جاهزة — جارٍ تشغيل محرّك wobkot…</span>');
    var s = document.createElement("script");
    s.src = "src/main.js";
    s.onerror = function () {
      show("تعذّر تحميل محرّك wobkot — امسح بيانات المتصفح وأعد تثبيت الحزمة…");
    };
    document.head.appendChild(s);
  }

  function maybeBoot() { if (domReady && wantBoot) { loadEngine(); } }

  function boot() { wantBoot = true; maybeBoot(); }

  function offlineOrCached() { return hadCache || (app && app.status !== 0); }

  function onError() {
    /* متصفح PS4 يُطلق error عند فصل السلك مع كاش مثبّت — وهذا نجاح أوفلاين. */
    if (offlineOrCached()) {
      show('<span class="good">تأكيد وضع الأوفلاين التام — الحزمة مثبّتة على الجهاز.</span>');
      boot();
      return;
    }
    show("تعذّر تثبيت الحزمة — امسح بيانات المتصفح وأعد فتحه…");
  }

  if (app) {
    app.addEventListener("noupdate", function () {
      if (app.status === 1) { boot(); }
    }, false);
    app.addEventListener("cached", function () {
      show("تم تثبيت الكاش بنجاح — أغلق المتصفح وأعد فتحه");
    }, false);
    app.addEventListener("updateready", function () {
      show("تم تحديث الكاش — أغلق المتصفح وأعد فتحه");
    }, false);
    app.addEventListener("error", onError, false);
  }

  document.addEventListener("DOMContentLoaded", function () {
    domReady = true;
    if (!app) { boot(); return; }
    var st = app.status;
    if (st === 1) { boot(); }
    else if (st === 0) { show("جارٍ تثبيت الحزمة…"); }
    else if (st === 2) { show("يتحقّق من الحزمة…"); }
    else if (st === 3) { show("جارٍ تنزيل الحزمة…"); }
    else if (st === 4) { show("تم تحديث الكاش — أغلق المتصفح وأعد فتحه"); }
    else if (st === 5) { show("الحزمة قديمة — أغلق المتصفح وأعد فتحه لتثبيت نسخة جديدة."); }
    maybeBoot();
  }, false);
})();
