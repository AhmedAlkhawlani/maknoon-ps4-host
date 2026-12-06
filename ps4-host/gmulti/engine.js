/* التفعيل التلقائي الذكي الشامل: 5.05 · 6.72 · 7.00 – 14.02
   6.72 يُوجَّه تلقائياً لصفحته المستقلة — بلا خلط أصولها في كاش gmulti. */
(function (w) {
  function detectedFw() {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    return m ? parseFloat(m[1]) : 0;
  }
  function go672() {
    /* تنقّل كامل إلى الباب المستقل. لا نضيف أي ملف من 672 إلى كاش gmulti. */
    var url = "../672/index.html";
    if (w.location && w.location.replace) { w.location.replace(url); }
    else { w.location.href = url; }
  }

  /* سلاسل 5.05 المستوردة تكتب في msgs وتستدعي success/fail. صفحة gmulti
     لا تعرّف success/fail، وبعض الكاشات القديمة لا تعرّف msgs؛ نوفّر
     الثلاثة قبل تحميل السلسلة حتى لا تتوقف عند آخر خطوة. */
  function ensureGlobals() {
    if (!w.msgs) {
      var el = document.getElementById ? document.getElementById("msgs") : null;
      w.msgs = el || { innerHTML: "", style: {} };
    }
    if (typeof w.success !== "function") { w.success = function () { }; }
    if (typeof w.fail !== "function") {
      w.fail = function (m) { w.MK_NOTE = String(m || ""); };
    }
  }

  /* بطاقة مكنون عبر BinLoader: تُنفَّذ في سياق GoldHEN لا في ساندبوكس
     المتصفح، فتنجح كتابة /user/data/maknoon_icon.png وتظهر الأيقونة.
     نجرّب 9090 (GoldHEN) ثم 9020 (BinLoader الكلاسيكي). */
  function postBin(file, done) {
    var r = new XMLHttpRequest();
    r.responseType = "arraybuffer";
    r.open("GET", file, true);
    r.onload = function () {
      if (r.status && r.status !== 200) { done(false); return; }
      var ports = [9090, 9020], i = 0;
      function next() {
        if (i >= ports.length) { done(false); return; }
        var port = ports[i++], p = new XMLHttpRequest(), fin = false;
        function finish(v) {
          if (fin) { return; }
          fin = true;
          if (v) { done(true); } else { next(); }
        }
        try {
          p.open("POST", "http://127.0.0.1:" + port + "/", true);
          p.setRequestHeader("Content-Type", "text/plain;charset=x-user-defined");
          p.onload = function () { finish(true); };
          p.onerror = function () { finish(false); };
          p.send(r.response);
        } catch (e) { finish(false); }
        setTimeout(function () { finish(false); }, 2500);
      }
      next();
    };
    r.onerror = function () { done(false); };
    r.send();
  }

  w.MK_INIT = function (done) {
    ensureGlobals();
    if (detectedFw() === 6.72) { go672(); done(false); return; }
    done();
  };
  w.MK_SEND = function (file, label, done) {
    ensureGlobals();
    if (detectedFw() === 6.72) { go672(); done(false); return; }
    if (file && file.indexOf("notify-") === 0) {
      postBin(file, done);
      return;
    }
    var fw = detectedFw();
    var src = null, mod = false, after = null;
    if (fw == 5.05 || fw == 5.07) { src = "505/exploit.js"; }
    else if (fw >= 7.00 && fw <= 8.52) { src = "700/alert.js"; mod = true; }
    else if (fw >= 9.00 && fw <= 9.60) { src = "900/alert.js"; mod = true; }
    else if (fw >= 10.00 && fw <= 11.02) { src = "css/main.js"; after = "doJb"; }
    else if (fw >= 11.50 && fw <= 11.52) { src = "slopkit/chain_lapse.js"; mod = true; }
    else if (fw >= 12.00 && fw <= 14.02) { src = "slopkit/jb.js"; mod = true; }
    if (!src) {
      w.MK_NOTE = (fw == 6.72)
        ? "جارٍ التوجيه إلى الصفحة الذهبية المستقلة لإصدار 6.72."
        : "الإصدار " + fw + " غير مدعوم في هذه السلسلة.";
      done(false); return;
    }
    var s = document.createElement("script");
    if (mod) { s.type = "module"; }
    s.src = src;
    s.onerror = function () { done(false); };
    s.onload = function () {
      /* 5.05/5.07: نُشغّل السلسلة صريحاً هنا عند الجاهزية — بلا مؤقّت
         مبكر أثناء تحميل الصفحة أو فحص الكاش. */
      if ((fw == 5.05 || fw == 5.07) && typeof w.exploit === "function") {
        try { w.exploit(); } catch (e) { }
      }
      if (after && typeof w[after] === "function") {
        setTimeout(function () { try { w[after](); } catch (e) { } }, 500);
      }
      done(true);
    };
    document.head.appendChild(s);
  };
})(window);
