/* ============================================================
   مِفتاح مكنون — محرّك الصفحات الذهبية (قالب مشترك)
   ES5 خالص. يقرأ MK_CFG من config.js وMK_INIT/MK_SEND من engine.js.

   دورة الدخول: كاش تلقائي → عدّاد ٥ ثوانٍ → حقن GoldHEN بـp.fcall
   → نجاح فوري → بطاقة مكنون بعد 3.5 ثوانٍ (بلا أي فحص شبكة).
   ============================================================ */
(function (window, document) {
  "use strict";

  var CFG = window.MK_CFG;
  var state = { isPS4: false, busy: false, done: false, hen: null, notified: false, autoLeft: 0 };
  var autoTimer = null, autoDone = false, cacheSettled = false;
  var AUTO_SECONDS = 5, AUTO_CARD = true;
  var CARD_DELAY = 3500;   /* بعد نجاح GoldHEN مباشرة، بلا فحص 9090 */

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

  var engineStarted = false;
  var hadCache = false;   /* وُجد كاش سابق عند بدء الصفحة */

  /* شاشة الكاش: تبقى الصفحة ثابتة، ولا تُحمَّل السلسلة ولا يبدأ العدّاد. */
  function cacheDone(text, cls) {
    cacheSettled = false;
    if (document.body) { document.body.className = "installing"; }
    strip(true, text, 100, cls || "strip--done");
    bar(text);
  }

  function startEngine(manualOnly) {
    if (engineStarted) { return; }
    engineStarted = true;
    cacheSettled = true;
    showRun();
    if (typeof window.MK_INIT === "function") {
      try { window.MK_INIT(function () { }); } catch (e) { }
    }
    if (manualOnly) {
      var g = $("mkGoldhen");
      if (g) { g.innerHTML = "تشغيل التهكير يدوياً"; }
      bar("تعذّر تثبيت الحزمة — اضغط «تشغيل التهكير يدوياً» للعمل أونلاين.");
      return;
    }
    tryAuto();
  }

  /* في متصفح PS4، فصل السلك يُطلق error حتى مع كاش مثبّت. هذا ليس فشلاً:
     إن وُجد كاش سابق نُعلن الأوفلاين ونكمل التشغيل التلقائي. */
  function cacheError() {
    var app = window.applicationCache;
    var offline = hadCache || (app && app.status !== 0);
    if (offline) {
      strip(true, '<span class="good">تأكيد وضع الأوفلاين التام — الحزمة مثبّتة على الجهاز.</span>', 100, "strip--done");
      bar("تأكيد وضع الأوفلاين التام — التشغيل التلقائي جاهز.");
      if (!engineStarted) { startEngine(); }
      return;
    }
    cacheSettled = false;
    strip(true, '<span class="bad">تعذّر تثبيت الحزمة — يمكنك التهكير يدوياً أونلاين.</span>', 0, "strip--bad");
    startEngine(true);
  }

  function wireCacheEvents(app) {
    app.addEventListener("progress", function (e) {
      var pct = e && e.total ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تنزيل الحزمة… <b>" + pct + "%</b>", pct);
    }, false);
    app.addEventListener("cached", function () {
      cacheDone("تم تثبيت الكاش بنجاح — أغلق المتصفح وأعد فتحه الآن.", "strip--done");
    }, false);
    app.addEventListener("updateready", function () {
      cacheDone("تم تحديث الكاش — أغلق المتصفح وأعد فتحه الآن.", "strip--done");
    }, false);
    app.addEventListener("noupdate", function () {
      /* لا تثبيت ولا تحديث: الكاش مستقر فعلاً، يمكن البدء. */
      if (app.status === 1) { startEngine(); }
    }, false);
    app.addEventListener("error", function () {
      cacheError();
    }, false);
  }

  /* لا نسمح بأي استغلال قبل استقرار الكاش. الحالة الوحيدة الآمنة هي
     IDLE (1). أي تثبيت/تحقق/تنزيل/تحديث جاهز يُبقي الصفحة على شاشة
     الكاش، حتى لو استغرق دقائق. */
  function cacheGate() {
    var app = window.applicationCache;
    var hasManifest = document.documentElement && document.documentElement.getAttribute &&
      document.documentElement.getAttribute("manifest");
    if (!app || !hasManifest) { return true; }

    hadCache = app.status !== 0;
    wireCacheEvents(app);
    if (app.status === 1) { return true; }

    cacheSettled = false;
    if (document.body) { document.body.className = "installing"; }
    if (app.status === 0) { strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0); }
    else if (app.status === 2) { strip(true, "يتحقّق من الحزمة…", 0); }
    else if (app.status === 3) { strip(true, "جارٍ تنزيل الحزمة…", 0); }
    else if (app.status === 4) {
      cacheDone("تم تحديث الكاش — أغلق المتصفح وأعد فتحه الآن.", "strip--done");
    } else if (app.status === 5) {
      cacheDone("الحزمة قديمة — أغلق المتصفح وأعد فتحه لتثبيت نسخة جديدة.", "strip--bad");
    }
    return false;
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
    if (!cacheSettled) { return; }
    if (!state.isPS4) { return; }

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

  function done(isCard) {
    state.busy = false;
    if (isCard) {
      bar('<span class="good">أُرسلت بطاقة مكنون.</span> إشعار النظام يظهر الآن.');
      announce("بطاقة مكنون");   /* البطاقة الذهبية في المنتصف */
      return;
    }
    /* انتهاء p.fcall بنجاح = نجاح مؤكد. لا منافذ ولا 9090 في 5.05. */
    state.done = true; state.hen = true;
    busyOn(false);
    renderStatus();
    bar('<span class="good">تم تفعيل GoldHEN بنجاح.</span> البطاقة الذهبية بعد 3.5 ثوانٍ…');
    if (AUTO_CARD && !state.notified) {
      state.notified = true;
      setTimeout(function () {
        bar('<span class="good">تم التفعيل.</span> أُرسل إشعار مكنون…');
        runCard(true);
      }, CARD_DELAY);
    } else {
      announce(CFG.label);
    }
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
        : app.status === 2 ? pill("الكاش: يتحقّق", "pill--on")
          : app.status === 3 ? pill("الكاش: يُنزّل", "pill--on")
            : app.status === 4 ? pill("الكاش: تحديث جاهز", "pill--warn")
              : app.status === 5 ? pill("الكاش: قديم", "pill--warn")
                : pill("الكاش: مثبّت", "pill--ok");
    var h = state.hen === true ? pill("GoldHEN: يعمل", "pill--ok") : "";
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

    if (/[?&]installing=/.test(window.location.search || "")) {
      previewInstall();
      return;
    }

    /* لا MK_INIT ولا فحص ولا عدّاد قبل استقرار الكاش. */
    if (cacheGate()) { startEngine(); }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
