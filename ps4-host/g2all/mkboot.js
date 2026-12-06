/* ============================================================
   مِفتاح مكنون — المضيف الشامل (g2all) · وحدة تحكّم ذهبية
   5.05 · 7.00 – 14.02 — هوية مكنون الكاملة على كل صفحات الإصدارات.

   ES5 خالص. تجمع:
     • هوية مكنون: بوابة ملء الشاشة، شريط الكاش، شارات الحالة،
       وعدّاد تلقائي — تماماً كفلسفة gmulti.
     • بوابة كاش صارمة: لا يبدأ أي استغلال قبل استقرار AppCache (IDLE).
     • تشغيل السلسلة حسب data-mk-fw (لا سلسلة تُحمَّل بغير إصدارها).

   في الأوفلاين مع كاش مثبّت: حدث error يعني تأكيد الأوفلاين، لا فشلاً.
   الرسائل تُكتب في #msgs (وهو المرجع العام msgs لسلاسل الإصدارات).
   ============================================================ */
(function (window, document) {
  "use strict";

  var html = document.documentElement;
  var key = html && html.getAttribute ? html.getAttribute("data-mk-fw") : "";
  var ua = navigator.userAgent || "";
  var mFw = ua.match(/PlayStation 4[ \/]([\d.]+)/i);
  var fw = mFw ? parseFloat(mFw[1]) : 0;
  var isPS4 = mFw !== null;

  var AUTO_SECONDS = 5;
  var app = window.applicationCache || null;

  var state = {
    gateOpen: false, gateDone: false, cacheSettled: false,
    booted: false, autoDone: false, autoLeft: 0
  };
  var autoTimer = null;
  var hadCache = false;
  var pending = "";

  /* ---------- عناصر ومساعدات ---------- */
  function $(id) { return document.getElementById(id); }
  function msgEl() { return $("msgs"); }
  function pill(t, c) { return '<span class="pill' + (c ? " " + c : "") + '">' + t + "</span>"; }

  function show(text) {
    pending = text;
    var el = msgEl();
    if (el) { el.innerHTML = text; pending = ""; }
  }
  function flush() {
    if (!pending) { return; }
    var el = msgEl();
    if (el) { el.innerHTML = pending; pending = ""; }
  }
  function bar(h) { var b = $("mkBar"); if (b) { b.innerHTML = h; } }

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

  function openGate() {
    if (state.gateOpen || state.gateDone) { return; }
    var g = $("mkGate");
    if (!g) { state.gateDone = true; return; }
    state.gateOpen = true;
    g.className = "gate gate--in";
  }
  function closeGate() {
    var g = $("mkGate");
    if (g) { g.className = "gate"; }
    state.gateOpen = false;
    state.gateDone = true;
    requestFs();
    tryAuto();
  }
  function wireGate() {
    var g = $("mkGate");
    if (g) { g.onclick = closeGate; } else { state.gateDone = true; }
    document.addEventListener("keydown", function (e) {
      if (!state.gateOpen) { return; }
      if (e && e.preventDefault) { e.preventDefault(); }
      closeGate();
    }, false);
  }

  function showRun() { var r = $("mkRun"); if (r) { r.style.display = "block"; } }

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

  /* ---------- العدّاد التلقائي ---------- */
  function autoRow(on, h) {
    var box = $("mkAuto");
    if (!box) { return; }
    box.style.display = on ? "block" : "none";
    if (h) { var t = $("mkAutoText"); if (t) { t.innerHTML = h; } }
  }
  function cancelCountdown(silent) {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    autoRow(false);
    state.autoDone = true;
    if (!silent) { bar("أُلغي التشغيل التلقائي — اضغط الزر متى شئت."); showRun(); }
  }
  function startCountdown() {
    state.autoLeft = AUTO_SECONDS;
    autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + state.autoLeft + "</b> ثوانٍ");
    bar("جهازك <b>" + fw + "</b>. التشغيل التلقائي جاهز — ولا تلمس الصفحة بعد بدئه.");
    if (autoTimer) { clearInterval(autoTimer); }
    autoTimer = setInterval(function () {
      state.autoLeft--;
      if (state.autoLeft <= 0) {
        clearInterval(autoTimer); autoTimer = null; autoRow(false);
        startEngine(false); return;
      }
      autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + state.autoLeft + "</b> ثوانٍ");
    }, 1000);
  }
  function tryAuto() {
    if (!state.cacheSettled) { return; }
    if (!isPS4) { return; }
    if (!state.gateDone) { openGate(); return; }
    if (state.autoDone || state.booted) { return; }
    state.autoDone = true;
    startCountdown();
  }

  /* ---------- سلاسل الإصدارات ---------- */
  function choose() {
    if (key === "505") { return { src: "505/exploit.js", type: "" }; }
    if (key === "700") { return { src: "700/alert.js", type: "module" }; }
    if (key === "900") { return { src: "900/alert.js", type: "module" }; }
    if (key === "css") { return { src: "css/main.js", type: "" }; }
    if (key === "slopkit") {
      if (fw === 11.5 || fw === 11.52) {
        return { src: "slopkit/chain_lapse.js", type: "module" };
      }
      return { src: "slopkit/jb.js", type: "module" };
    }
    return null;
  }

  function append() {
    if (state.booted) { return; }
    var c = choose();
    if (!c) { show("Unsupported Firmware"); return; }
    state.booted = true;
    var s = document.createElement("script");
    if (c.type) { s.type = c.type; }
    s.src = c.src;
    s.onerror = function () {
      show("Content not Found! - Clear Browser Data and Re-Install Cache ...");
    };
    if (key === "css") {
      s.onload = function () {
        setTimeout(function () {
          if (typeof window.doJb === "function") { window.doJb(); }
        }, 500);
      };
    }
    document.head.appendChild(s);
  }

  function startEngine(manual) {
    showRun();
    if (!state.cacheSettled) { bar("انتظر استقرار الكاش قبل التشغيل."); return; }
    if (manual) { bar("أشغّل <b>إصدار " + fw + "</b> يدوياً… <span class=\"log\">لا تلمس الصفحة.</span>"); }
    append();
  }

  /* ---------- بوابة الكاش ---------- */
  function offlineOrCached() { return hadCache || (app && app.status !== 0); }

  function cacheOk() {
    state.cacheSettled = true;
    showRun();
    strip(true, '<span class="good">الكاش مستقرّ — جاهز للتشغيل.</span>', 100, "strip--done");
    bar("تأكيد الكاش — الحزمة مثبّتة.");
    tryAuto();
  }

  function onError() {
    if (offlineOrCached()) {
      state.cacheSettled = true;
      showRun();
      strip(true, '<span class="good">تأكيد وضع الأوفلاين التام — الحزمة مثبّتة على الجهاز.</span>', 100, "strip--done");
      bar("تأكيد وضع الأوفلاين التام — التشغيل التلقائي جاهز.");
      tryAuto();
      return;
    }
    /* فشل بلا كاش سابق: نتيح التشغيل اليدوي أونلاين، بلا عدّاد. */
    state.gateDone = true;
    state.cacheSettled = true;
    showRun();
    strip(true, '<span class="bad">تعذّر تثبيت الحزمة — يمكنك التشغيل يدوياً أونلاين.</span>', 0, "strip--bad");
    bar('<span class="bad">تعذّر الكاش.</span> اضغط «تشغيل التهكير» للعمل أونلاين.');
  }

  function wireCacheEvents(a) {
    a.addEventListener("progress", function (e) {
      var pct = e && e.total ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تنزيل الحزمة… <b>" + pct + "%</b>", pct);
    }, false);
    a.addEventListener("cached", function () {
      strip(true, "تم تثبيت الكاش بنجاح — أغلق المتصفح وأعد فتحه.", 100, "strip--done");
      bar("تم تثبيت الكاش — أعِد فتح المتصفح ثم شغّل.");
    }, false);
    a.addEventListener("updateready", function () {
      strip(true, "تم تحديث الكاش — أغلق المتصفح وأعد فتحه.", 100, "strip--done");
      bar("تم تحديث الكاش — أعِد فتح المتصفح ثم شغّل.");
    }, false);
    a.addEventListener("noupdate", function () {
      if (a.status === 1) { cacheOk(); }
    }, false);
    a.addEventListener("error", onError, false);
  }

  function cacheGate() {
    var hasManifest = html && html.getAttribute && html.getAttribute("manifest");
    if (!app || !hasManifest) { cacheOk(); return; }
    hadCache = app.status !== 0;
    wireCacheEvents(app);
    if (app.status === 1) { cacheOk(); return; }
    if (app.status === 0) { strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0); }
    else if (app.status === 2) { strip(true, "يتحقّق من الحزمة…", 0); }
    else if (app.status === 3) { strip(true, "جارٍ تنزيل الحزمة…", 0); }
    else if (app.status === 4) { strip(true, "تم تحديث الكاش — أغلق المتصفح وأعد فتحه.", 100, "strip--done"); }
    else if (app.status === 5) { strip(true, "الحزمة قديمة — أغلق المتصفح وأعد فتحه.", 100, "strip--bad"); }
  }

  /* ---------- الإقلاع ---------- */
  function wireButtons() {
    var g = $("mkGoldhen");
    if (g) { g.onclick = function () { if (autoTimer) { cancelCountdown(true); } startEngine(true); }; }
    var x = $("mkAutoCancel");
    if (x) { x.onclick = function () { cancelCountdown(false); }; }
    var at = $("mkAutoText");
    if (at) { at.onclick = function () { if (autoTimer) { cancelCountdown(true); } startEngine(true); }; }
    var hint = $("mkFsHint");
    if (hint) { hint.onclick = function (e) { if (e && e.preventDefault) { e.preventDefault(); } requestFs(); }; }
  }

  function boot() {
    /* مرجع msgs العام لسلاسل الإصدارات (بعضها يكتب msgs مباشرة). */
    if (!window.msgs) { var el = msgEl(); if (el) { window.msgs = el; } }

    flush();
    renderStatus();
    setInterval(renderStatus, 1500);

    if (!isPS4) { state.gateDone = true; }
    wireGate();
    wireButtons();
    requestFs();          /* محاولة مبكّرة قد تنجح بلا بوابة */
    cacheGate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
