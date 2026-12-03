/* 7.00 — 14.02 — السلاسل تُشغّل GoldHEN بنفسها */
(function (w) {
  w.MK_INIT = function (done) { done(); };
  w.MK_SEND = function (file, label, done) {
    /* بطاقة مكنون: سلاسل g2all لا تقرأ PLfile، فنرسل البايلود
       إلى binloader الخاص بـ GoldHEN على المنفذ 9090 بعد تفعيله. */
    if (file && file.indexOf("notify-") === 0) {
      var r = new XMLHttpRequest();
      r.responseType = "arraybuffer";
      r.open("GET", file, true);
      r.onload = function () {
        var p = new XMLHttpRequest();
        var fin = false;
        function finish(v) { if (fin) { return; } fin = true; done(v); }
        p.open("POST", "http://127.0.0.1:9090/", true);
        /* text/plain طلب بسيط: لا preflight، فيصل البايلود رغم أن
           المتصفح قد يمنع قراءة الرد عبر CORS — ونحن لا نحتاج الرد. */
        p.setRequestHeader("Content-Type", "text/plain;charset=x-user-defined");
        p.onload = function () { finish(true); };
        p.onerror = function () { finish(true); };
        try { p.send(r.response); } catch (e) { finish(false); }
        setTimeout(function () { finish(true); }, 3000);
      };
      r.onerror = function () { done(false); };
      r.send();
      return;
    }
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    var fw = m ? parseFloat(m[1]) : 0;
    var src = null, mod = false, after = null;
    if (fw == 5.05 || fw == 5.07) { src = "505/exploit.js"; }
    else if (fw >= 7.00 && fw <= 8.52) { src = "700/alert.js"; mod = true; }
    else if (fw >= 9.00 && fw <= 9.60) { src = "900/alert.js"; mod = true; }
    else if (fw >= 10.00 && fw <= 11.02) { src = "css/main.js"; after = "doJb"; }
    else if (fw >= 11.50 && fw <= 11.52) { src = "slopkit/chain_lapse.js"; mod = true; }
    else if (fw >= 12.00 && fw <= 14.02) { src = "slopkit/jb.js"; mod = true; }
    if (!src) {
      w.MK_NOTE = (fw == 6.72)
        ? "إصدار 6.72 له صفحته الذهبية الخاصة — ارجع إلى البوابة واختر 6.72."
        : "الإصدار " + fw + " غير مدعوم في هذه السلسلة.";
      done(false); return;
    }
    var s = document.createElement("script");
    if (mod) { s.type = "module"; }
    s.src = src;
    s.onerror = function () { done(false); };
    s.onload = function () {
      if (after && typeof w[after] === "function") {
        setTimeout(function () { try { w[after](); } catch (e) { } }, 500);
      }
      done(true);
    };
    document.head.appendChild(s);
  };
})(window);
