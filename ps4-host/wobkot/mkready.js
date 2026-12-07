/* مِفتاح مكنون — بوابة تشغيل محرّك wobkot (PS4 9.00 – 14.02) بهوية مكنون الذهبية.
   ES5 خالص، بلا أي لمس لنواة المحرّك ولا لخوارزمية الاستغلال.

   التجربة الموحّدة (نفس فلسفة 505/672/g2all):
     1) بوابة كاش صارمة: لا شيء يُشغَّل قبل استقرار AppCache (IDLE).
        وفي الانتظار توقّف هادئ — لا ثغرة ولا عدّاد.
     2) عند الجاهزية (أو في وضع الأونلاين): بوابة دخول بسيطة فيها الشعار
        وزرّ واحد [ابدأ الدخول والتفعيل].
     3) الضغط: ملء الشاشة + واجهة ذهبية صافية + شريط عدّاد سفلي 3… 2… 1.
     4) عند الصفر: يُحمَّل src/main.js (نقطة دخول wobkot) — مرة واحدة فقط.
     5) خطاف النجاح window.mkReady (يناديه src/kernel.js بعد post_jailbreak):
        يُخرج من ملء الشاشة ويعرض البطاقة الذهبية. إشعار notify-v*.bin
        يُحقن داخل الذاكرة من المحرّك نفسه (src/ps4/impl.js)؛ وBinLoader
        هنا احتياط فقط إن لم يصل إشعار المحرّك. */
(function (window, document) {
  "use strict";

  var AUTO_SECONDS = 3;

  var app = window.applicationCache || null;
  var html = document.documentElement;
  var ua = navigator.userAgent || "";
  var mFw = ua.match(/PlayStation 4[ \/]([\d.]+)/i);
  var fw = mFw ? parseFloat(mFw[1]) : 0;
  var isPS4 = mFw !== null;

  var state = {
    settled: false, gateOpen: false, gateDone: false,
    booted: false, counting: false, autoLeft: 0
  };
  var autoTimer = null;
  var hadCache = app ? app.status !== 0 : false;
  var notified = false;

  /* ---------- عناصر ومساعدات ---------- */
  function $(id) { return document.getElementById(id); }
  function msgEl() { return $("msgs"); }
  function show(t) { var e = msgEl(); if (e) { e.innerHTML = t; } }
  function bar(h) { var b = $("mkBar"); if (b) { b.innerHTML = h; } }
  function pill(t, c) { return '<span class="pill' + (c ? " " + c : "") + '">' + t + "</span>"; }

  function strip(on, text, pct, cls) {
    var box = $("mkCacheStrip");
    if (!box) { return; }
    box.style.display = on ? "block" : "none";
    if (cls) { box.className = "strip " + cls; }
    if (text) { var t = $("mkCacheText"); if (t) { t.innerHTML = text; } }
    if (pct !== null && pct !== undefined) {
      var f = $("mkCacheFill");
      if (f) { f.style.width = Math.max(0, Math.min(100, pct)) + "%"; }
    }
  }

  /* ---------- ملء الشاشة ---------- */
  function requestFs() {
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (!fn) { return; }
    try { fn.call(el); } catch (e) { }
  }
  function exitFs() {
    var fn = document.exitFullscreen || document.webkitExitFullscreen ||
      document.webkitCancelFullScreen || document.mozCancelFullScreen;
    if (!fn) { return; }
    try { fn.call(document); } catch (e) { }
  }
  window.mkExitFs = exitFs;

  /* ---------- العدّاد الذهبي السفلي ---------- */
  function cdRow(on) { var b = $("mkAuto"); if (b) { b.style.display = on ? "block" : "none"; } }
  function cdPaint(n) {
    var num = $("mkCount"); if (num) { num.innerHTML = n; }
    var fill = $("mkCountFill");
    if (fill) { fill.style.width = (100 * (AUTO_SECONDS - n) / AUTO_SECONDS) + "%"; }
  }

  /* ---------- بوابة الدخول ---------- */
  function openGate() {
    if (state.gateOpen || state.gateDone) { return; }
    var g = $("mkGate");
    if (!g) { state.gateDone = true; startCountdown(); return; }
    state.gateOpen = true;
    g.className = "gate gate--in";
    show("الحزمة جاهزة — اضغط «ابدأ الدخول والتفعيل».");
  }

  function enter() {
    if (state.gateDone) { return; }
    var g = $("mkGate");
    if (g) { g.className = "gate"; }
    state.gateOpen = false;
    state.gateDone = true;
    requestFs();          /* ضغطة المستخدم تُتيح الملء */
    startCountdown();
  }

  function wireGate() {
    var b = $("mkEnter");
    if (b) { b.onclick = function (e) { if (e && e.preventDefault) { e.preventDefault(); } enter(); }; }
    var g = $("mkGate");
    if (g) { g.onclick = enter; }   /* كامل البوابة قابلة للنقر كاحتياط */
    document.addEventListener("keydown", function (e) {
      if (!state.gateOpen) { return; }
      if (e && e.preventDefault) { e.preventDefault(); }
      enter();
    }, false);
  }

  /* ---------- العدّاد: 3… 2… 1 ← إقلاع المحرّك ---------- */
  function startCountdown() {
    if (state.counting || state.booted) { return; }
    state.counting = true;
    state.autoLeft = AUTO_SECONDS;
    cdRow(true);
    cdPaint(state.autoLeft);
    bar("جهازك <b>" + (isPS4 ? fw : "PS4") + "</b> — لا تلمس الصفحة بعد بدء العدّ.");
    if (autoTimer) { clearInterval(autoTimer); }
    autoTimer = setInterval(function () {
      state.autoLeft--;
      if (state.autoLeft <= 0) {
        clearInterval(autoTimer); autoTimer = null;
        cdPaint(0);
        loadEngine();
        return;
      }
      cdPaint(state.autoLeft);
    }, 1000);
  }

  function loadEngine() {
    if (state.booted) { return; }
    state.booted = true;
    bar('الحزمة جاهزة — جارٍ تشغيل محرّك wobkot… <span class="log">لا تلمس الصفحة.</span>');
    show('<span class="good">بدأ التفعيل — انتظر بطاقة التوقيع.</span>');
    var s = document.createElement("script");
    s.src = "src/main.js";
    s.onerror = function () {
      cdRow(false);
      var r = $("mkRun"); if (r) { r.style.display = "block"; }
      bar('<span class="bad">تعذّر تحميل محرّك wobkot — امسح بيانات المتصفح وأعد تثبيت الحزمة.</span>');
      show("تعذّر التحميل.");
    };
    document.head.appendChild(s);
  }

  function wireRun() {
    var b = $("mkGoldhen");
    if (b) {
      b.onclick = function () {
        state.booted = false; cdRow(false);
        var r = $("mkRun"); if (r) { r.style.display = "none"; }
        loadEngine();
      };
    }
    var hint = $("mkFsHint");
    if (hint) {
      hint.onclick = function (e) { if (e && e.preventDefault) { e.preventDefault(); } requestFs(); };
    }
  }

  /* ---------- بوابة الكاش ---------- */
  function offlineOrCached() { return hadCache || (app && app.status !== 0); }

  function settle() {
    if (state.settled) { return; }
    state.settled = true;
    openGate();
  }

  function onError() {
    /* متصفح PS4 يُطلق error عند فصل السلك مع كاش مثبّت — وهذا نجاح أوفلاين. */
    if (offlineOrCached()) {
      strip(true, '<span class="good">تأكيد وضع الأوفلاين التام — الحزمة مثبّتة على الجهاز.</span>', 100, "strip--done");
      settle();
      return;
    }
    /* فشل بلا كاش سابق: نسمح بالمتابعة أونلاين. */
    strip(true, '<span class="bad">تعذّر تثبيت الحزمة — يمكنك المتابعة أونلاين.</span>', 0, "strip--bad");
    settle();
  }

  function wireCache(a) {
    a.addEventListener("progress", function (e) {
      var pct = e && e.total ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تنزيل الحزمة… <b>" + pct + "%</b>", pct);
    }, false);
    a.addEventListener("cached", function () {
      strip(true, "تم تثبيت الكاش بنجاح — أغلق المتصفح وأعد فتحه.", 100, "strip--done");
    }, false);
    a.addEventListener("updateready", function () {
      strip(true, "تم تحديث الكاش — أغلق المتصفح وأعد فتحه.", 100, "strip--done");
    }, false);
    a.addEventListener("noupdate", function () {
      if (a.status === 1) {
        strip(true, '<span class="good">الكاش مستقرّ — الحزمة مثبّتة.</span>', 100, "strip--done");
        settle();
      }
    }, false);
    a.addEventListener("error", onError, false);
  }

  function cacheGate() {
    var hasManifest = html && html.getAttribute && html.getAttribute("manifest");
    if (!app || !hasManifest) { settle(); return; }
    hadCache = app.status !== 0;
    wireCache(app);
    var st = app.status;
    if (st === 1) {
      strip(true, '<span class="good">الكاش مستقرّ — الحزمة مثبّتة.</span>', 100, "strip--done");
      settle();
      return;
    }
    if (st === 0) { strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0); }
    else if (st === 2) { strip(true, "يتحقّق من الحزمة…", 0); }
    else if (st === 3) { strip(true, "جارٍ تنزيل الحزمة…", 0); }
    else if (st === 4) { strip(true, "تم تحديث الكاش — أغلق المتصفح وأعد فتحه.", 100, "strip--done"); }
    else if (st === 5) { strip(true, "الحزمة قديمة — أغلق المتصفح وأعد فتحه.", 100, "strip--bad"); }
  }

  /* ---------- الإشعار الاحتياطي عبر BinLoader (9020/9090) ---------- */
  var PORTS = [9090, 9020];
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

  function retryN(n) {
    if (notified || n >= 8) { return; }
    setTimeout(function () { sendNotify(n); }, 1800);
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
      if (r.status && r.status !== 200) { retryN(n + 1); return; }
      postBin(r.response, port, function (ok) {
        if (ok) { notified = true; show("تم تفعيل GoldHEN — وصل إشعار مكنون &#9819;"); return; }
        retryN(n + 1);
      });
    };
    r.onerror = function () { retryN(n + 1); };
    r.send();
  }

  /* ---------- خطاف النجاح ---------- */
  function showCard() {
    var e = $("mkReady");
    if (e) { e.className = "ready ready--in"; }
    cdRow(false);
    exitFs();
  }

  window.mkReady = function () {
    if (html && html.setAttribute) { html.setAttribute("data-mk-ready", "1"); }
    showCard();
    /* المحرّك يحقن notify-v*.bin داخل الذاكرة ويضبط mkNotifyDone،
       فلا نكرّر الإشعار عبر BinLoader إلا إن فشل مسار المحرّك. */
    if (!window.mkNotifyDone && !notified) {
      setTimeout(function () { sendNotify(0); }, 1500);
    }
  };

  /* ---------- شارات الحالة ---------- */
  function renderStatus() {
    var box = $("mkStatus");
    if (!box) { return; }
    var fwTxt = isPS4 ? ("الإصدار: " + fw) : "معاينة";
    var c = !app ? pill("الكاش: غير مدعوم", "pill--warn")
      : app.status === 0 ? pill("الكاش: غير مثبّت", "pill--warn")
        : app.status === 2 ? pill("الكاش: يتحقّق", "pill--on")
          : app.status === 3 ? pill("الكاش: يُنزّل", "pill--on")
            : app.status === 4 ? pill("الكاش: تحديث جاهز", "pill--warn")
              : app.status === 5 ? pill("الكاش: قديم", "pill--warn")
                : pill("الكاش: مثبّت", "pill--ok");
    box.innerHTML = pill(fwTxt) + c;
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    if (!window.msgs) { var el = msgEl(); if (el) { window.msgs = el; } }
    renderStatus();
    setInterval(renderStatus, 1500);
    wireGate();
    wireRun();
    cacheGate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
