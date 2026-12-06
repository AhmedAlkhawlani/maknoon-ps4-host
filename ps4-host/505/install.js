/* ============================================================
   مِفتاح مكنون — PS4 6.72 · آلة حالة التثبيت
   ES5 خالص. لا وعود، لا async، لا let/const.

   لماذا هذه الصفحة موجودة؟
   لأن حدث error في Application Cache لا يحمل أي تفاصيل:
   يقول «فشل» ولا يقول أي ملف ولا لماذا. فنتحقّق بأنفسنا
   قبل التثبيت، ونعرض النتيجة الحقيقية بدل التخمين.

   الترتيب: manifest → النوع → كل ملف → التثبيت → التأكيد.
   ولا إعادة توجيه، ولا history.go، ولا إعادة تحميل تلقائية.
   ============================================================ */
(function (window, document) {
  "use strict";

  var MANIFEST = "cache.manifest";
  var app = window.applicationCache;
  var entries = [];
  var finished = false;
  var watchdog = null;
  var tries = 0;

  function $(id) { return document.getElementById(id); }

  function bar(html) {
    var b = $("mkBar");
    if (b) { b.innerHTML = html; }
  }

  function fill(pct) {
    var f = $("mkFill");
    if (f) { f.style.width = Math.max(0, Math.min(100, pct)) + "%"; }
  }

  function step(n, cls, text) {
    var box = $("s" + n);
    var txt = $("s" + n + "t");
    if (box) {
      box.className = "step" + (cls ? " step--" + cls : "");
      var ico = box.getElementsByTagName("span")[0];
      if (ico) {
        ico.innerHTML = cls === "ok" ? "&#10003;" : cls === "bad" ? "&#10007;" : String(n);
      }
    }
    if (txt && text) { txt.innerHTML = text; }
  }

  function badge() {
    var box = $("mkStatus");
    if (!box || !app) { return; }
    var s = app.status;
    var label = s === 0 ? "غير مثبّت" : s === 3 ? "يُنزّل" : s === 4 ? "تحديث جاهز" : s === 5 ? "قديم" : "مثبّت";
    var cls = (s === 1 || s === 4) ? "pill--ok" : (s === 0 || s === 5) ? "pill--warn" : "pill--on";
    box.innerHTML = '<span class="pill">6.72</span><span class="pill ' + cls + '">الكاش: ' + label + "</span>";
  }

  /* ---------- طلب بسيط ---------- */
  function req(url, method, cb) {
    var x = null;
    try { x = new XMLHttpRequest(); } catch (e) { cb(-1, null, null); return; }
    try { x.open(method, url, true); } catch (e) { cb(-1, null, null); return; }
    x.onreadystatechange = function () {
      if (x.readyState !== 4) { return; }
      var ct = null;
      try { ct = x.getResponseHeader("Content-Type"); } catch (e) { ct = null; }
      var body = null;
      try { body = x.responseText; } catch (e) { body = null; }
      cb(x.status, ct, body);
    };
    try { x.send(null); } catch (e) { cb(-1, null, null); }
  }

  function abs(u) {
    var a = document.createElement("a");
    a.href = u;
    return a.href;
  }

  /* ---------- ١) قراءة الـ manifest ---------- */
  function readManifest() {
    step(1, "run", "أقرأ ملف الكاش…");
    req(MANIFEST, "GET", function (status, ct, body) {
      if (status !== 200 || !body) {
        step(1, "bad", "تعذّر قراءة <b>" + MANIFEST + "</b> (الرمز " + status + ").");
        fail("الملف نفسه غير موجود أو غير مقروء. تحقّق من الرابط.");
        return;
      }
      step(1, "ok", "قُرئ ملف الكاش.");
      checkMime(ct, body);
    });
  }

  /* ---------- ٢) فحص النوع ---------- */
  function checkMime(ct, body) {
    step(2, "run", "أتحقّق أن النوع text/cache-manifest…");
    var ok = ct && ct.toLowerCase().indexOf("cache-manifest") !== -1;

    if (!ok) {
      step(2, "bad", "النوع الحالي: <b dir=\"ltr\">" + (ct || "غير معروف") + "</b> — يجب أن يكون " +
        "<b dir=\"ltr\">text/cache-manifest</b>.");
      fail("المتصفح يرفض التثبيت لأن نوع الملف غير صحيح. " +
        "على شبكة المنزل استخدم <b>serve.py</b> فهو يضبط النوع تلقائياً. " +
        "أما على الاستضافة العامة فتأكّد أن المزوّد يقدّم <b>.manifest</b> بهذا النوع.");
      return;
    }

    step(2, "ok", "النوع صحيح: <b dir=\"ltr\">text/cache-manifest</b>.");
    entries = parse(body);
    if (!entries.length) {
      step(3, "bad", "لا مدخلات في ملف الكاش.");
      fail("ملف الكاش فارغ أو غير مقروء.");
      return;
    }
    preflight(0);
  }

  function parse(text) {
    var out = [];
    var lines = text.split(/\r?\n/);
    var mode = "cache";
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i].replace(/^\s+|\s+$/g, "");
      if (!s || s.charAt(0) === "#") { continue; }
      var up = s.toUpperCase();
      if (up === "CACHE MANIFEST") { continue; }
      if (up === "CACHE:") { mode = "cache"; continue; }
      if (up === "NETWORK:" || up === "FALLBACK:") { mode = "other"; continue; }
      if (mode !== "cache" || s === "*") { continue; }
      out.push(s);
    }
    return out;
  }

  /* ---------- ٣) فحص كل ملف على حدة ---------- */
  function preflight(i) {
    if (i === 0) {
      step(3, "run", "أفحص " + entries.length + " ملفاً…");
      var box = $("mkFiles");
      if (box) { box.style.display = "none"; box.innerHTML = ""; }
    }
    if (i >= entries.length) { step(3, "ok", "كل الملفات موجودة (" + entries.length + ")."); startCache(); return; }

    var rel = entries[i];
    var url = abs(rel);

    fill(Math.round((i / entries.length) * 100));

    req(url, "HEAD", function (status, ct, body) {
      /* بعض السيرفرات ترفض HEAD — نجرب GET قبل أن نحكم بالفشل. */
      if (status === 0 || status === 405 || status === 501 || status === -1) {
        req(url, "GET", function (s2) { report(i, rel, s2); });
        return;
      }
      report(i, rel, status);
    });
  }

  function report(i, rel, status) {
    var ok = status === 200 || status === 304;

    /* القائمة لا تُعرض إلا عند الفشل: عند النجاح يكفي العدّاد،
       ولا ندفع صفحة التلفاز إلى التمرير بلا داع. */
    if (!ok) {
      var box = $("mkFiles");
      if (box) {
        box.style.display = "block";
        box.innerHTML += '<div class="no">&#10007; ' + status + "  " + rel + "</div>";
      }
      step(3, "bad", "فشل: <b dir=\"ltr\">" + rel + "</b> (الرمز " + status + ").");
      fail("الملف <b dir=\"ltr\">" + rel + "</b> غير موجود (الرمز " + status + "). " +
        "هذا هو سبب فشل الكاش بالضبط — لا تعِد المحاولة قبل إصلاحه.");
      return;
    }

    step(3, "run", "أفحص الملفات… <b>" + (i + 1) + "/" + entries.length + "</b>");
    preflight(i + 1);
  }

  /* ---------- ٤) التثبيت ---------- */
  function startCache() {
    if (!app) {
      step(4, "bad", "هذا المتصفح لا يدعم التخزين المحلي.");
      fail("لا يوجد applicationCache في هذا المتصفح.");
      return;
    }

    step(4, "run", "أثبّت الحزمة… اترك الصفحة مفتوحة.");

    /* الحدّ من الدوران: ثلاث محاولات في الجلسة ثم توقّف واشرح. */
    try {
      tries = parseInt(window.sessionStorage.getItem("mkInsTries") || "0", 10) + 1;
      window.sessionStorage.setItem("mkInsTries", String(tries));
    } catch (e) { tries = 1; }

    if (tries > 3) {
      step(4, "bad", "توقّفت بعد ثلاث محاولات في هذه الجلسة.");
      fail("الكاش عالق في المتصفح. امسح بيانات المتصفح (Clear Browser Data) " +
        "ثم أعد فتح الصفحة مرة واحدة — لا تكرّر التثبيت.");
      return;
    }

    if (app.status === 0 || app.status === 1) {
      try { app.update(); } catch (e) { /* التحميل التلقائي كافٍ */ }
    }

    if (watchdog) { clearTimeout(watchdog); }
    watchdog = setTimeout(function () {
      if (finished) { return; }
      step(4, "bad", "لم يصل أي حدث من المتصفح خلال دقيقتين.");
      fail("المتصفح لم يبدأ التثبيت. تأكّد من الاتصال ثم أعد فتح الصفحة.");
    }, 120000);
  }

  /* ---------- ٥) التأكيد ---------- */
  function verify() {
    if (finished) { return; }
    finished = true;
    if (watchdog) { clearTimeout(watchdog); }

    var s = app ? app.status : 0;
    if (s === 1 || s === 4) {
      step(5, "ok", "الكاش مثبّت وجاهز.");
      fill(100);
      badge();
      bar('<span class="good">تم التثبيت بنجاح.</span> افصل الإنترنت، أغلق المتصفح، ثم أعد فتحه — ' +
        "ستعمل الصفحة كاملة بلا شبكة.");
      var retry = $("mkRetry");
      if (retry) { retry.style.display = "none"; }
    } else {
      step(5, "bad", "المتصفح يقول إن الكاش غير مثبّت (الحالة " + s + ").");
      fail("التنزيل لم يكتمل. امسح بيانات المتصفح وأعد المحاولة مرة واحدة، " +
        "أو تحقّق من أن كل الملفات تُقدَّم من نفس العنوان.");
    }
  }

  function fail(msg) {
    if (finished) { return; }
    finished = true;
    if (watchdog) { clearTimeout(watchdog); }
    bar('<span class="bad">لم يكتمل التثبيت.</span> ' + msg);
    badge();
  }

  /* ---------- أحداث المتصفح ---------- */
  function wire() {
    if (!app) { return; }

    app.addEventListener("progress", function (e) {
      var pct = (e && e.total) ? Math.round(e.loaded / e.total * 100) : 0;
      step(4, "run", "أثبّت الحزمة: <b>" + pct + "%</b> — اترك الصفحة مفتوحة.");
      fill(pct);
    }, false);

    app.addEventListener("cached", function () {
      step(4, "ok", "نُزّلت الحزمة.");
      verify();
    }, false);

    app.addEventListener("updateready", function () {
      step(4, "ok", "الحزمة محدّثة.");
      verify();
    }, false);

    app.addEventListener("noupdate", function () {
      step(4, "ok", "الحزمة موجودة ومحدّثة.");
      verify();
    }, false);

    app.addEventListener("error", function () {
      if (finished) { return; }
      step(4, "bad", "رفض المتصفح تثبيت الحزمة.");
      fail("الملفات كلها موجودة والنوع صحيح، لكن المتصفح رفض التثبيت. " +
        "الأسباب المعتادة: مساحة الكاش ممتلئة، أو انقطاع أثناء التنزيل. " +
        "امسح بيانات المتصفح ثم أعد المحاولة مرة واحدة.");
    }, false);
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    badge();
    wire();

    var retry = $("mkRetry");
    if (retry) {
      retry.onclick = function () {
        finished = false;
        try { window.sessionStorage.setItem("mkInsTries", "0"); } catch (e) { }
        fill(0);
        var box = $("mkFiles");
        if (box) { box.style.display = "none"; box.innerHTML = ""; }
        step(1, "", "أقرأ ملف الكاش…");
        step(2, "", "أتحقّق أن النوع text/cache-manifest…");
        step(3, "", "أفحص كل ملف على حدة…");
        step(4, "", "أثبّت الحزمة في المتصفح…");
        step(5, "", "أتأكّد أن الكاش صار جاهزاً فعلاً…");
        readManifest();
      };
    }

    /* إن كان الكاش مثبّتاً سلفاً فلا داعي للفحص الكامل. */
    if (app && (app.status === 1 || app.status === 4)) {
      step(1, "ok", "ملف الكاش مقروء.");
      step(2, "ok", "النوع صحيح.");
      step(3, "ok", "الملفات مكاشة سلفاً.");
      step(4, "ok", "الحزمة موجودة.");
      verify();
      return;
    }

    readManifest();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else {
    boot();
  }
})(window, document);
