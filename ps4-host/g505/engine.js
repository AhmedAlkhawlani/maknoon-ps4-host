/* 5.05 — shellcode يُكتب ثم fcall
   ES5 خالص: لا arrow ولا let/const — متصفح PS4 قديم. */
(function (w) {
  /* سلاسل 5.05 المستوردة تكتب في msgs وتستدعي success/fail. صفحة g505
     لا تعرّف success/fail، وبعض الكاشات القديمة لا تعرّف msgs؛ نوفّر
     الثلاثة قبل تحميل exploit.js حتى لا تتوقف السلسلة عند آخر خطوة. */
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

  function loadSeq(list, done) {
    var i = 0;
    function next() {
      if (i >= list.length) { done(); return; }
      var s = document.createElement("script");
      s.src = list[i++];
      s.onload = next;
      s.onerror = function () { done(); };
      document.head.appendChild(s);
    }
    next();
  }

  /* ينتظر ظهور المتغيّرات التي تُنشئها السلسلة. يمرّر ok=true/false حتى
     يعرف المستدعي إن كانت السلسلة جاهزة فعلاً أم انتهت المهلة. */
  function waitFor(names, done, limit) {
    var t = 0, max = limit || 100, n = setInterval(function () {
      var ok = true;
      for (var i = 0; i < names.length; i++) {
        if (typeof w[names[i]] === "undefined") { ok = false; }
      }
      if (ok) { clearInterval(n); done(true); return; }
      if (++t > max) { clearInterval(n); done(false); }
    }, 300);
  }

  function send(file, done) {
    var req = new XMLHttpRequest();
    req.responseType = "arraybuffer";
    req.open("GET", file);
    req.onreadystatechange = function () {
      if (req.readyState !== 4) { return; }
      if (req.status && req.status !== 200) { done(false); return; }
      try {
        var pad = 4 - (req.response.byteLength % 4) % 4;
        var tmp = new Uint8Array(req.response.byteLength + pad);
        tmp.set(new Uint8Array(req.response), 0);
        var sc = new Uint32Array(tmp.buffer);
        var addr = new w.int64(0x26100000, 0x00000009);
        w.p.syscall(477, addr, 0x300000, 7, 0x41000, -1, 0);
        for (var i = 0; i < sc.length; i++) { w.p.write4(addr.add32(0x100000 + i * 4), sc[i]); }
        w.p.fcall(addr);
        /* تفريغ منطقة الحقن كما يفعل 505/index.html الكلاسيكي: يمنع
           تراكم بقايا البايلود في ذاكرة 5.05 عند كل إرسال. */
        for (var j = 0; j < 0x300000; j += 8) { w.p.write8(addr.add32(j), 0); }
        done(true);
      } catch (e) { done(false); }
    };
    req.send();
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
    loadSeq(["exploit.js"], function () { waitFor(["p", "int64"], done); });
  };

  w.MK_SEND = function (file, label, done) {
    ensureGlobals();
    if (file && file.indexOf("notify-") === 0) {
      postBin(file, function (ok) {
        if (ok) { done(true); return; }
        /* احتياط: تنفيذ مباشر بلا أيقونة إن كان المنفذان مغلقين. */
        send(file, done);
      });
      return;
    }
    /* إن لم تكن السلسلة أنهت عملها بعد ننتظرها (حتى 9 ثوانٍ) بدل إعلان
       «تعذّرت السلسلة» فوراً — الضغط المبكر كان يسبب هذا الخطأ. */
    if (!w.p || !w.int64) {
      waitFor(["p", "int64"], function (ok) {
        if (ok) { send(file, done); } else { done(false); }
      }, 30);
      return;
    }
    send(file, done);
  };
})(window);
