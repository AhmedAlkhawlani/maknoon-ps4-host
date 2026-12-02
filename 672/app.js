/* ============================================================
   مِفتاح مكنون — PS4 6.72 · محرّك الصفحة المستقلة
   ES5 خالص: بلا let/const، بلا arrow، بلا Promise، بلا قوالب نصية.

   دورة الدخول (هذا هو ترتيبها، ولا يُخالَف):
     ١. تُثبَّت الحزمة تلقائياً، وشريط تقدّم يقول كم بقي.
     ٢. يُفحص: هل GoldHEN يعمل مسبقاً؟  إن كان يعمل لا نعيد التفعيل.
     ٣. إن لم يكن يعمل: عدّاد ٥ ثوانٍ، ثم تشغيل تلقائي — ويمكن إلغاؤه.
     ٤. بعد نجاح GoldHEN: تُرسل «بطاقة مكنون» تلقائياً فيظهر إشعار النظام.

   إشارة النجاح ليست تخميناً: محرّك 6.72 (jb.js) يزيد
   localStorage.passcount عند نجاح السلسلة، وfailcount عند فشلها.
   ============================================================ */
(function (window, document) {
  "use strict";

  var MK = window.MK = {};

  /* ---------- البايلودات: مسارات محلية بحتة ---------- */
  var GOLDHEN = { file: "goldhen_2.4b18.14.bin", label: "GoldHEN v2.4b18.14" };
  var CARDS = ["notify-v1.bin", "notify-v2.bin", "notify-v3.bin", "notify-v4.bin", "notify-v5.bin"];

  /* مهلة التشغيل التلقائي بالثواني، وهل نرسل البطاقة تلقائياً بعد النجاح. */
  var AUTO_SECONDS = 5;
  var AUTO_CARD = true;

  var state = {
    fw: null, isPS4: false,
    busy: false, done: false,
    hen: null,          /* null = غير معروف · true = يعمل · false = لا يعمل */
    notified: false,
    autoLeft: 0
  };

  var autoTimer = null;
  var autoDone = false;
  var cacheSettled = false;
  var probeSettled = false;

  function $(id) { return document.getElementById(id); }

  function setBar(html) {
    var b = $("mkBar");
    if (b) { b.innerHTML = html; }
  }

  function pill(text, cls) {
    return '<span class="pill' + (cls ? " " + cls : "") + '">' + text + "</span>";
  }

  function num(v) {
    var n = parseInt(v, 10);
    return isNaN(n) ? 0 : n;
  }

  /* ============================================================
     كشف الإصدار
     ============================================================ */
  function detect() {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    state.isPS4 = m !== null;
    state.fw = m ? m[1] : null;
    return state.fw;
  }

  /* ============================================================
     ملء الشاشة — بوابة إلزامية
     المتصفح يرفض requestFullscreen() بلا ضغطة مستخدم، فنعرض بوابة
     كبيرة: «اضغط □ أو أي زر للمتابعة»، وأول ضغطة تُنفّذ الملء.
     ============================================================ */
  var gateOpen = false;
  var gateDone = false;

  function fsEl() {
    return document.fullscreenElement || document.webkitFullscreenElement ||
      document.webkitCurrentFullScreenElement || null;
  }

  function requestFs() {
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (!fn) { return; }
    try { fn.call(el); } catch (e) { /* المتصفح يرفض — نبقى على مقاس الشاشة */ }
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

  function wireFullscreen() {
    var g = $("mkGate");
    if (g) {
      g.onclick = closeGate;
    } else {
      gateDone = true;
    }
    document.addEventListener("keydown", function (e) {
      if (!gateOpen) { return; }
      if (e && e.preventDefault) { e.preventDefault(); }
      closeGate();
    }, false);

    var hint = $("mkFsHint");
    if (hint) {
      hint.onclick = function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        requestFs();
      };
    }
  }

  /* ============================================================
     شريط تثبيت الحزمة
     ============================================================ */
  function strip(show, text, pct, cls) {
    var box = $("mkCacheStrip");
    if (!box) { return; }
    box.style.display = show ? "block" : "none";
    if (cls) { box.className = "strip " + cls; }
    var t = $("mkCacheText");
    if (t && text !== null && text !== undefined) { t.innerHTML = text; }
    var f = $("mkCacheFill");
    if (f && pct !== null && pct !== undefined) { f.style.width = Math.max(0, Math.min(100, pct)) + "%"; }
  }

  function showRun() {
    var r = $("mkRun");
    if (r) { r.style.display = "block"; }
    /* حالة التثبيت انتهت: نُظهر الواجهة كاملة. */
    if (document.body) { document.body.className = ""; }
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
    if (!app) { cacheSettled = true; showRun(); return; }

    /* مثبّتة سلفاً؟ لا شريط ولا انتظار — وأزرار التشغيل تظهر فوراً. */
    if (app.status === 1 || app.status === 4) { cacheSettled = true; showRun(); return; }

    strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0);

    app.addEventListener("progress", function (e) {
      var pct = (e && e.total) ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تثبيت الحزمة… <b>" + pct + "%</b>", pct);
    }, false);

    app.addEventListener("cached", function () {
      strip(true, '<span class="good">تم تثبيت الحزمة — تعمل الآن بلا إنترنت.</span>', 100, "strip--done");
      cacheSettled = true;
      showRun();
      tryAuto();
      setTimeout(function () { strip(false); }, 6000);
    }, false);

    app.addEventListener("noupdate", function () {
      strip(false);
      cacheSettled = true;
      showRun();
      tryAuto();
    }, false);

    app.addEventListener("updateready", function () {
      strip(true, '<span class="good">حُدِّثت الحزمة — أعد فتح الصفحة لتطبيقها.</span>', 100, "strip--done");
      cacheSettled = true;
      showRun();
      tryAuto();
      setTimeout(function () { strip(false); }, 8000);
    }, false);

    app.addEventListener("error", function () {
      strip(true, '<span class="bad">تعذّر تثبيت الحزمة.</span> ' +
        '<a href="install.html">افتح صفحة التثبيت</a> لتشخيص السبب.', 0, "strip--bad");
      cacheSettled = true;
      showRun();
      tryAuto();
    }, false);
  }

  /* ============================================================
     فحص: هل GoldHEN يعمل مسبقاً؟
     نستخدم وسم script بدل XHR: لا يخضع لقيود CORS، فيكشف
     وجود خادم GoldHEN على المنفذ 9090 بلا أي إذن من الخادم.
     النتيجة استرشادية: إن لم نتحقّق، نُكمل التشغيل التلقائي.
     ============================================================ */
  function probeHen() {
    if (!state.isPS4) { probeSettled = true; tryAuto(); return; }

    /* مهلة قصيرة جداً (٥٠٠ms) مع إلغاء صريح: لا نُعلّق المتصفح.
       مسارَان بالتوازي: XHR بمهلة، ووسم script يرى ردّ الخادم
       حتى لو منع CORS قراءة الرد. أيّهما أثبت الوجود كفى. */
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
      tryAuto();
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
     العدّاد — تشغيل تلقائي بعد خمس ثوانٍ، قابل للإلغاء
     ============================================================ */
  function autoRow(show, html) {
    var box = $("mkAuto");
    if (!box) { return; }
    box.style.display = show ? "block" : "none";
    var t = $("mkAutoText");
    if (t && html) { t.innerHTML = html; }
  }

  function cancelCountdown(silent) {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    autoRow(false);
    if (!silent) {
      setBar("أُلغي التشغيل التلقائي — اضغط <b>GoldHEN</b> متى شئت.");
    }
  }

  function startCountdown() {
    if (state.busy) { return; }
    state.autoLeft = AUTO_SECONDS;
    autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + state.autoLeft + "</b> ثوانٍ");
    setBar("جهازك <b>6.72</b>. التشغيل التلقائي جاهز — ولا تلمس الصفحة بعد بدئه.");

    if (autoTimer) { clearInterval(autoTimer); }
    autoTimer = setInterval(function () {
      state.autoLeft--;

      if (state.autoLeft <= 0) {
        clearInterval(autoTimer);
        autoTimer = null;
        autoRow(false);
        runGoldhen(true);
        return;
      }

      autoRow(true, "يبدأ التفعيل تلقائياً بعد <b>" + state.autoLeft + "</b> ثوانٍ");
    }, 1000);
  }

  /* ============================================================
     قرار التشغيل التلقائي — يُنتظر حتى يستقرّ الكاش والفحص معاً
     ============================================================ */
  function tryAuto() {
    if (!cacheSettled || !probeSettled) { return; }

    if (!state.isPS4) {
      return;
    }
    if (state.fw !== "6.72") {
      if (autoDone) { return; }
      autoDone = true;
      setBar("هذه الصفحة لإصدار <b>6.72</b>، وجهازك يبدو <b>" + state.fw + "</b>. " +
        "استخدم صفحة إصدارك لتفادي أي تعارض.");
      return;
    }
    if (state.hen === true) {
      if (autoDone) { return; }
      autoDone = true;
      /* لا نعيد التفعيل على جهاز مفتوح، ولا نملأ الشاشة: رسالة واحدة فقط. */
      exitFs();
      setBar('<span class="good">تم بالفعل تفعيل GoldHEN مسبقاً.</span> ' +
        "لا حاجة لإعادة التفعيل — وإن أردت، اضغط الزر.");
      var g = $("mkGoldhen");
      if (g) { g.innerHTML = "إعادة التفعيل"; }
      return;
    }

    /* غير مُفعّل: البوابة أولاً، ثم العدّاد. */
    if (!gateDone) { openGate(); return; }
    if (autoDone) { return; }
    autoDone = true;
    startCountdown();
  }

  /* ============================================================
     الإشعار الذهبي — توقيع المالك
     ============================================================ */
  var VARIANTS = ["v1", "v2", "v3", "v4", "v5"];

  var TONES = [
    { ok: "تم التفعيل بنجاح", role: "لصيانة وتعبئة ألعاب البلايستيشن", bye: "مع تحياتي" },
    { ok: "الجهاز مفتوح — طاب لعبك", role: "صيانة وتعبئة ألعاب البلايستيشن", bye: "بكل سرور" },
    { ok: "جاهز", role: "لصيانة وتعبئة ألعاب البلايستيشن", bye: "مع أطيب التحيات" },
    { ok: "أُذِن للجهاز بالانفتاح", role: "لصيانة وتعبئة ألعاب البلايستيشن", bye: "وتقبّل الله" },
    { ok: "تمّ — بلا عناء", role: "صيانة وتعبئة ألعاب البلايستيشن", bye: "في خدمتك" }
  ];

  var toastTimer = null;

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  function pickVariant() {
    var pinned = null;
    try { pinned = window.localStorage.getItem("mkToastStyle"); } catch (e) { }
    if (pinned && pinned !== "random") { return pinned; }
    return pick(VARIANTS);
  }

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

  /* ============================================================
     تشغيل المحرّك
     ============================================================ */
  function markBusy(id, on) {
    var b = $(id);
    if (!b) { return; }
    var base = id === "mkGoldhen" ? "item item--gold" : "item";
    b.className = on ? base + " item--busy" : base;
  }

  function onPass(isCard) {
    state.busy = false;

    if (isCard) {
      markBusy("mkCard", false);
      setBar('<span class="good">أُرسلت بطاقة مكنون.</span> إشعار النظام يظهر الآن.');
      announce("بطاقة مكنون");
      return;
    }

    state.done = true;
    state.hen = true;
    markBusy("mkGoldhen", false);
    setBar('<span class="good">نجحت السلسلة.</span> أُرسل GoldHEN إلى النواة — انتظر ثوانٍ.');

    /* 4.2s: exp_loader.js يُحقن بعد 1.5s ثم يجلب البايلود. الإعلان قبل ذلك وعدٌ لم يتحقّق. */
    setTimeout(function () {
      if (AUTO_CARD && !state.notified) {
        state.notified = true;
        setBar('<span class="good">تم التفعيل.</span> أُرسل إشعار مكنون…');
        runCard(true);
      } else {
        setBar('<span class="good">تم التفعيل.</span> الجهاز مفتوح — يمكنك الآن تشغيل ألعابك.');
        announce("GoldHEN v2.4b18.14");
      }
    }, 4200);
  }

  function onFail(isCard) {
    state.busy = false;

    if (isCard) {
      /* التفعيل نجح لكن البطاقة فشلت: لا نُقلق المستخدم، نعرضها بصرياً. */
      markBusy("mkCard", false);
      setBar('<span class="good">GoldHEN يعمل.</span> ' +
        '<span class="bad">لكن تعذّر إرسال إشعار مكنون.</span> يمكنك إعادة المحاولة من الزر.');
      announce("GoldHEN v2.4b18.14");
      return;
    }

    markBusy("mkGoldhen", false);
    setBar('<span class="bad">تعذّرت السلسلة.</span> ' +
      "أعد تشغيل البلايستيشن تشغيلاً كاملاً ثم جرّب مرة أخرى — لا تكرّر الضغط الآن.");
  }

  function watch(basePass, baseFail, isCard) {
    var ticks = 0;
    var timer = setInterval(function () {
      var p = num(window.localStorage.passcount);
      var f = num(window.localStorage.failcount);

      if (p > basePass) { clearInterval(timer); onPass(isCard); return; }
      if (f > baseFail) { clearInterval(timer); onFail(isCard); return; }

      if (++ticks > 64) {
        clearInterval(timer);
        state.busy = false;
        markBusy(isCard ? "mkCard" : "mkGoldhen", false);
        setBar("لم تصل إشارة من المحرّك. اترك الصفحة كما هي وانتظر قليلاً، " +
          "ثم أعد الفتح إن بقي الجهاز مغلقاً.");
      }
    }, 700);
  }

  function run(file, label, isCard) {
    if (state.busy) {
      setBar("المحرّك يعمل بالفعل — انتظر حتى ينتهي.");
      return;
    }
    if (!state.isPS4) {
      setBar("الاستغلال يعمل على البلايستيشن فقط.");
      return;
    }
    if (typeof window.jailbreak !== "function") {
      setBar('<span class="bad">لم أجد jailbreak() في المحرّك.</span> ' +
        "تأكّد أن <b>jb.js</b> محمَّل وأن الكاش مثبَّت.");
      return;
    }

    state.busy = true;
    if (!isCard) { state.done = false; }

    if (window.localStorage.passcount == null) { window.localStorage.passcount = 0; }
    if (window.localStorage.failcount == null) { window.localStorage.failcount = 0; }

    var basePass = num(window.localStorage.passcount);
    var baseFail = num(window.localStorage.failcount);

    window.LoadedMSG = label;
    window.PLfile = file;

    setBar("أشغّل <b>" + label + "</b>… <span class=\"log\">لا تلمس الصفحة.</span>");
    markBusy(isCard ? "mkCard" : "mkGoldhen", true);

    setTimeout(function () {
      try {
        window.jailbreak();
      } catch (e) {
        state.busy = false;
        markBusy(isCard ? "mkCard" : "mkGoldhen", false);
        setBar('<span class="bad">فشل المحرّك:</span> ' + e);
        return;
      }
      watch(basePass, baseFail, isCard);
    }, 300);
  }

  function runGoldhen(automatic) {
    if (autoTimer) { cancelCountdown(true); }
    if (automatic) { setBar("أشغّل GoldHEN تلقائياً… <span class=\"log\">لا تلمس الصفحة.</span>"); }
    run(GOLDHEN.file, GOLDHEN.label, false);
  }

  function runCard(automatic) {
    if (!automatic) { cancelCountdown(true); }
    run(pick(CARDS), "بطاقة مكنون", true);
  }

  /* ============================================================
     حالة الكاش والمحرّك
     ============================================================ */
  function cacheText() {
    if (!window.applicationCache) { return pill("الكاش: غير مدعوم", "pill--warn"); }
    var s = window.applicationCache.status;
    if (s === 0) { return pill("الكاش: غير مثبّت", "pill--warn"); }
    if (s === 2) { return pill("الكاش: يتحقّق", "pill--on"); }
    if (s === 3) { return pill("الكاش: يُنزّل", "pill--on"); }
    if (s === 4) { return pill("الكاش: تحديث جاهز", "pill--on"); }
    if (s === 5) { return pill("الكاش: قديم", "pill--warn"); }
    return pill("الكاش: مثبّت", "pill--ok");
  }

  function henText() {
    if (state.hen === true) { return pill("GoldHEN: يعمل", "pill--ok"); }
    /* false ليست «متوقف» يقيناً: قد يكون الخادم يردّ 404 فقط.
       فنقول «لم يُكتشف» بدل ادّعاء حالة لا نعرفها. */
    if (state.hen === false) { return pill("GoldHEN: لم يُكتشف"); }
    return "";
  }

  function renderStatus() {
    var box = $("mkStatus");
    if (!box) { return; }
    var fw = state.fw ? String(state.fw) : (state.isPS4 ? "PS4" : "معاينة");
    var engine = state.busy ? pill("المحرّك: يعمل", "pill--on")
      : state.done ? pill("المحرّك: جاهز", "pill--ok")
        : pill("المحرّك: خامل");
    box.innerHTML = pill(fw) + cacheText() + henText() + engine;
  }

  /* ============================================================
     الإقلاع
     ============================================================ */
  function boot() {
    detect();

    if (window.localStorage.passcount == null) { window.localStorage.passcount = 0; }
    if (window.localStorage.failcount == null) { window.localStorage.failcount = 0; }

    var g = $("mkGoldhen");
    if (g) { g.onclick = function () { runGoldhen(false); }; }

    var c = $("mkCard");
    if (c) { c.onclick = function () { runCard(false); }; }

    var x = $("mkAutoCancel");
    if (x) { x.onclick = function () { cancelCountdown(false); }; }

    var at = $("mkAutoText");
    if (at) {
      at.onclick = function () { cancelCountdown(true); runGoldhen(false); };
    }

    var rd = $("mkReady");
    if (rd) { rd.onclick = hideReady; }

    if (!state.isPS4) { gateDone = true; }

    wireFullscreen();
    renderStatus();
    setInterval(renderStatus, 1500);

    /* محاولة مبكّرة: قد يقبلها المتصفح فيمتلئ فوراً بلا بوابة. */
    requestFs();

    /* ?toast=1 لمعاينة بطاقة التوقيع على الحاسوب. */
    var q = window.location.search || "";
    if (/[?&]toast=/.test(q)) {
      setTimeout(function () { announce("GoldHEN v2.4b18.14"); }, 400);
    }

    if (/[?&]installing=/.test(window.location.search || "")) {
      previewInstall();
      return;
    }

    wireCache();
    probeHen();

    /* صمّام أمان: لا نترك المستخدم معلّقاً لو صمت المتصفح أو الفحص. */
    setTimeout(function () {
      cacheSettled = true;
      probeSettled = true;
      showRun();
      tryAuto();
    }, 12000);
  }

  MK.run = run;
  MK.state = state;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else {
    boot();
  }
})(window, document);
