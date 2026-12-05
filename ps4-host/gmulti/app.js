/* ============================================================
   مِفتاح مكنون — gmulti: التفعيل التلقائي الذكي الشامل
   5.05 · 6.72 · 7.00 – 14.02 — شاشة تلقائية بلا أزرار، بتصميم مكنون الذهبي.
   ES5 خالص: بلا let/const، بلا arrow، بلا Promise، بلا قوالب نصية.

   الترتيب:
     ١. كاش واحد يُثبَّت تلقائياً (شريط نسبة).
     ٢. فحص سريع (٥٠٠ms) هل GoldHEN يعمل مسبقاً.
        إن كان يعمل: لا ملء شاشة، لا عدّاد، رسالة واحدة فقط.
     ٣. بوابة ملء الشاشة: «اضغط □ أو أي زر للمتابعة».
     ٤. عدّاد ٥ ثوانٍ ✓ قابل للإلغاء. الإلغاء يُظهر الزر اليدوي وحده.
     ٥. تُحقن السلسلة المناسبة، ثم يُنتظر GoldHEN على 9090.
     ٦. بطاقة «جاهز» في المنتصف + إشعار النظام + خروج من ملء الشاشة.
   ============================================================ */
(function (window, document) {
  "use strict";

  var CFG = window.MK_CFG;
  var state = { isPS4: false, fw: null, hen: null, started: false, busy: false };
  var cacheSettled = false, probeSettled = false;
  var gateOpen = false, gateDone = false, countStarted = false;
  var autoTimer = null, autoLeft = 0;
  var AUTO_SECONDS = 5;

  function $(id) { return document.getElementById(id); }

  function msg(html) {
    var m = $("mkMsgs");
    if (m) { m.innerHTML = html; }
  }

  function pill(t, c) {
    return '<span class="pill' + (c ? " " + c : "") + '">' + t + "</span>";
  }

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ============================================================
     ملء الشاشة — البوابة
     المتصفح يرفض requestFullscreen() بلا ضغطة مستخدم، فنعرض بوابة
     كبيرة، وأول ضغطة (أي زر على اليد أو نقرة) تُنفّذ الملء.
     ============================================================ */
  function fsEl() {
    return document.fullscreenElement || document.webkitFullscreenElement ||
      document.webkitCurrentFullScreenElement || null;
  }

  function requestFs() {
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (!fn) { return; }
    try { fn.call(el); } catch (e) { /* رفض المتصفح — نبقى على مقاس الشاشة */ }
  }

  function exitFs() {
    var fn = document.exitFullscreen || document.webkitExitFullscreen ||
      document.webkitCancelFullScreen || document.mozCancelFullScreen;
    if (!fn) { return; }
    try { fn.call(document); } catch (e) { }
  }

  function openGate() {
    if (gateOpen || gateDone) { return; }
    var g = $("mkGate");
    if (!g) { gateDone = true; return; }
    gateOpen = true;
    g.className = "gate gate--in";
  }

  function closeGate() {
    var g = $("mkGate");
    if (g) { g.className = "gate"; }
    gateOpen = false;
    gateDone = true;
    requestFs();          /* داخل معالج الضغطة: مسموح */
    decide();
  }

  function wireGate() {
    var g = $("mkGate");
    if (!g) { gateDone = true; return; }
    g.onclick = closeGate;
    document.addEventListener("keydown", function (e) {
      if (!gateOpen) { return; }
      if (e && e.preventDefault) { e.preventDefault(); }
      closeGate();
    }, false);
  }

  /* ============================================================
     بطاقة «جاهز» في المنتصف — تدمج التوقيع ورسالة العودة للقائمة
     ============================================================ */
  var TONES = [
    "تم التفعيل بنجاح",
    "الجهاز مفتوح — طاب لعبك",
    "جاهز",
    "أُذِن للجهاز بالانفتاح",
    "تمّ — بلا عناء"
  ];

  function showReady(text) {
    var r = $("mkReady");
    if (!r) { return; }
    var els = r.getElementsByClassName("ready__ok");
    if (els.length && text) { els[0].innerHTML = text; }
    r.className = "ready ready--in";
    exitFs();             /* بعد النجاح نُصغّر ملء الشاشة كما طُلب */
  }

  function hideReady() {
    var r = $("mkReady");
    if (r) { r.className = "ready"; }
  }

  function announce() { showReady(pick(TONES)); }

  /* ============================================================
     ١) الكاش
     ============================================================ */
  function strip(show, text, pct, cls) {
    var b = $("mkCacheStrip");
    if (!b) { return; }
    b.style.display = show ? "block" : "none";
    if (cls) { b.className = "strip " + cls; }
    if (text) { var t = $("mkCacheText"); if (t) { t.innerHTML = text; } }
    if (pct !== null && pct !== undefined) {
      var f = $("mkCacheFill");
      if (f) { f.style.width = Math.max(0, Math.min(100, pct)) + "%"; }
    }
  }

  function showRun() {
    if (document.body) { document.body.className = ""; }
  }

  function wireCache() {
    var app = window.applicationCache;
    if (!app || app.status === 1 || app.status === 4) {
      cacheSettled = true; showRun(); decide(); return;
    }

    strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0);
    app.addEventListener("progress", function (e) {
      var pct = e && e.total ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تثبيت الحزمة… <b>" + pct + "%</b>", pct);
    }, false);

    function settle(text, cls, pct) {
      if (text) { strip(true, text, pct, cls); setTimeout(function () { strip(false); }, 7000); }
      else { strip(false); }
      cacheSettled = true; showRun(); decide();
    }
    app.addEventListener("cached", function () {
      settle('<span class="good">تم تثبيت الحزمة — تعمل الآن بلا إنترنت.</span>', "strip--done", 100);
    }, false);
    app.addEventListener("noupdate", function () { settle(null); }, false);
    app.addEventListener("updateready", function () {
      settle('<span class="good">حُدِّثت الحزمة — أعد فتح الصفحة لتطبيقها.</span>', "strip--done", 100);
    }, false);
    app.addEventListener("error", function () {
      settle('<span class="bad">تعذّر تثبيت الحزمة.</span> <a href="install.html">صفحة التثبيت</a>', "strip--bad", 0);
    }, false);
  }

  /* ============================================================
     ٢) فحص GoldHEN — ٥٠٠ms وإلغاء صريح، لا تعليق للمتصفح
     مسارَان بالتوازي: XHR بمهلة وإلغاء، ووسم script يرى ردّ
     الخادم حتى لو منع CORS قراءته. أيّهما أثبت الوجود كفى.
     ============================================================ */
  function probeHen() {
    if (!state.isPS4) { probeSettled = true; decide(); return; }

    var done = false, hits = 0, xhr = null, el = null, timer = null;

    function finish(v) {
      if (done) { return; }
      if (v === true) { done = true; }
      else {
        hits++;
        if (hits < 2) { return; }
        done = true;
      }
      if (timer) { clearTimeout(timer); timer = null; }
      try {
        if (xhr) { xhr.onload = xhr.onerror = xhr.ontimeout = null; xhr.abort(); }
      } catch (e) { }
      try {
        if (el && el.parentNode) {
          el.onload = el.onerror = null;
          el.parentNode.removeChild(el);
        }
      } catch (e) { }
      state.hen = (v === true);
      probeSettled = true;
      renderStatus();
      decide();
    }

    timer = setTimeout(function () { finish(false); }, 500);

    try {
      xhr = new XMLHttpRequest();
      xhr.open("GET", "http://127.0.0.1:9090/?p=" + new Date().getTime(), true);
      xhr.timeout = 500;
      xhr.onload = function () { finish(true); };
      xhr.onerror = function () { finish(false); };
      xhr.ontimeout = function () {
        try { xhr.abort(); } catch (e) { }
        finish(false);
      };
      xhr.send();
    } catch (e) { finish(false); }

    try {
      el = document.createElement("script");
      el.onload = function () { finish(true); };
      el.onerror = function () { finish(false); };
      el.src = "http://127.0.0.1:9090/?s=" + new Date().getTime();
      document.head.appendChild(el);
    } catch (e) { finish(false); }
  }

  /* ============================================================
     ٤) انتظار جاهزية GoldHEN بعد حقن السلسلة
     ============================================================ */
  function waitForHen(cb, n) {
    if (n > 30 || !state.isPS4) { cb(false); return; }
    var s = document.createElement("script");
    var t = setTimeout(function () {
      s.onload = s.onerror = null;
      waitForHen(cb, n + 1);
    }, 1000);
    s.onload = function () { clearTimeout(t); cb(true); };
    s.onerror = function () { clearTimeout(t); waitForHen(cb, n + 1); };
    s.src = "http://127.0.0.1:9090/?wait=" + n;
    document.head.appendChild(s);
  }

  /* ============================================================
     ٥) العدّاد — ٥ ثوانٍ، والإلغاء يكشف الزر اليدوي وحده
     ============================================================ */
  function autoRow(show, html) {
    var box = $("mkAuto");
    if (!box) { return; }
    box.style.display = show ? "block" : "none";
    if (html) {
      var t = $("mkAutoText");
      if (t) { t.innerHTML = html; }
    }
  }

  function revealManual() {
    var r = $("mkRun");
    if (r) { r.style.display = "block"; }
  }

  function cancelCountdown(silent) {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    autoRow(false);
    revealManual();
    if (!silent) {
      msg("أُلغي التشغيل التلقائي — اضغط <b>GoldHEN</b> متى شئت.");
    }
  }

  function startCountdown() {
    if (state.busy) { return; }
    autoLeft = AUTO_SECONDS;
    autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + autoLeft + "</b> ثوانٍ");
    msg("جهازك <b>" + (state.fw || CFG.fw) + "</b>. التشغيل التلقائي جاهز — ولا تلمس الصفحة بعد بدئه.");
    if (autoTimer) { clearInterval(autoTimer); }
    autoTimer = setInterval(function () {
      autoLeft--;
      if (autoLeft <= 0) {
        clearInterval(autoTimer); autoTimer = null; autoRow(false);
        runMain(true);
        return;
      }
      autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + autoLeft + "</b> ثوانٍ");
    }, 1000);
  }

  /* ============================================================
     ٣) القرار — يُنتظر الكاش والفحص معاً
     ============================================================ */
  var decided = false;

  function decide() {
    if (!cacheSettled || !probeSettled) { return; }
    if (!state.isPS4) {
      msg("وضع المعاينة — السلاسل تعمل على البلايستيشن فقط.");
      return;
    }

    if (state.hen === true) {
      if (decided) { return; }
      decided = true;
      exitFs();
      msg('<span class="good">تم بالفعل تفعيل GoldHEN مسبقاً.</span> لا حاجة لإعادة التفعيل.');
      return;
    }

    if (!gateDone) { openGate(); return; }
    if (countStarted) { return; }
    countStarted = true;
    decided = true;
    startCountdown();
  }

  /* ============================================================
     ٦) التشغيل
     ============================================================ */
  function runMain(automatic) {
    if (autoTimer) { cancelCountdown(true); }
    if (state.started) { return; }
    state.started = true;
    state.busy = true;

    if (typeof window.MK_SEND !== "function") {
      msg('<span class="bad">لم يُحمَّل محرّك السلاسل.</span>');
      return;
    }

    msg("جارٍ تشغيل السلسلة… <span class=\"log\">لا تلمس الصفحة.</span>");

    window.MK_SEND("", CFG.label, function (ok) {
      state.busy = false;

      if (!ok) {
        if (window.MK_NOTE) {
          msg('<span class="bad">' + window.MK_NOTE + "</span>");
          window.MK_NOTE = "";
        } else {
          msg('<span class="bad">تعذّرت السلسلة.</span> أعد فتح الصفحة ثم جرّب مرة واحدة.');
        }
        revealManual();
        return;
      }

      msg("نُفّذت السلسلة — <span class=\"log\">في انتظار GoldHEN…</span>");

      waitForHen(function () {
        msg('<span class="good">تم تفعيل GoldHEN.</span>');
        announce();

        var file = pick(CFG.cards);
        window.MK_SEND(file, "بطاقة مكنون", function (sent) {
          msg('<span class="good">تم تفعيل GoldHEN.</span> ' +
            (sent ? "أُرسل إشعار مكنون إلى النظام."
                  : "البطاقة على الشاشة — تعذّر تأكيد إشعار النظام."));
          showReady();
        });
      }, 0);
    });
  }

  function renderStatus() {
    var box = $("mkStatus");
    if (!box) { return; }
    var app = window.applicationCache;
    var c = !app ? pill("الكاش: غير مدعوم", "pill--warn")
      : app.status === 0 ? pill("الكاش: غير مثبّت", "pill--warn")
        : app.status === 3 ? pill("الكاش: يُنزّل", "pill--on")
          : pill("الكاش: مثبّت", "pill--ok");
    var h = state.hen === true ? pill("GoldHEN: يعمل", "pill--ok")
      : state.hen === false ? pill("GoldHEN: لم يُكتشف") : "";
    box.innerHTML = pill(state.fw || CFG.fw) + c + h;
  }

  function boot() {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    state.isPS4 = m !== null;
    state.fw = m ? m[1] : null;   /* النص كما أبلغ به المتصفح: 9.00 لا 9 */
    if (!state.isPS4) { gateDone = true; }

    /* 6.72 له باب ذهبي مستقل. نوجّهه فوراً — قبل تثبيت الكاش وفحص 9090 —
       كي لا تُخلط أصول 672 في كاش gmulti، ولا يظهر عدّاد مضلّل. */
    if (state.isPS4 && parseFloat(state.fw) === 6.72) {
      msg('<span class="good">جهازك 6.72 — جارٍ التوجيه إلى صفحتك الذهبية المستقلة.</span>');
      renderStatus();
      if (window.location.replace) { window.location.replace("../672/index.html"); }
      else { window.location.href = "../672/index.html"; }
      return;
    }

    wireGate();

    var g = $("mkGoldhen");
    if (g) { g.onclick = function () { runMain(false); }; }
    var x = $("mkAutoCancel");
    if (x) { x.onclick = function () { cancelCountdown(false); }; }
    var at = $("mkAutoText");
    if (at) { at.onclick = function () { cancelCountdown(true); runMain(false); }; }
    var rd = $("mkReady");
    if (rd) { rd.onclick = hideReady; }

    renderStatus();

    if (/[?&]toast=/.test(window.location.search || "")) {
      setTimeout(function () { announce(); }, 400);
    }

    if (/[?&]installing=/.test(window.location.search || "")) {
      var pct = 0;
      strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0);
      var iv = setInterval(function () {
        pct += 6;
        if (pct >= 62) { clearInterval(iv); return; }
        strip(true, "جارٍ تثبيت الحزمة… <b>" + pct + "%</b>", pct);
      }, 200);
      return;
    }

    /* محاولة مبكّرة: قد يقبلها المتصفح فيمتلئ فوراً بلا بوابة. */
    requestFs();

    wireCache();
    probeHen();

    /* صمّام أمان: لا نترك المستخدم معلّقاً لو صمت المتصفح. */
    setTimeout(function () {
      cacheSettled = true;
      probeSettled = true;
      showRun();
      decide();
    }, 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
