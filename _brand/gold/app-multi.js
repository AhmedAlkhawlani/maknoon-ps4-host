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
  var HEN_PORTS = [9090, 9020, 2121];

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

  var engineStarted = false;
  var hadCache = false;   /* وُجد كاش سابق عند بدء الصفحة */

  /* شاشة الكاش: تبقى الصفحة ثابتة، ولا تُحمَّل السلسلة ولا يبدأ العدّاد. */
  function cacheDone(text, cls) {
    cacheSettled = false;
    if (document.body) { document.body.className = "installing"; }
    strip(true, text, 100, cls || "strip--done");
    msg(text);
  }

  function startEngine(manualOnly) {
    if (engineStarted) { return; }
    engineStarted = true;
    cacheSettled = true;
    showRun();
    if (manualOnly) {
      revealManual();
      var g = $("mkGoldhen");
      if (g) { g.innerHTML = "تشغيل التهكير يدوياً"; }
      msg("تعذّر تثبيت الحزمة — اضغط «تشغيل التهكير يدوياً» للعمل أونلاين.");
      return;
    }
    probeHen();
  }

  /* في متصفح PS4، فصل السلك يُطلق error حتى مع كاش مثبّت. هذا ليس فشلاً:
     إن وُجد كاش سابق نُعلن الأوفلاين ونكمل التشغيل التلقائي. */
  function cacheError() {
    var app = window.applicationCache;
    var offline = hadCache || (app && app.status !== 0);
    if (offline) {
      strip(true, '<span class="good">تأكيد وضع الأوفلاين التام — الحزمة مثبّتة على الجهاز.</span>', 100, "strip--done");
      msg("تأكيد وضع الأوفلاين التام — التشغيل التلقائي جاهز.");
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

  /* ============================================================
     ٢) فحص GoldHEN — منافذ متعددة، بلا localStorage
     XHR يقبل أي رد HTTP (حتى 404)، ووسم script يتجاوز CORS.
     ============================================================ */
  function probePort(port, cb) {
    var done = false, xhr = null, el = null, timer = null;
    function cleanup() {
      if (timer) { clearTimeout(timer); timer = null; }
      try { if (xhr) { xhr.onload = xhr.onerror = xhr.ontimeout = null; xhr.abort(); } } catch (e) { }
      try {
        if (el && el.parentNode) {
          el.onload = el.onerror = null;
          el.parentNode.removeChild(el);
        }
      } catch (e) { }
    }
    function finish(v) {
      if (done) { return; }
      done = true; cleanup(); cb(v);
    }
    timer = setTimeout(function () { finish(false); }, 600);
    try {
      xhr = new XMLHttpRequest();
      xhr.open("GET", "http://127.0.0.1:" + port + "/?p=" + new Date().getTime(), true);
      xhr.timeout = 600;
      xhr.onload = function () { finish(true); };
      xhr.onerror = function () { finish(false); };
      xhr.ontimeout = function () { finish(false); };
      xhr.send();
    } catch (e) { finish(false); }
    try {
      el = document.createElement("script");
      el.onload = function () { finish(true); };
      el.onerror = function () { finish(false); };
      el.src = "http://127.0.0.1:" + port + "/?s=" + new Date().getTime();
      document.head.appendChild(el);
    } catch (e) { finish(false); }
  }

  function probeHen() {
    if (!state.isPS4) { probeSettled = true; decide(); return; }
    var settled = false, round = 0, pending = HEN_PORTS.length;
    function finish(v) {
      if (settled) { return; }
      settled = true;
      state.hen = v; probeSettled = true; renderStatus(); decide();
    }
    function runRound() {
      pending = HEN_PORTS.length;
      for (var i = 0; i < HEN_PORTS.length; i++) {
        (function (port) {
          probePort(port, function (ok) {
            if (settled) { return; }
            if (ok) { finish(true); return; }
            pending--;
            if (pending === 0) {
              if (round < 1) { round++; runRound(); }
              else { finish(false); }
            }
          });
        })(HEN_PORTS[i]);
      }
    }
    runRound();
  }

  /* ============================================================
     ٤) انتظار جاهزية GoldHEN بعد حقن السلسلة
     ============================================================ */
  function waitForHen(cb, n) {
    if (n > 24 || !state.isPS4) { cb(false); return; }
    var port = HEN_PORTS[n % HEN_PORTS.length];
    var s = document.createElement("script");
    var t = setTimeout(function () {
      s.onload = s.onerror = null;
      waitForHen(cb, n + 1);
    }, 700);
    s.onload = function () { clearTimeout(t); cb(true); };
    s.onerror = function () { clearTimeout(t); waitForHen(cb, n + 1); };
    s.src = "http://127.0.0.1:" + port + "/?wait=" + n;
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
        state.started = false;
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

      waitForHen(function (ok) {
        if (!ok) {
          state.hen = false;
          state.started = false;
          renderStatus();
          msg('<span class="bad">لم يتأكد تفعيل GoldHEN.</span> ' +
              "لم يستجب أي من 9090/9020/2121 — أعد المحاولة بعد ثوانٍ.");
          revealManual();
          return;
        }

        state.hen = true;
        renderStatus();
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
        : app.status === 2 ? pill("الكاش: يتحقّق", "pill--on")
          : app.status === 3 ? pill("الكاش: يُنزّل", "pill--on")
            : app.status === 4 ? pill("الكاش: تحديث جاهز", "pill--warn")
              : app.status === 5 ? pill("الكاش: قديم", "pill--warn")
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

    /* لا فحص ولا عدّاد قبل استقرار الكاش. */
    if (cacheGate()) { startEngine(); }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
