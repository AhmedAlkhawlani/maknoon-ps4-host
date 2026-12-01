/* 7.00 — 14.02 — السلاسل تُشغّل GoldHEN بنفسها */
(function (w) {
  w.MK_INIT = function (done) { done(); };
  w.MK_SEND = function (file, label, done) {
    var m = navigator.userAgent.match(/PlayStation 4[ \/]([\d.]+)/i);
    var fw = m ? parseFloat(m[1]) : 0;
    var src = null, mod = false, after = null;
    if (fw >= 7.00 && fw <= 8.52) { src = "700/alert.js"; mod = true; }
    else if (fw >= 10.00 && fw <= 11.02) { src = "css/main.js"; after = "doJb"; }
    else if (fw >= 11.50 && fw <= 11.52) { src = "slopkit/chain_lapse.js"; mod = true; }
    else if (fw >= 12.00 && fw <= 14.02) { src = "slopkit/jb.js"; mod = true; }
    if (!src) { done(false); return; }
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
