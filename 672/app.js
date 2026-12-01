/* ============================================================
   مِفتاح مكنون — PS4 6.72 · محرّك الصفحة المستقلة
   ES5 خالص: بلا let/const، بلا arrow، بلا Promise، بلا قوالب نصية.

   مبدأ التصميم: صفحة واحدة = إصدار واحد = محرّك واحد.
   لا كتالوج موحّد، لا محوّلات، لا مسارات خارج المجلد.

   إشارة النجاح ليست تخميناً: محرّك 6.72 (jb.js) يزيد
   localStorage.passcount عند نجاح السلسلة، وfailcount عند فشلها.
   نراقب العدّادين — فهذه شهادة المحرّك نفسه، لا استنتاج منّا.
   ============================================================ */
(function (window, document) {
  "use strict";

  var MK = window.MK = {};

  /* ---------- البايلودات: مسارات محلية بحتة ---------- */
  var GOLDHEN = { file: "goldhen_2.4b18.14.bin", label: "GoldHEN v2.4b18.14" };
  var CARDS = ["notify-v1.bin", "notify-v2.bin", "notify-v3.bin", "notify-v4.bin", "notify-v5.bin"];

  var state = { fw: null, isPS4: false, busy: false, done: false };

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
     ملء الشاشة — عند أول تفاعل، بهدوء وبلا أخطاء ظاهرة
     ============================================================ */
  var fsTried = false;

  function requestFs() {
    if (fsTried) { return; }
    fsTried = true;
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (!fn) { return; }
    try { fn.call(el); } catch (e) { /* المتصفح يرفض — نبقى على مقاس الشاشة */ }
  }

  function wireFullscreen() {
    var once = function () {
      requestFs();
      document.removeEventListener("click", once, false);
      document.removeEventListener("touchend", once, false);
      document.removeEventListener("keydown", once, false);
    };
    document.addEventListener("click", once, false);
    document.addEventListener("touchend", once, false);
    document.addEventListener("keydown", once, false);

    var hint = $("mkFsHint");
    if (hint) {
      hint.onclick = function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        fsTried = false;
        requestFs();
      };
    }
  }

  /* ============================================================
     الإشعار الذهبي — توقيع المالك، خمسة تصاميم وخمس نبرات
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

  function hideToast() {
    var t = $("mkToast");
    if (t) { t.className = "toast"; }
  }

  function announce(label) {
    var t = $("mkToast");
    if (!t) { return; }

    var tone = pick(TONES);
    t.className = "toast toast--" + pickVariant() + " toast--in";
    setLine(t, "toast__title", label || "GoldHEN");
    setLine(t, "toast__ok", tone.ok);
    setLine(t, "toast__role", tone.role);
    setLine(t, "toast__bye", tone.bye);

    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(hideToast, 10000);
  }

  /* ============================================================
     تشغيل المحرّك
     ============================================================ */
  function watch(basePass, baseFail) {
    var ticks = 0;
    var timer = setInterval(function () {
      var p = num(window.localStorage.passcount);
      var f = num(window.localStorage.failcount);

      if (p > basePass) {
        clearInterval(timer);
        state.busy = false;
        state.done = true;
        markBusy(false);
        setBar('<span class="good">نجحت السلسلة.</span> أُرسل GoldHEN إلى النواة — انتظر ثوانٍ حتى يكتمل.');
        /* الإشعار بعد 4.2s: exp_loader.js يُحقن بعد 1.5s ثم يجلب البايلود.
           الإعلان قبل ذلك يكون وعداً لم يتحقّق بعد. */
        setTimeout(function () {
          announce("GoldHEN v2.4b18.14");
          setBar('<span class="good">تم التفعيل.</span> الجهاز مفتوح — يمكنك الآن تشغيل ألعابك.');
        }, 4200);
        return;
      }

      if (f > baseFail) {
        clearInterval(timer);
        state.busy = false;
        markBusy(false);
        setBar('<span class="bad">تعذّرت السلسلة.</span> ' +
          "أعد تشغيل البلايستيشن تشغيلاً كاملاً ثم جرّب مرة أخرى — لا تكرّر الضغط الآن.");
        return;
      }

      if (++ticks > 64) {
        clearInterval(timer);
        state.busy = false;
        setBar("لم تصل إشارة من المحرّك. اترك الصفحة كما هي وانتظر قليلاً، " +
          "ثم أعد الفتح إن بقي الجهاز مغلقاً.");
      }
    }, 700);
  }

  function run(file, label) {
    if (state.busy) {
      setBar("المحرّك يعمل بالفعل — انتظر حتى ينتهي.");
      return;
    }
    if (!state.isPS4) {
      setBar("وضع المعاينة على الحاسوب — الاستغلال لا يعمل خارج البلايستيشن.");
      return;
    }
    if (typeof window.jailbreak !== "function") {
      setBar('<span class="bad">لم أجد jailbreak() في المحرّك.</span> ' +
        "تأكّد أن <b>jb.js</b> محمَّل وأن الكاش مثبَّت.");
      return;
    }

    state.busy = true;
    state.done = false;

    if (window.localStorage.passcount == null) { window.localStorage.passcount = 0; }
    if (window.localStorage.failcount == null) { window.localStorage.failcount = 0; }

    var basePass = num(window.localStorage.passcount);
    var baseFail = num(window.localStorage.failcount);

    window.LoadedMSG = label;
    window.PLfile = file;

    setBar("أشغّل <b>" + label + "</b>… <span class=\"log\">لا تلمس الصفحة.</span>");
    markBusy(true);

    /* 300ms: مهلة قصيرة تُرضي المحرّك ولا تُبطئ الإحساس بالاستجابة. */
    setTimeout(function () {
      try {
        window.jailbreak();
      } catch (e) {
        state.busy = false;
        markBusy(false);
        setBar('<span class="bad">فشل المحرّك:</span> ' + e);
        return;
      }
      watch(basePass, baseFail);
    }, 300);
  }

  function markBusy(on) {
    var b = $("mkGoldhen");
    if (!b) { return; }
    b.className = on ? "item item--gold item--busy" : "item item--gold";
  }

  function runGoldhen() { run(GOLDHEN.file, GOLDHEN.label); }

  function runCard() {
    run(pick(CARDS), "بطاقة مكنون");
    setBar("أرسل بطاقة مكنون — <span class=\"log\">إشعار نظام بتوقيع المالك.</span>");
  }

  /* ============================================================
     حالة الكاش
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

  function renderStatus() {
    var box = $("mkStatus");
    if (!box) { return; }
    var fw = state.fw ? String(state.fw) : (state.isPS4 ? "PS4" : "معاينة");
    var engine = state.busy ? pill("المحرّك: يعمل", "pill--on")
      : state.done ? pill("المحرّك: جاهز", "pill--ok")
        : pill("المحرّك: خامل");
    box.innerHTML = pill(fw) + cacheText() + engine;
  }

  /* ============================================================
     الإقلاع
     ============================================================ */
  function boot() {
    detect();

    if (window.localStorage.passcount == null) { window.localStorage.passcount = 0; }
    if (window.localStorage.failcount == null) { window.localStorage.failcount = 0; }

    var g = $("mkGoldhen");
    if (g) { g.onclick = runGoldhen; }

    var c = $("mkCard");
    if (c) { c.onclick = runCard; }

    var t = $("mkToast");
    if (t) { t.onclick = hideToast; }

    wireFullscreen();
    renderStatus();
    setInterval(renderStatus, 1500);

    /* ?toast=1 لمعاينة بطاقة التوقيع على الحاسوب — لا تظهر إلا بطلب صريح. */
    var q = window.location.search || "";
    if (/[?&]toast=/.test(q)) {
      setTimeout(function () { announce("GoldHEN v2.4b18.14"); }, 400);
    }

    if (!state.isPS4) {
      setBar("وضع المعاينة على الحاسوب — الواجهة تعمل، والاستغلال يحتاج البلايستيشن.");
    } else if (state.fw !== "6.72") {
      setBar("هذه الصفحة لإصدار <b>6.72</b>، وجهازك يبدو <b>" + state.fw + "</b>. " +
        "استخدم صفحة إصدارك لتفادي أي تعارض.");
    } else {
      setBar("جهازك <b>6.72</b>. اضغط <b>GoldHEN</b> — ولا تلمس الصفحة حتى يظهر الإشعار.");
    }
  }

  MK.run = run;
  MK.state = state;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else {
    boot();
  }
})(window, document);
