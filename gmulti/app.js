/* ============================================================
   مِفتاح مكنون — gmulti 7.00—14.02
   شاشة تلقائية بلا أزرار: نفس آلية g2all، بتصميم مكنون الذهبي.

   الترتيب:
     ١. كاش واحد يُثبَّت تلقائياً (شريط نسبة).
     ٢. يُفحص GoldHEN: إن كان يعمل مسبقاً لا نُعيد السلسلة.
     ٣. تُحقن السلسلة المناسبة للإصدار فوراً — لا زر ولا عدّاد.
     ٤. يُنتظر GoldHEN فعلياً على المنفذ 9090.
     ٥. إشعار مكنون: بطاقة بصرية في الصفحة + إشعار نظام على الجهاز.
   ============================================================ */
(function (window, document) {
  "use strict";

  var CFG = window.MK_CFG;
  var state = { isPS4: false, fw: null, hen: null, started: false, cached: false };
  var cacheSettled = false, probeSettled = false;

  function $(id) { return document.getElementById(id); }

  function msg(html) {
    var m = $("mkMsgs");
    if (m) { m.innerHTML = html; }
  }

  function pill(t, c) {
    return '<span class="pill' + (c ? " " + c : "") + '">' + t + "</span>";
  }

  function showRun() {
    if (document.body) { document.body.className = ""; }
  }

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

  /* ---------- ١) الكاش ---------- */
  function wireCache() {
    var app = window.applicationCache;
    if (!app || app.status === 1 || app.status === 4) {
      cacheSettled = true; showRun(); maybeRun(); return;
    }

    strip(true, "جارٍ تثبيت الحزمة… <b>0%</b>", 0);
    app.addEventListener("progress", function (e) {
      var pct = e && e.total ? Math.round(e.loaded / e.total * 100) : 0;
      strip(true, "جارٍ تثبيت الحزمة… <b>" + pct + "%</b>", pct);
    }, false);

    function settle(text, cls, pct) {
      if (text) { strip(true, text, pct, cls); setTimeout(function () { strip(false); }, 7000); }
      else { strip(false); }
      cacheSettled = true; showRun(); maybeRun();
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

  /* ---------- ٢) فحص GoldHEN ---------- */
  function probeHen() {
    if (!state.isPS4) { probeSettled = true; maybeRun(); return; }
    var done = false;
    var el = document.createElement("script");
    var timer = setTimeout(function () { finish(null); }, 2500);
    function finish(v) {
      if (done) { return; }
      done = true; clearTimeout(timer);
      state.hen = v; probeSettled = true; renderStatus(); maybeRun();
    }
    el.onload = function () { finish(true); };
    el.onerror = function () { finish(false); };
    el.src = "http://127.0.0.1:9090/?probe=" + new Date().getTime();
    document.head.appendChild(el);
  }

  /* ---------- ٤) انتظار جاهزية GoldHEN ---------- */
  function waitForHen(cb, n) {
    if (n > 30 || !state.isPS4) { cb(false); return; }
    var s = document.createElement("script");
    var t = setTimeout(function () { s.onload = s.onerror = null; waitForHen(cb, n + 1); }, 1000);
    s.onload = function () { clearTimeout(t); cb(true); };
    s.onerror = function () { clearTimeout(t); waitForHen(cb, n + 1); };
    s.src = "http://127.0.0.1:9090/?wait=" + n;
    document.head.appendChild(s);
  }

  /* ---------- ٥) البطاقة البصرية ---------- */
  var TONES = [
    { ok: "تم التفعيل بنجاح", bye: "مع تحياتي" },
    { ok: "الجهاز مفتوح — طاب لعبك", bye: "بكل سرور" },
    { ok: "جاهز", bye: "مع أطيب التحيات" },
    { ok: "أُذِن للجهاز بالانفتاح", bye: "وتقبّل الله" },
    { ok: "تمّ — بلا عناء", bye: "في خدمتك" }
  ];

  function announce() {
    var t = $("mkToast");
    if (!t) { return; }
    var tone = TONES[Math.floor(Math.random() * TONES.length)];
    var variants = ["v1", "v2", "v3", "v4", "v5"];
    var pinned = null;
    try { pinned = window.localStorage.getItem("mkToastStyle"); } catch (e) { }
    var v = (pinned && pinned !== "random") ? pinned : variants[Math.floor(Math.random() * variants.length)];
    t.className = "toast toast--" + v + " toast--in";
    var title = t.getElementsByClassName("toast__title");
    var ok = t.getElementsByClassName("toast__ok");
    var bye = t.getElementsByClassName("toast__bye");
    if (title.length) { title[0].innerHTML = "GoldHEN"; }
    if (ok.length) { ok[0].innerHTML = tone.ok; }
    if (bye.length) { bye[0].innerHTML = tone.bye; }
    setTimeout(function () { t.className = "toast"; }, 10000);
  }

  /* ---------- ٣) التشغيل التلقائي ---------- */
  function maybeRun() {
    if (state.started || !cacheSettled || !probeSettled) { return; }
    state.started = true;

    if (!state.isPS4) {
      msg("وضع المعاينة — السلاسل تعمل على البلايستيشن فقط.");
      return;
    }
    if (state.hen === true) {
      msg('<span class="good">GoldHEN يعمل مسبقاً.</span> لم نُعد تشغيل السلسلة.');
      return;
    }
    if (typeof window.MK_SEND !== "function") {
      msg('<span class="bad">لم يُحمَّل محرّك السلاسل.</span>');
      return;
    }

    msg("جارٍ تشغيل السلسلة… <span class=\"log\">لا تلمس الصفحة.</span>");

    window.MK_SEND("", "GoldHEN", function (ok) {
      if (!ok) {
        if (window.MK_NOTE) { msg('<span class="bad">' + window.MK_NOTE + "</span>"); window.MK_NOTE = ""; }
        else { msg('<span class="bad">تعذّرت السلسلة.</span> أعد فتح الصفحة ثم جرّب مرة واحدة.'); }
        return;
      }

      msg("نُفّذت السلسلة — <span class=\"log\">في انتظار GoldHEN…</span>");

      /* إشعار نظام مؤكد: لا نرسل البطاقة قبل أن يصبح binloader جاهزاً. */
      waitForHen(function (ready) {
        msg('<span class="good">تم تفعيل GoldHEN.</span>');
        announce();                      /* إشعار الويب — بطاقة مكنون */

        var file = CFG.cards[Math.floor(Math.random() * CFG.cards.length)];
        window.MK_SEND(file, "بطاقة مكنون", function (sent) {
          msg('<span class="good">تم تفعيل GoldHEN.</span> ' +
            (sent ? "أُرسل إشعار مكنون إلى النظام."
                  : "أُرسلت البطاقة على الشاشة — تعذّر تأكيد إشعار النظام."));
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
    box.innerHTML = pill(CFG.fw) + c + h;
  }

  function boot() {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    state.isPS4 = m !== null;
    state.fw = m ? parseFloat(m[1]) : null;

    var once = function () {
      var el = document.documentElement;
      var fn = el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen;
      if (fn) { try { fn.call(el); } catch (e) { } }
      document.removeEventListener("click", once, false);
      document.removeEventListener("keydown", once, false);
    };
    document.addEventListener("click", once, false);
    document.addEventListener("keydown", once, false);
    var hint = $("mkFsHint");
    if (hint) { hint.onclick = function () { once(); }; }

    var t = $("mkToast");
    if (t) { t.onclick = function () { t.className = "toast"; }; }

    renderStatus();

    /* ?toast=1 — معاينة إشعار الويب على الحاسوب للتأكد من ظهور البطاقة. */
    if (/[?&]toast=/.test(window.location.search || "")) {
      setTimeout(function () { announce(); }, 400);
    }

    /* معاينة حالة التثبيت على الحاسوب */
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

    wireCache();
    probeHen();
    setTimeout(function () { cacheSettled = true; probeSettled = true; maybeRun(); }, 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else { boot(); }
})(window, document);
