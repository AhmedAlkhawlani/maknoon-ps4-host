/* ============================================================
   مفتاح مكنون — الإصدار الذهبي · نواة الواجهة
   ES5 خالص: بلا let/const، بلا arrow، بلا Promise، بلا قوالب نصية.
   لا تلمس أي ملف من الإصدار القديم — تقرأ محرّكاته فقط.
   ============================================================ */
(function (window, document) {
  "use strict";

  var CAT = window.MK_CATALOG || { targets: [] };
  var MK = window.MK = {};

  var QUOTES = [
    "«لا تجعل الألعاب تلهيك عن الصلاة»",
    "«الصلاة أولى، واللعبة تُستأنف»",
    "«خذ من اللعب ما يريحك، ولا تأخذ منه ما يُلهيك»",
    "«اذكر الله قبل أن تبدأ، واشكره إذا انتهيت»",
    "«راحة القلب في الصلاة، لا في الشاشة»",
    "«العب بقدر، واذكر بلا حد»",
    "«وقت الصلاة لا يُعوَّض»"
  ];

  var state = { fw: null, target: null, engine: "idle", pending: null, isPS4: false };

  function $(id) { return document.getElementById(id); }

  function setBar(html) { var b = $("mkBar"); if (b) { b.innerHTML = html; } }

  function pill(text, cls) {
    return '<span class="g-pill' + (cls ? " " + cls : "") + '">' + text + "</span>";
  }

  /* ---------- كشف الإصدار ---------- */
  function detectFirmware() {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    state.isPS4 = m !== null;
    return m ? parseFloat(m[1]) : null;
  }

  function pickTarget(fw) {
    if (fw === null) { return null; }
    for (var i = 0; i < CAT.targets.length; i++) {
      var t = CAT.targets[i];
      if (fw >= t.min && fw <= t.max) { return t; }
    }
    return null;
  }

  function targetById(id) {
    for (var i = 0; i < CAT.targets.length; i++) {
      if (CAT.targets[i].id === id) { return CAT.targets[i]; }
    }
    return null;
  }

  /* ---------- حالة الكاش ---------- */
  function cacheText() {
    if (!window.applicationCache) { return pill("الكاش: غير مدعوم", "g-pill--warn"); }
    var s = window.applicationCache.status;
    if (s === 0) { return pill("الكاش: غير مثبّت"); }
    if (s === 4) { return pill("الكاش: تحديث جاهز", "g-pill--on"); }
    if (s === 3) { return pill("الكاش: يُنزّل", "g-pill--on"); }
    return pill("الكاش: جاهز", "g-pill--on");
  }

  function renderStatus() {
    var box = $("mkStatus");
    if (!box) { return; }
    var fw = state.fw !== null ? String(state.fw)
      : (state.target ? state.target.label : "—");
    var engine = state.engine === "ready" ? pill("المحرك: جاهز", "g-pill--on")
      : state.engine === "loading" ? pill("المحرك: يعمل", "g-pill--on")
        : pill("المحرك: خامل");
    box.innerHTML = pill(fw) + cacheText() + engine;
  }

  /* ---------- رسم بطاقات الإصدارات ---------- */
  function renderCards() {
    var host = $("mkCards");
    if (!host) { return; }
    var html = "";
    for (var i = 0; i < CAT.targets.length; i++) {
      var t = CAT.targets[i];
      var active = state.target && state.target.id === t.id;
      var note = active ? (state.isPS4 ? "إصدار جهازك" : "معاينة") : (t.note || "");
      html += '<div class="g-card' + (active ? " g-card--active" : "") + '" ' +
        'data-target="' + t.id + '" tabindex="0" role="button">' +
        '<span class="g-card__fw">' + t.label + "</span>" +
        '<span class="g-card__tag">FIRMWARE</span>' +
        '<span class="g-card__note">' + note + "</span>" +
        "</div>";
    }
    host.innerHTML = html;

    var cards = host.getElementsByTagName("div");
    for (var k = 0; k < cards.length; k++) {
      if (!cards[k].getAttribute("data-target")) { continue; }
      cards[k].onclick = function () { select(this.getAttribute("data-target")); };
      cards[k].onkeydown = function (e) {
        if (e && (e.keyCode === 13 || e.keyCode === 32)) { select(this.getAttribute("data-target")); }
      };
    }
  }

  /* ---------- رسم البايلودات ---------- */
  function renderPayloads() {
    var host = $("mkPayloads");
    if (!host) { return; }
    var t = state.target;
    if (!t) {
      host.innerHTML = '<p class="g-lead">لم أتعرّف على إصدار الجهاز. اختر بطاقة إصدار يدوياً.</p>';
      return;
    }

    if (t.engine.mode !== "native") {
      var cacheBtn = t.engine.cachePage
        ? '<a class="g-btn" href="' + t.engine.cachePage + '">ثبّت حزمة الأوفلاين</a>'
        : "";
      host.innerHTML =
        '<div class="g-sec">' +
        '<h2 class="g-sec__title">محرّك ' + t.label + "</h2>" +
        '<p class="g-lead">' + (t.note || "") + "</p>" +
        '<a class="g-btn g-btn--gold" href="' + t.engine.page + '">افتح المحرّك</a>' +
        cacheBtn +
        "</div>";
      return;
    }

    var html = "";
    for (var g = 0; g < t.groups.length; g++) {
      var grp = t.groups[g];
      html += '<div class="g-sec"><h2 class="g-sec__title">' + grp.title + "</h2>";
      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        html += '<button class="g-item" data-file="' + it.file + '" data-label="' + it.label + '">' +
          it.label + "</button>";
      }
      html += "</div>";
    }
    html += '<div class="g-sec"><h2 class="g-sec__title">التحكّم</h2>' +
      '<button class="g-btn" id="mkBoot">تهيئة المحرّك</button>' +
      '<a class="g-btn" href="' + t.engine.fallback + '">المحرّك الكلاسيكي</a>' +
      "</div>";
    host.innerHTML = html;

    var items = host.getElementsByTagName("button");
    for (var j = 0; j < items.length; j++) {
      if (items[j].getAttribute("data-file")) {
        items[j].onclick = function () { use(this); };
      }
    }
    var boot = $("mkBoot");
    if (boot) { boot.onclick = function () { bootEngine(); }; }
  }

  /* ---------- اختيار إصدار ---------- */
  function select(id) {
    var t = targetById(id);
    if (!t) { return; }
    state.target = t;
    state.engine = "idle";
    state.pending = null;
    renderCards();
    renderPayloads();
    renderStatus();
    setBar("الإصدار المختار: <b>" + t.label + "</b> — " +
      (t.engine.mode === "native" ? "تشغيل مباشر من الواجهة" : "يُدار من محرّكه الكلاسيكي"));
  }

  /* ---------- تحميل المحرّك ---------- */
  function loadSeq(list, done) {
    var i = 0;
    function next() {
      if (i >= list.length) { done(); return; }
      var s = document.createElement("script");
      s.src = list[i++];
      s.onload = next;
      s.onerror = function () { setBar("تعذّر تحميل <b>" + s.src + "</b>"); };
      document.head.appendChild(s);
    }
    next();
  }

  function bootEngine() {
    var t = state.target;
    if (!t || t.engine.mode !== "native") { return; }
    if (state.engine !== "idle") { return; }

    state.engine = "loading";
    renderStatus();
    setBar("أُهيّئ المحرّك… لا تلمس الصفحة.");

    window.jbdone = function () {
      state.engine = "ready";
      renderStatus();
      setBar("المحرّك جاهز. اختر بايلوداً.");
      if (state.pending) {
        var p = state.pending;
        state.pending = null;
        send(p.file, p.label);
      }
    };
    window.allset = function () { };

    loadSeq(t.engine.scripts, function () {
      if (typeof window.poc !== "function") {
        state.engine = "idle";
        renderStatus();
        setBar("لم أجد دالة التشغيل في هذا المحرّك. استخدم <b>المحرّك الكلاسيكي</b>.");
        return;
      }
      setTimeout(function () {
        try { window.poc(); }
        catch (e) { state.engine = "idle"; renderStatus(); setBar("فشل المحرّك: " + e); }
      }, 60);
    });
  }

  /* ---------- إرسال بايلود ---------- */
  function use(btn) {
    var item = { file: btn.getAttribute("data-file"), label: btn.getAttribute("data-label") };
    if (state.engine === "ready") { send(item.file, item.label); return; }
    state.pending = item;
    bootEngine();
    if (state.engine === "idle") {
      setBar("هذا الإصدار يُدار من محرّكه الكلاسيكي. افتحه من الزر أعلاه.");
    }
  }

  function send(file, label) {
    if (!state.isPS4) { setBar("وضع المعاينة على الحاسوب — الاستغلال لا يعمل خارج الجهاز."); return; }
    if (!window.chain || !window.p) { setBar("المحرّك غير جاهز بعد."); return; }

    setBar("أجلب <b>" + label + "</b>…");
    var req = new XMLHttpRequest();
    req.responseType = "arraybuffer";
    req.open("GET", file);
    req.onreadystatechange = function () {
      if (req.readyState !== 4) { return; }
      if (req.status && req.status !== 200) {
        setBar("تعذّر جلب الملف (" + req.status + "): <b>" + file + "</b>");
        return;
      }
      try {
        var PLD = req.response;
        var buf = window.chain.syscall(477, 0, PLD.byteLength * 4, 7, 0x1002, -1, 0);
        var pl = window.p.array_from_address(buf, PLD.byteLength * 4);
        var padLen = 4 - (req.response.byteLength % 4) % 4;
        var tmp = new Uint8Array(req.response.byteLength + padLen);
        tmp.set(new Uint8Array(req.response), 0);
        pl.set(new Uint32Array(tmp.buffer), 0);
        var pthread = window.p.malloc(0x10);
        window.chain.call(window.libKernelBase.add32(window.OFFSET_lk_pthread_create), pthread, 0x0, buf, 0);
        setBar("<span class=\"g-log\">" + label + "</span> — أُرسل إلى النواة.");
      } catch (e) {
        setBar("فشل الإرسال: " + e);
      }
    };
    req.send();
  }

  /* ---------- الكاش ---------- */
  function wireCache() {
    var b = $("mkInstall");
    var app = window.applicationCache;

    if (b) {
      b.onclick = function () {
        if (!app) { setBar("هذا المتصفح لا يدعم التخزين المحلي."); return; }
        if (app.status === 0) { setBar("جارٍ تثبيت الحزمة… اترك الصفحة مفتوحة حتى تنتهي."); return; }
        try { app.update(); setBar("أتحقّق من وجود تحديث…"); }
        catch (e) { setBar("تعذّر التحقّق من التحديث: " + e); }
      };
    }
    if (!app) { return; }

    app.addEventListener("progress", function (e) {
      var pct = (e && e.total) ? Math.round(e.loaded / e.total * 100) : 0;
      setBar("تثبيت الحزمة: <b>" + pct + "%</b> — اترك الصفحة مفتوحة.");
      renderStatus();
    }, false);

    app.addEventListener("cached", function () {
      setBar('<span class="g-log">تم تثبيت الحزمة.</span> يمكنك فصل الشبكة وإعادة فتح الصفحة.');
      renderStatus();
    }, false);

    app.addEventListener("updateready", function () {
      setBar('<span class="g-log">تحديث جاهز.</span> أعد فتح الصفحة لتطبيقه.');
      renderStatus();
    }, false);

    app.addEventListener("noupdate", function () { renderStatus(); }, false);

    app.addEventListener("error", function () {
      setBar("تعذّر تثبيت الحزمة — تأكّد أن <b>gold.manifest</b> يُقدَّم كـ text/cache-manifest.");
      renderStatus();
    }, false);
  }

  /* ---------- العبارات ---------- */
  function startQuotes() {
    var q = $("mkQuote");
    if (!q) { return; }
    var i = 0;
    setInterval(function () {
      i = (i + 1) % QUOTES.length;
      q.innerHTML = QUOTES[i];
    }, 7000);
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    state.fw = detectFirmware();
    state.target = pickTarget(state.fw);

    if (!state.isPS4) {
      state.target = targetById("900");
      setBar("وضع المعاينة على الحاسوب — الواجهة تعمل، والاستغلال يحتاج البلايستيشن.");
    }

    renderCards();
    renderPayloads();
    renderStatus();
    startQuotes();
    wireCache();

    setInterval(renderStatus, 1500);

    if (state.isPS4 && state.target) {
      setBar("جهازك <b>" + state.target.label + "</b>. ثبّت الحزمة مرة واحدة ليعمل بلا إنترنت.");
    }
  }

  MK.select = select;
  MK.bootEngine = bootEngine;
  MK.state = state;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else {
    boot();
  }
})(window, document);
