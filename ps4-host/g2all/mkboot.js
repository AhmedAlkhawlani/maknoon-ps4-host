/* مِفتاح مكنون — g2all boot gate
   ES5 خالص. لا يبدأ أي سلسلة استغلال قبل استقرار AppCache (IDLE).
   في الأوفلاين مع كاش مثبّت: حدث error يعني تأكيد الأوفلاين، لا فشلاً. */
(function () {
  var html = document.documentElement;
  var key = html && html.getAttribute ? html.getAttribute("data-mk-fw") : "";
  var uaFull = navigator.userAgent || "";
  var m = uaFull.match(/PlayStation 4[ /]([\d.]+)/i);
  var fw = m ? parseFloat(m[1]) : 0;
  var domReady = false;
  var wantBoot = false;
  var booted = false;
  var hadCache = false;
  var pending = "";
  var app = window.applicationCache || null;

  function msgEl() { return document.getElementById("msgs"); }

  function show(text) {
    pending = text;
    var el = msgEl();
    if (el) { el.innerHTML = text; pending = ""; }
  }

  function flush() {
    if (pending) {
      var el = msgEl();
      if (el) { el.innerHTML = pending; pending = ""; }
    }
  }

  function choose() {
    if (key === "505") { return { src: "505/exploit.js", type: "" }; }
    if (key === "700") { return { src: "700/alert.js", type: "module" }; }
    if (key === "900") { return { src: "900/alert.js", type: "module" }; }
    if (key === "css") { return { src: "css/main.js", type: "" }; }
    if (key === "slopkit") {
      if (fw === 11.5 || fw === 11.52) {
        return { src: "slopkit/chain_lapse.js", type: "module" };
      }
      return { src: "slopkit/jb.js", type: "module" };
    }
    return null;
  }

  function append() {
    if (booted) { return; }
    var c = choose();
    if (!c) { show("Unsupported Firmware"); return; }
    booted = true;
    var s = document.createElement("script");
    if (c.type) { s.type = c.type; }
    s.src = c.src;
    s.onerror = function () {
      show("Content not Found! - Clear Browser Data and Re-Install Cache ...");
    };
    if (key === "css") {
      s.onload = function () {
        setTimeout(function () {
          if (typeof window.doJb === "function") { window.doJb(); }
        }, 500);
      };
    }
    document.head.appendChild(s);
  }

  function maybeBoot() {
    if (domReady && wantBoot) { append(); }
  }

  function boot() {
    wantBoot = true;
    maybeBoot();
  }

  function offlineOrCached() {
    return hadCache || (app && app.status !== 0);
  }

  function onError() {
    if (offlineOrCached()) {
      show('<span class="good">تأكيد وضع الأوفلاين التام — الحزمة مثبّتة على الجهاز.</span>');
      boot();
      return;
    }
    show("تعذّر تثبيت الحزمة — امسح بيانات المتصفح وأعد فتحه…");
  }

  if (app) {
    hadCache = app.status !== 0;
    app.addEventListener("noupdate", function () {
      if (app.status === 1) { boot(); }
    }, false);
    app.addEventListener("cached", function () {
      show("تم تثبيت الكاش بنجاح — أغلق المتصفح وأعد فتحه");
    }, false);
    app.addEventListener("updateready", function () {
      show("تم تحديث الكاش — أغلق المتصفح وأعد فتحه");
    }, false);
    app.addEventListener("error", onError, false);
  }

  document.addEventListener("DOMContentLoaded", function () {
    domReady = true;
    flush();
    if (!app) { boot(); return; }
    var st = app.status;
    if (st === 1) { boot(); }
    else if (st === 0) { show("جارٍ تثبيت الحزمة…"); }
    else if (st === 2) { show("يتحقّق من الحزمة…"); }
    else if (st === 3) { show("جارٍ تنزيل الحزمة…"); }
    else if (st === 4) { show("تم تحديث الكاش — أغلق المتصفح وأعد فتحه"); }
    else if (st === 5) { show("الحزمة قديمة — أغلق المتصفح وأعد فتحه لتثبيت نسخة جديدة."); }
    maybeBoot();
  }, false);
})();
