/* ============================================================
   مِفتاح مكنون — محرّك الصفحات الذهبية (قالب مشترك)
   ES5 خالص. يقرأ MK_CFG من config.js وMK_INIT/MK_SEND من engine.js.

   دورة الدخول: كاش تلقائي بعدّاد → فحص GoldHEN → عدّاد ٥ ثوانٍ
   → تشغيل → إشعار مكنون تلقائياً بعد النجاح.
   ============================================================ */
(function (window, document) {
  "use strict";

  var CFG = window.MK_CFG;
  var state = { isPS4: false, busy: false, done: false, hen: null, notified: false, autoLeft: 0 };
  var autoTimer = null, autoDone = false, cacheSettled = false, probeSettled = false;
  var AUTO_SECONDS = 5, AUTO_CARD = true;

  function $(id) { return document.getElementById(id); }
  function bar(html) { var b = $("mkBar"); if (b) { b.innerHTML = html; } }
  function pill(t, c) { return '<span class="pill' + (c ? " " + c : "") + '">' + t + "</span>"; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ============================================================
     ملء الشاشة — بوابة إلزامية
     المتصفح يرفض requestFullscreen() بلا ضغطة مستخدم، فنعرض بوابة
     كبيرة، وأول ضغطة تُنفّذ الملء ثم يبدأ العدّاد.
     ============================================================ */
  var gateOpen = false, gateDone = false;

  function fsEl() {
    return document.fullscreenElement || document.webkitFullscreenElement ||
      document.webkitCurrentFullScreenElement || null;
  }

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
    requestFs();
    tryAuto();
  }

  function wireGate() {
    var g = $("mkGate");
    if (g) { g.onclick = closeGate; } else { gateDone = true; }
    document.addEventListener("keydown", function (e) {
      if (!gateOpen) { return; }
      if (e && e.preventDefault) { e.preventDefault(); }
      closeGate();
    }, false);
  }

  function showRun() {
    var r = $("mkRun");
    if (r) { r.style.display = "block"; }
    if (document.body) { document.body.className = ""; }
  }

  function strip(show, text, pct, cls) {
    var box = $("mkCacheStrip");
    if (!box) { return; }
    box.style.display = show ? "block" : "none";
    if (cls) { box.className = "strip " + cls; }
    if (text) { var t = $("mkCacheText"); if (t) { t.innerHTML = text; } }
    if (pct !== null && pct !== undefined) {
      var f = $("mkCacheFill");
      if (f) { f.style.width = Math.max(0, Math.min(100, pct)) + "%"; }
    }
  }

  /* معاينة حالة التثبيت على الحاسوب: المتصفح لا يملك applicationCache،
     فيُظهر الأزرار فوراً. ?installing=1 يُبقي حالة التثبيت ظاهرة
     وذلك لرؤية الشكل كما يظهر على البلايستيشن عند أول زيارة. */
  function previewInstall() {
    var pct = 0;
    strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0);
    var iv = setInterval(function () {
      pct += 6;
      if (pct >= 62) { clearInterval(iv); return; }
      strip(true, "جارٍ تثبيت الحزمة… <b>" + pct + "%</b>", pct);
    }, 200);
  }

  function wireCache() {
    var app = window.applicationCache;
    if (!app || app.status === 1 || app.status === 4) { cacheSettled = true; showRun(); return; }

    strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0);
    app.addEventListener("progress", function (e) {
      var pct = e && e.total ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تثبيت الحزمة… <b>" + pct + "%</b>", pct);
    }, false);

    function settled(text, cls, pct) {
      if (text) { strip(true, text, pct, cls); setTimeout(function () { strip(false); }, 7000); }
      else { strip(false); }
      cacheSettled = true; showRun(); tryAuto();
    }
    app.addEventListener("cached", function () {
      settled('<span class="good">تم تثبيت الحزمة — تعمل الآن بلا إنترنت.</span>', "strip--done", 100);
    }, false);
    app.addEventListener("noupdate", function () { settled(null); }, false);
    app.addEventListener("updateready", function () {
      settled('<span class="good">حُدِّثت الحزمة — أعد فتح الصفحة لتطبيقها.</span>', "strip--done", 100);
    }, false);
    app.addEventListener("error", function () {
      settled('<span class="bad">تعذّر تثبيت الحزمة.</span> <a href="install.html">صفحة التثبيت</a>', "strip--bad", 0);
    }, false);
  }

  function probeHen() {
    if (!state.isPS4) { probeSettled = true; tryAuto(); return; }

    /* ٥٠٠ms فقط مع إلغاء صريح: لا نُعلّق المتصفح.
       مسارَان بالتوازي: XHR بمهلة، ووسم script يرى ردّ الخادم
       حتى لو منع CORS قراءة الرد. أيّهما أثبت الوجود كفى. */
    var done = false, hits = 0, xhr = null, el = null, timer = null;

    function finish(v) {
      if (done) { return; }
      if (v === true) { done = true; }
      else { hits++; if (hits < 2) { return; } done = true; }
      if (timer) { clearTimeout(timer); timer = null; }
      try { if (xhr) { xhr.onload = xhr.onerror = xhr.ontimeout = null; xhr.abort(); } } catch (e) { }
      try {
        if (el && el.parentNode) { el.onload = el.onerror = null; el.parentNode.removeChild(el); }
      } catch (e) { }
      state.hen = (v === true); probeSettled = true; renderStatus(); tryAuto();
    }

    timer = setTimeout(function () { finish(false); }, 500);

    try {
      xhr = new XMLHttpRequest();
      xhr.open("GET", "http://127.0.0.1:9090/?p=" + new Date().getTime(), true);
      xhr.timeout = 500;
      xhr.onload = function () { finish(true); };
      xhr.onerror = function () { finish(false); };
      xhr.ontimeout = function () { try { xhr.abort(); } catch (e) { } finish(false); };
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

  function autoRow(show, html) {
    var box = $("mkAuto");
    if (!box) { return; }
    box.style.display = show ? "block" : "none";
    if (html) { var t = $("mkAutoText"); if (t) { t.innerHTML = html; } }
  }

  function cancelCountdown(silent) {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    autoRow(false);
    if (!silent) { bar("أُلغي التشغيل التلقائي — اضغط الزر متى شئت."); }
  }

  function startCountdown() {
    if (state.busy) { return; }
    state.autoLeft = AUTO_SECONDS;
    autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + state.autoLeft + "</b> ثوانٍ");
    bar("جهازك <b>" + CFG.fw + "</b>. التشغيل التلقائي جاهز — ولا تلمس الصفحة بعد بدئه.");
    if (autoTimer) { clearInterval(autoTimer); }
    autoTimer = setInterval(function () {
      state.autoLeft--;
      if (state.autoLeft <= 0) {
        clearInterval(autoTimer); autoTimer = null; autoRow(false); runMain(true); return;
      }
      autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + state.autoLeft + "</b> ثوانٍ");
    }, 1000);
  }

  function tryAuto() {
    if (!cacheSettled || !probeSettled) { return; }
    if (!state.isPS4) { return; }

    if (state.hen === true) {
      if (autoDone) { return; }
      autoDone = true;
      /* لا نعيد التفعيل ولا نملأ الشاشة: رسالة واحدة فقط. */
      exitFs();
      bar('<span class="good">تم بالفعل تفعيل GoldHEN مسبقاً.</span> ' +
        "لا حاجة لإعادة التفعيل — وإن أردت، اضغط الزر.");
      var g = $("mkGoldhen"); if (g) { g.innerHTML = "إعادة التفعيل"; }
      return;
    }

    if (!gateDone) { openGate(); return; }
    if (autoDone) { return; }
    autoDone = true;
    startCountdown();
  }

  /* ---------- الإشعار البصري ---------- */
  var TONES = [
    { ok: "تم التفعيل بنجاح", bye: "مع تحياتي" },
    { ok: "الجهاز مفتوح — طاب لعبك", bye: "بكل سرور" },
    { ok: "جاهز", bye: "مع أطيب التحيات" },
    { ok: "أُذِن للجهاز بالانفتاح", bye: "وتقبّل الله" },
    { ok: "تمّ — بلا عناء", bye: "في خدمتك" }
  ];
  var toastTimer = null;

  function setLine(root, cls, text) {
    var els = root.getElementsByClassName(cls);
    if (els.length) { els[0].innerHTML = text; }
  }

  /* بطاقة «جاهز» في المنتصف: تدمج التوقيع الذهبي ورسالة العودة للقائمة
     في بطاقة واحدة. تُغلق بالنقر، وتُخرجنا من ملء الشاشة عند ظهورها. */
  function showReady(text) {
    var r = $("mkReady");
    if (!r) { return; }
    var els = r.getElementsByClassName("ready__ok");
    if (els.length && text) { els[0].innerHTML = text; }
    r.className = "ready ready--in";
    exitFs();
  }

  function hideReady() {
    var r = $("mkReady");
    if (r) { r.className = "ready"; }
  }

  function announce(label) {
    showReady(pick(TONES).ok);
  }

  /* ---------- التشغيل ---------- */
  function busyOn(on) {
    var b = $("mkGoldhen");
    if (b) { b.className = on ? "item item--gold item--busy" : "item item--gold"; }
  }

  /* انتظار حقيقي حتى يصبح GoldHEN متاحاً على المنفذ 9090، لا مجرد مؤقت:
     سلاسل 7—14 تأخذ أوقاتاً مختلفة بحسب الإصدار والسلسلة. */
  function waitForHen(cb, n) {
    if (n > 30 || !state.isPS4) { cb(false); return; }
    var s = document.createElement("script");
    var t = setTimeout(function () {
      s.onload = s.onerror = null;
      waitForHen(cb, n + 1);
    }, 1000);
    s.onload = function () { clearTimeout(t); cb(true); };
    s.onerror = function () { clearTimeout(t); waitForHen(cb, n + 1); };
    s.src = "http://127.0.0.1:9090/?mk=" + n;
    document.head.appendChild(s);
  }

  function done(isCard) {
    state.busy = false;
    if (isCard) {
      bar('<span class="good">أُرسلت بطاقة مكنون.</span> إشعار النظام يظهر الآن.');
      announce("بطاقة مكنون");
      return;
    }
    state.done = true; state.hen = true; busyOn(false);
    bar('<span class="good">نجحت السلسلة.</span> أُرسل GoldHEN إلى النواة — انتظر ثوانٍ.');
    setTimeout(function () {
      waitForHen(function (ok) {
        if (AUTO_CARD && !state.notified) {
          state.notified = true;
          bar('<span class="good">تم التفعيل.</span> ' +
              (ok ? "أُرسل إشعار مكنون…" : "أُرسل الإشعار بعد مهلة التأكّد…"));
          runCard(true);
        } else {
          bar('<span class="good">تم التفعيل.</span> الجهاز مفتوح — يمكنك الآن تشغيل ألعابك.');
          announce(CFG.label);
        }
      }, 0);
    }, 4200);
  }

  function failed(isCard) {
    state.busy = false;
    if (isCard) {
      bar('<span class="good">GoldHEN يعمل.</span> <span class="bad">تعذّر إرسال البطاقة.</span>');
      announce(CFG.label);
      return;
    }
    busyOn(false);
    if (window.MK_NOTE) {
      bar('<span class="bad">' + window.MK_NOTE + '</span>');
      window.MK_NOTE = "";
    } else {
      bar('<span class="bad">تعذّرت السلسلة.</span> أعد تشغيل البلايستيشن ثم جرّب — لا تكرّر الضغط الآن.');
    }
  }

  function send(file, label, isCard) {
    if (state.busy) { bar("المحرّك يعمل بالفعل — انتظر حتى ينتهي."); return; }
    if (!state.isPS4) {
      bar('<span class="good">وضع المعاينة.</span> الاستغلال يعمل على البلايستيشن فقط.');
      return;
    }
    if (typeof window.MK_SEND !== "function") {
      bar('<span class="bad">لم يُحمَّل محرّك الإصدار.</span> تأكّد من engine.js.');
      return;
    }
    state.busy = true;
    busyOn(true);
    bar("أشغّل <b>" + label + "</b>… <span class=\"log\">لا تلمس الصفحة.</span>");
    try {
      window.MK_SEND(file, label, function (ok) { if (ok) { done(isCard); } else { failed(isCard); } });
    } catch (e) {
      failed(isCard);
    }
  }

  function runMain(automatic) {
    if (autoTimer) { cancelCountdown(true); }
    if (automatic) { bar("أشغّل GoldHEN تلقائياً… <span class=\"log\">لا تلمس الصفحة.</span>"); }
    send(CFG.file, CFG.label, false);
  }

  function runCard(automatic) {
    if (!automatic) { cancelCountdown(true); }
    send(pick(CFG.cards), "بطاقة مكنون", true);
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
    box.innerHTML = pill(CFG.fw) + c + h +
      (state.busy ? pill("المحرّك: يعمل", "pill--on") : pill("المحرّك: خامل"));
  }

  function boot() {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    state.isPS4 = m !== null;

    var g = $("mkGoldhen"); if (g) { g.onclick = function () { runMain(false); }; }
    var c = $("mkCard"); if (c) { c.onclick = function () { runCard(false); }; }
    var x = $("mkAutoCancel"); if (x) { x.onclick = function () { cancelCountdown(false); }; }
    var at = $("mkAutoText");
    if (at) { at.onclick = function () { cancelCountdown(true); runMain(false); }; }
    var rd = $("mkReady");
    if (rd) { rd.onclick = hideReady; }

    if (!state.isPS4) { gateDone = true; }
    wireGate();

    var hint = $("mkFsHint");
    if (hint) { hint.onclick = function (e) { if (e && e.preventDefault) { e.preventDefault(); } requestFs(); }; }

    /* محاولة مبكّرة: قد يقبلها المتصفح فيمتلئ فوراً بلا بوابة. */
    requestFs();

    renderStatus();
    setInterval(renderStatus, 1500);
    if (/[?&]toast=/.test(window.location.search || "")) {
      setTimeout(function () { announce(CFG.label); }, 400);
    }

    if (typeof window.MK_INIT === "function") {
      try { window.MK_INIT(function () { }); } catch (e) { }
    }

    if (/[?&]installing=/.test(window.location.search || "")) {
      previewInstall();
      return;
    }

    wireCache();
    probeHen();
    setTimeout(function () { cacheSettled = true; probeSettled = true; showRun(); tryAuto(); }, 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
