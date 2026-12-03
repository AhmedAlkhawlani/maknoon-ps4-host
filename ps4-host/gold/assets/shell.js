/* ============================================================
   مفتاح مكنون — الإصدار الذهبي · نواة الواجهة
   ES5 خالص: بلا let/const، بلا arrow، بلا Promise، بلا قوالب نصية.
   لا تلمس أي ملف من الإصدار القديم — تقرأ محرّكاته فقط.

   طبقة المحوّلات (ADAPTERS) هي الفكرة:
   كل محرّك يعرّف حمولته بصيغة مختلفة، فنوحّدها هنا مرة واحدة
   بدل ستّين دالة load_xxx مكرّرة في الإصدار القديم.
   ============================================================ */
(function (window, document) {
  "use strict";

  var CAT = window.MK_CATALOG || { targets: [] };
  var MK = window.MK = {};

  var state = { fw: null, target: null, engine: "idle", pending: null, isPS4: false };

  /* فهرس البايلودات المعروضة حالياً — يسمح بعنصر واحد يختار من عدة ملفات. */
  var ITEMS = {};

  function $(id) { return document.getElementById(id); }
  function setBar(html) { var b = $("mkBar"); if (b) { b.innerHTML = html; } }

  function pill(text, cls) {
    return '<span class="g-pill' + (cls ? " " + cls : "") + '">' + text + "</span>";
  }

  /* ============================================================
     طبقة المحوّلات — عقد موحّد فوق ثلاثة محرّكات مختلفة
     ============================================================ */

  var ADAPTERS = {

    /* ---- 9.00 : سلسلة webkit + kexploit، ثم pthread_create ---- */
    "900": {
      label: "9.00",
      boot: function (eng, done) {
        window.jbdone = function () { done(); };
        loadSeq(eng.scripts, function () {
          if (typeof window.poc !== "function") { setBar("لم أجد poc() في محرّك 9.00."); return; }
          try { window.poc(); } catch (e) { setBar("فشل المحرّك: " + e); }
        });
      },
      send: function (file, label, done) {
        if (!window.chain || !window.p) { setBar("المحرّك غير جاهز."); return; }
        var req = new XMLHttpRequest();
        req.responseType = "arraybuffer";
        req.open("GET", file);
        req.onreadystatechange = function () {
          if (req.readyState !== 4) { return; }
          if (req.status && req.status !== 200) { setBar("تعذّر جلب الملف (" + req.status + ")"); return; }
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
            done(label);
          } catch (e) { setBar("فشل الإرسال: " + e); }
        };
        req.send();
      }
    },

    /* ---- 5.05 : الشلّكود يُكتب إلى عنوان ثابت ثم fcall ---- */
    "505": {
      label: "5.05",
      boot: function (eng, done) {
        loadSeq(eng.scripts, function () {
          if (typeof window.exploit !== "function") { setBar("لم أجد exploit() في محرّك 5.05."); return; }
          try { window.exploit(); } catch (e) { setBar("فشل المحرّك: " + e); }
          waitFor(["p", "int64"], done);
        });
      },
      send: function (file, label, done) {
        if (!window.p || !window.int64) { setBar("المحرّك غير جاهز."); return; }
        var req = new XMLHttpRequest();
        req.responseType = "arraybuffer";
        req.open("GET", file);
        req.onreadystatechange = function () {
          if (req.readyState !== 4) { return; }
          if (req.status && req.status !== 200) { setBar("تعذّر جلب الملف (" + req.status + ")"); return; }
          try {
            var padLen = 4 - (req.response.byteLength % 4) % 4;
            var tmp = new Uint8Array(req.response.byteLength + padLen);
            tmp.set(new Uint8Array(req.response), 0);
            var shellcode = new Uint32Array(tmp.buffer);
            var addr = new window.int64(0x26100000, 0x00000009);
            window.p.syscall(477, addr, 0x300000, 7, 0x41000, -1, 0);
            for (var i = 0; i < shellcode.length; i++) {
              window.p.write4(addr.add32(0x100000 + i * 4), shellcode[i]);
            }
            window.p.fcall(addr);
            for (var x = 0; x < 0x300000; x += 8) { window.p.write8(addr.add32(x), 0); }
            done(label);
          } catch (e) { setBar("فشل الإرسال: " + e); }
        };
        req.send();
      }
    },

    /* ---- 6.72 : jailbreak() تحمل السلسلة والبايلود معاً — دفعة واحدة ---- */
    "672": {
      label: "6.72",
      oneshot: true,
      run: function (eng, file, label, done) {
        loadSeq(eng.scripts, function () {
          if (typeof window.jailbreak !== "function") { setBar("لم أجد jailbreak() في محرّك 6.72."); return; }
          window.PLfile = file;
          window.LoadedMSG = label;
          try { window.jailbreak(); done(label); } catch (e) { setBar("فشل المحرّك: " + e); }
        });
      }
    },
    /* ---- 7.00 — 14.02 : سلاسل g2all تُشغّل نفسها، فلا قائمة بايلودات ---- */
    "chain": {
      label: "multi",
      run: function (eng, fw, done) {
        var ch = pickChain(eng, fw);
        if (!ch) { setBar("لا توجد سلسلة معروفة لهذا الإصدار."); return; }
        var s = document.createElement("script");
        if (ch.module) { s.type = "module"; }
        s.src = ch.src;
        s.onerror = function () { setBar("تعذّر تحميل السلسلة: <b>" + ch.src + "</b>"); };
        s.onload = function () {
          setBar('<span class="g-log">' + ch.label + "</span> — السلسلة تعمل.");
          announce("GoldHEN — " + ch.label);
          autoNotify("GoldHEN");
          if (ch.after && typeof window[ch.after] === "function") {
            setTimeout(function () { try { window[ch.after](); } catch (e) { } }, 500);
          }
        };
        document.head.appendChild(s);
        done(ch.label);
      }
    }
  };

  function pickChain(eng, fw) {
    var list = eng.chains || [];
    /* في المعاينة (بلا جهاز) نعرض أول سلسلة للتوضيح فقط. */
    if (fw === null) { return list.length ? list[0] : null; }
    for (var i = 0; i < list.length; i++) {
      if (fw >= list[i].min && fw <= list[i].max) { return list[i]; }
    }
    /* لا نُسقط على أول سلسلة: إصدار غير مغطّى يجب أن يُقال صراحةً. */
    return null;
  }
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

  function waitFor(globals, done) {
    var tries = 0;
    var t = setInterval(function () {
      var ok = true;
      for (var i = 0; i < globals.length; i++) {
        if (typeof window[globals[i]] === "undefined") { ok = false; }
      }
      if (ok) { clearInterval(t); done(); return; }
      if (++tries > 100) { clearInterval(t); setBar("انتهت مهلة تهيئة المحرّك."); }
    }, 300);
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
    var fw = state.fw !== null ? String(state.fw) : (state.target ? state.target.label : "—");
    var engine = state.engine === "ready" ? pill("المحرك: جاهز", "g-pill--on")
      : state.engine === "loading" ? pill("المحرك: يعمل", "g-pill--on")
        : pill("المحرك: خامل");
    box.innerHTML = pill(fw) + cacheText() + engine;
  }

  /* ---------- البطاقات ---------- */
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

  /* ---------- البايلودات ---------- */
  function renderPayloads() {
    var host = $("mkPayloads");
    if (!host) { return; }
    var t = state.target;
    if (!t) {
      host.innerHTML = '<p class="g-lead">لم أتعرّف على إصدار الجهاز. اختر بطاقة إصدار يدوياً.</p>';
      return;
    }

    if (t.engine.mode === "handoff") {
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

    if (t.engine.mode === "chain") {
      var ch = pickChain(t.engine, state.fw);
      host.innerHTML =
        '<div class="g-sec">' +
        '<h2 class="g-sec__title">السلسلة المناسبة</h2>' +
        '<p class="g-lead">' +
        (ch ? '<span dir="ltr">' + ch.label + "</span> · " + ch.src.split("/").pop()
            : "لا سلسلة معروفة لهذا الإصدار") +
        "</p>" +
        '<button class="g-btn g-btn--gold" id="mkChain">تشغيل السلسلة</button>' +
        '<a class="g-btn" href="' + t.engine.fallback + '">المحرّك الكلاسيكي</a>' +
        '<div class="g-bar" style="text-align:center">سلاسل 7.00 — 14.02 تُحمّل GoldHEN بنفسها، فلا قائمة بايلودات منفصلة.</div>' +
        "</div>";
      var cb = $("mkChain");
      if (cb) { cb.onclick = runChain; }
      return;
    }

    var oneshot = t.engine.mode === "oneshot";
    var html = "";
    ITEMS = {};
    for (var g = 0; g < t.groups.length; g++) {
      var grp = t.groups[g];
      html += '<div class="g-sec"><h2 class="g-sec__title">' + grp.title + "</h2>";
      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        ITEMS[it.id] = it;
        html += '<button class="g-item" data-id="' + it.id + '">' + it.label + "</button>";
      }
      html += "</div>";
    }
    html += '<div class="g-sec"><h2 class="g-sec__title">التحكّم</h2>';
    if (!oneshot) {
      html += '<button class="g-btn" id="mkBoot">تهيئة المحرّك</button>';
    }
    html += '<a class="g-btn" href="' + t.engine.fallback + '">المحرّك الكلاسيكي</a></div>';

    if (oneshot) {
      html += '<div class="g-bar" style="text-align:center">هذا المحرّك يشغّل السلسلة والبايلود معاً — كل ضغطة تعيد التشغيل من البداية.</div>';
    }
    host.innerHTML = html;

    var items = host.getElementsByTagName("button");
    for (var j = 0; j < items.length; j++) {
      if (items[j].getAttribute("data-id")) {
        items[j].onclick = function () { use(this.getAttribute("data-id")); };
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
      (t.engine.mode === "handoff" ? "يُدار من محرّكه الكلاسيكي" : "تشغيل مباشر من الواجهة"));
  }

  /* ---------- المحرّك ---------- */
  function adapterFor(t) { return ADAPTERS[t.engine.adapter] || null; }

  function bootEngine() {
    var t = state.target;
    if (!t || t.engine.mode !== "native") { return; }
    if (state.engine !== "idle") { return; }

    var ad = adapterFor(t);
    if (!ad || !ad.boot) { setBar("لا يوجد محوّل لهذا المحرّك."); return; }

    state.engine = "loading";
    renderStatus();
    setBar("أُهيّئ محرّك " + t.label + "… لا تلمس الصفحة.");

    ad.boot(t.engine, function () {
      state.engine = "ready";
      renderStatus();
      setBar("المحرّك جاهز. اختر بايلوداً.");
      if (state.pending) {
        var p = state.pending;
        state.pending = null;
        send(p.file, p.label);
      }
    });
  }

  function use(id) {
    var t = state.target;
    var it = ITEMS[id];
    if (!t || !it) { return; }

    /* عنصر واحد قد يمثّل عدة ملفات (بطاقة مكنون): نختار واحداً عشوائياً. */
    var file = it.file;
    if (it.random && it.random.length) {
      file = it.random[Math.floor(Math.random() * it.random.length)];
    }
    var label = it.label;

    if (t.engine.mode === "oneshot") {
      var ad = adapterFor(t);
      if (!ad || !ad.run) { setBar("لا يوجد محوّل لهذا المحرّك."); return; }
      if (!state.isPS4) { setBar("وضع المعاينة على الحاسوب — الاستغلال لا يعمل خارج الجهاز."); return; }
      setBar("أشغّل <b>" + label + "</b> عبر محرّك " + t.label + "…");
      ad.run(t.engine, file, label, function (l) {
        setBar('<span class="g-log">' + l + "</span> — أُرسل.");
        announce(l);
        autoNotify(l);
      });
      return;
    }

    if (state.engine === "ready") { send(file, label); return; }
    state.pending = { file: file, label: label };
    bootEngine();
  }

  function send(file, label) {
    var t = state.target;
    if (!state.isPS4) { setBar("وضع المعاينة على الحاسوب — الاستغلال لا يعمل خارج الجهاز."); return; }
    var ad = adapterFor(t);
    if (!ad || !ad.send) { setBar("لا يوجد محوّل إرسال لهذا المحرّك."); return; }
    setBar("أجلب <b>" + label + "</b>…");
    ad.send(t.engine, file, label, function (l) {
      setBar('<span class="g-log">' + l + "</span> — أُرسل إلى النواة.");
      announce(l);
      autoNotify(l);
    });
  }

  function runChain() {
    var t = state.target;
    if (!t || t.engine.mode !== "chain") { return; }
    if (!state.isPS4) { setBar("وضع المعاينة على الحاسوب — الاستغلال لا يعمل خارج الجهاز."); return; }
    var ad = ADAPTERS["chain"];
    if (!ad) { setBar("لا يوجد محوّل سلاسل."); return; }
    var ch = pickChain(t.engine, state.fw);
    if (!ch) { setBar("لا سلسلة معروفة لهذا الإصدار."); return; }
    setBar("أشغّل سلسلة <b>" + ch.label + "</b>… لا تلمس الصفحة.");
    ad.run(t.engine, state.fw, function () { });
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

  /* ---------- إشعار النجاح ---------- */
  var toastTimer = null;

  /* خمسة تصاميم وخمس نبرات — يُختار أحدهما عشوائياً عند كل نجاح،
     أو يُثبَّت تصميم من gold/toast-lab.html ويُحفظ في localStorage. */
  var VARIANTS = ["v1", "v2", "v3", "v4", "v5"];

  var TONES = [
    { ok: "تم التفعيل بنجاح", role: "لصيانة وتعبئة ألعاب البلايستيشن", bye: "مع تحياتي" },
    { ok: "الجهاز مفتوح — طاب لعبك", role: "صيانة وتعبئة ألعاب البلايستيشن", bye: "بكل سرور" },
    { ok: "جاهز", role: "لصيانة وتعبئة ألعاب البلايستيشن", bye: "مع أطيب التحيات" },
    { ok: "أُذِن للجهاز بالانفتاح", role: "لصيانة وتعبئة ألعاب البلايستيشن", bye: "وتقبّل الله" },
    { ok: "تمّ — بلا عناء", role: "صيانة وتعبئة ألعاب البلايستيشن", bye: "في خدمتك" }
  ];

  function pickVariant() {
    var pinned = null;
    try { pinned = window.localStorage.getItem("mkToastStyle"); } catch (e) { }
    if (pinned && pinned !== "random") { return pinned; }
    return VARIANTS[Math.floor(Math.random() * VARIANTS.length)];
  }

  function setLine(root, cls, text) {
    var els = root.getElementsByClassName(cls);
    if (els.length) { els[0].innerHTML = text; }
  }

  function hideToast() {
    var t = $("mkToast");
    if (t) { t.className = "g-toast"; }
  }

  function announce(label) {
    var t = $("mkToast");
    if (!t) { return; }

    var tone = TONES[Math.floor(Math.random() * TONES.length)];
    t.className = "g-toast g-toast--" + pickVariant() + " g-toast--in";
    setLine(t, "g-toast__title", label || "GoldHEN");
    setLine(t, "g-toast__ok", tone.ok);
    setLine(t, "g-toast__role", tone.role);
    setLine(t, "g-toast__bye", tone.bye);

    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(hideToast, 9000);
  }

  /* ---------- الإشعار التلقائي بعد GoldHEN ---------- */
  /* يُرسل «بطاقة مكنون» مرة واحدة بعد نجاح GoldHEN، بمهلة تسمح
     للسلسلة بالاستقرار. الزر اليدوي يبقى كما هو.
     محرّك 6.72 مستثنى عمداً: كل بايلود فيه يعيد السلسلة كاملة،
     وإعادة تشغيلها تلقائياً تهدّد استقرار الجهاز — فيكتفى بالكارت
     البصري الذي يظهر عبر announce(). */
  function autoNotify(label) {
    if (!/goldhen/i.test(label || "")) { return; }
    var t = state.target;
    if (t && t.engine.mode === "oneshot") { return; }
    setTimeout(function () {
      var card = ITEMS["maknoon-card"];
      if (!card || !card.random || !card.random.length) { return; }
      send(card.random[Math.floor(Math.random() * card.random.length)], card.label);
    }, 4000);
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    state.fw = detectFirmware();
    state.target = pickTarget(state.fw);

    // ?fw=505 يفرض الإصدار — مفيد للمعاينة، أو إذا لم يُعرَف الجهاز من الـUA.
    var forced = (window.location.search || "").match(/[?&]fw=([0-9a-z]+)/i);
    if (forced) {
      var ft = targetById(forced[1]);
      if (ft) { state.target = ft; }
    } else if (!state.isPS4) {
      state.target = targetById("900");
      setBar("وضع المعاينة على الحاسوب — الواجهة تعمل، والاستغلال يحتاج البلايستيشن.");
    }

    renderCards();
    renderPayloads();
    renderStatus();
    wireCache();
    setInterval(renderStatus, 1500);

    var toast = $("mkToast");
    if (toast) { toast.onclick = hideToast; }

    // ?toast=GoldHEN لمعاينة الإشعار على الحاسوب — لا يظهر إلا بعد نجاح حقيقي على الجهاز.
    var preview = (window.location.search || "").match(/[?&]toast=([^&]+)/i);
    if (preview) {
      setTimeout(function () {
        if (toast) { toast.style.webkitTransition = "none"; toast.style.transition = "none"; }
        announce(decodeURIComponent(preview[1]));
      }, 500);
    }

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
