#!/usr/bin/env python3
"""يبني الصفحات الذهبية للإصدارات المتبقية من قالب 6.72.

قاعدة صارمة: لا تلمس أي ملف قديم. كل صفحة جديدة مجلدها الخاص،
بجذر واحد، وبلا مسار `../` في الكاش. القديم (505/ 900v3/ g2all/)
يبقى كما هو تماماً.

الاستخدام: python3 _brand/gold/build_versions.py  (يكتب داخل ps4-host/)
"""

import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# منظومة PS4 انتقلت إلى ps4-host/ — الهوية _brand/ بقيت في الجذر.
PS4 = os.path.join(ROOT, "ps4-host")
SRC = os.path.join(PS4, "672")
TPL = os.path.dirname(os.path.abspath(__file__))

CARDS = ["notify-v%d.bin" % i for i in range(1, 6)]

VERSIONS = {
    "g900": {
        "fw": "9.00",
        "label": "GoldHEN v2.4b18.14",
        "file": "goldhen_2.4b18.14.bin",
        "classic": "../900v3/index.html",
        "engine": ["int64.js", "rop.js", "kexploit.js", "webkit.js"],
        "copy": [("900v3/" + s, s) for s in ["int64.js", "rop.js", "kexploit.js", "webkit.js"]] +
                [("900v3/goldhen_2.4b18.14.bin", "goldhen_2.4b18.14.bin")],
    },
    "g505": {
        "fw": "5.05",
        "label": "GoldHEN v2.4b18.14",
        "file": "goldhen_2.4b18.14.bin",
        "classic": "../505/index.html",
        "engine": ["exploit.js"],
        "copy": [("505/exploit.js", "exploit.js"),
                 ("505/goldhen_2.4b18.14.bin", "goldhen_2.4b18.14.bin")],
    },
    "gmulti": {
        "fw": "7 — 14",
        "label": "GoldHEN",
        "file": "",
        "classic": "../g2all/index.html",
        "engine": [],
        "copy": [("g2all/700", "700"), ("g2all/900", "900"),
                 ("g2all/505", "505"), ("g2all/css", "css"),
                 ("g2all/slopkit", "slopkit")],
    },
}

ENGINE_900 = r'''/* 9.00 — سلسلة webkit/kexploit ثم pthread_create */
(function (w) {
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
  w.MK_INIT = function (done) {
    w.jbdone = function () { done(); };
    loadSeq(["int64.js", "rop.js", "kexploit.js", "webkit.js"], function () {
      if (typeof w.poc !== "function") { return; }
      try { w.poc(); } catch (e) { }
    });
  };
  w.MK_SEND = function (file, label, done) {
    if (!w.chain || !w.p) { done(false); return; }
    var req = new XMLHttpRequest();
    req.responseType = "arraybuffer";
    req.open("GET", file);
    req.onreadystatechange = function () {
      if (req.readyState !== 4) { return; }
      if (req.status && req.status !== 200) { done(false); return; }
      try {
        var PLD = req.response;
        var buf = w.chain.syscall(477, 0, PLD.byteLength * 4, 7, 0x1002, -1, 0);
        var pl = w.p.array_from_address(buf, PLD.byteLength * 4);
        var pad = 4 - (req.response.byteLength % 4) % 4;
        var tmp = new Uint8Array(req.response.byteLength + pad);
        tmp.set(new Uint8Array(req.response), 0);
        pl.set(new Uint32Array(tmp.buffer), 0);
        var pthread = w.p.malloc(0x10);
        w.chain.call(w.libKernelBase.add32(w.OFFSET_lk_pthread_create), pthread, 0, buf, 0);
        done(true);
      } catch (e) { done(false); }
    };
    req.send();
  };
})(window);
'''

ENGINE_505 = r'''/* 5.05 — shellcode يُكتب ثم fcall */
(function (w) {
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
  function waitFor(names, done) {
    var t = 0, n = setInterval(function () {
      var ok = true;
      for (var i = 0; i < names.length; i++) {
        if (typeof w[names[i]] === "undefined") { ok = false; }
      }
      if (ok) { clearInterval(n); done(); return; }
      if (++t > 100) { clearInterval(n); }
    }, 300);
  }
  w.MK_INIT = function (done) {
    loadSeq(["exploit.js"], function () { waitFor(["p", "int64"], done); });
  };
  w.MK_SEND = function (file, label, done) {
    if (!w.p || !w.int64) { done(false); return; }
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
        done(true);
      } catch (e) { done(false); }
    };
    req.send();
  };
})(window);
'''

ENGINE_MULTI = r'''/* 7.00 — 14.02 — السلاسل تُشغّل GoldHEN بنفسها */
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
'''

ENGINES = {"g900": ENGINE_900, "g505": ENGINE_505, "gmulti": ENGINE_MULTI}


def manifest_builder(folder, files):
    lines = []
    for f in files:
        lines.append('    "%s",' % f)
    return '''#!/usr/bin/env python3
"""كاش صفحة @@FOLDER@@ المستقلة — مولّد آلياً بلا مسارات خارجة."""
import hashlib, os, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = [
@@FILES@@
]

def main():
    miss = [f for f in FILES if not os.path.isfile(os.path.join(BASE, f))]
    if miss:
        print("ناقص:", miss); return 1
    h = hashlib.sha256()
    total = 0
    for f in FILES:
        h.update(f.encode()); h.update(b"\\0")
        p = os.path.join(BASE, f)
        total += os.path.getsize(p)
        with open(p, "rb") as fh:
            while True:
                c = fh.read(65536)
                if not c: break
                h.update(c)
        h.update(b"\\0")
    b = h.hexdigest()[:8]
    out = ["CACHE MANIFEST", "# مفتاح مكنون — @@FOLDER@@", "# build=" + b,
           "# python3 tools/build_manifest.py", "CACHE:"] + FILES + ["", "NETWORK:", "*", ""]
    open(os.path.join(BASE, "cache.manifest"), "w", encoding="utf-8", newline="\\n").write("\\n".join(out))
    print("build=" + b + " · " + str(len(FILES)) + " ملفاً")
    return 0

if __name__ == "__main__":
    sys.exit(main())
'''.replace("@@FOLDER@@", folder).replace("@@FILES@@", "\n".join(lines))


def build(name, cfg):
    dst = os.path.join(PS4, name)
    if os.path.isdir(dst):
        print("موجود مسبقاً، تُرك كما هو:", name)
        return False
    os.makedirs(os.path.join(dst, "brand", "fonts"))
    os.makedirs(os.path.join(dst, "tools"))

    # الهوية والواجهة من قالب 672 (نسخة نظيفة، لا تعديل على القديم)
    for f in ("gold.css", "install.html", "install.js"):
        shutil.copy2(os.path.join(SRC, f), os.path.join(dst, f))
    app_tpl = "app-multi.js" if name == "gmulti" else "app.js"
    shutil.copy2(os.path.join(TPL, app_tpl), os.path.join(dst, "app.js"))

    for rel in ("mark.svg", "favicon.svg", "quotes.js"):
        shutil.copy2(os.path.join(ROOT, "_brand", rel), os.path.join(dst, "brand", rel))
    for f in os.listdir(os.path.join(ROOT, "_brand", "fonts")):
        shutil.copy2(os.path.join(ROOT, "_brand", "fonts", f), os.path.join(dst, "brand", "fonts", f))

    # بايلودات البطاقة
    for i in range(1, 6):
        shutil.copy2(os.path.join(PS4, "payloads", "notify", "notify-v%d.bin" % i),
                     os.path.join(dst, "notify-v%d.bin" % i))

    # ملفات المحرّك
    for src_rel, dst_rel in cfg["copy"]:
        s = os.path.join(PS4, src_rel)
        d = os.path.join(dst, dst_rel)
        if os.path.isdir(s):
            shutil.copytree(s, d)
        else:
            shutil.copy2(s, d)

    # config.js
    cards = ", ".join('"%s"' % c for c in CARDS)
    open(os.path.join(dst, "config.js"), "w", encoding="utf-8").write(
        "window.MK_CFG = { fw: \"%s\", file: \"%s\", label: \"%s\", cards: [%s] };\n"
        % (cfg["fw"], cfg["file"], cfg["label"], cards))

    # engine.js
    open(os.path.join(dst, "engine.js"), "w", encoding="utf-8").write(ENGINES[name])

    # index.html من قالب 672 مع تبديل الهوية والروابط
    html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
    html = html.replace("مِفتاح مكنون — PS4 6.72", "مِفتاح مكنون — PS4 " + cfg["fw"])
    html = html.replace("PS4 Exploit Host · 6.72", "PS4 Exploit Host · " + cfg["fw"])
    html = html.replace("صفحة مستقلة لإصدار 6.72 وحده: محرّك واحد، كاش واحد، بلا تداخل مع أي إصدار آخر.",
                        "صفحة مستقلة لإصدار %s وحده: محرّك واحد، كاش واحد، بلا تداخل مع أي إصدار آخر." % cfg["fw"])
    html = html.replace('<span class="fwcard__fw">6.72</span>', '<span class="fwcard__fw">%s</span>' % cfg["fw"])
    html = html.replace("هذه الصفحة لا تعمل إلا على 6.72", "هذه الصفحة لإصدار %s" % cfg["fw"])
    html = html.replace('href="classic.html"', 'href="%s"' % cfg["classic"])
    # لا نُبقي مراجع قالب 6.72 (engine.js/jb.js) ثم نضيف مراجع الإصدار.
    html = html.replace('<script src="engine.js"></script>\n<script src="jb.js"></script>\n', '')
    html = html.replace('<script src="app.js"></script>',
                        '<script src="config.js"></script>\n<script src="engine.js"></script>\n<script src="app.js"></script>')
    open(os.path.join(dst, "index.html"), "w", encoding="utf-8").write(html)

    # قائمة الكاش
    files = ["index.html", "install.html", "gold.css", "app.js", "install.js",
             "config.js", "engine.js",
             "brand/mark.svg", "brand/favicon.svg", "brand/quotes.js",
             "brand/fonts/plex-ar-400.woff2", "brand/fonts/plex-ar-500.woff2",
             "brand/fonts/plex-ar-700.woff2"]
    files += cfg["engine"]
    files += [cfg["file"]] if cfg["file"] else []
    files += CARDS
    if name == "gmulti":
        for tree in ("700", "900", "505", "css", "slopkit"):
            for root, _dirs, filenames in os.walk(os.path.join(dst, tree)):
                for f in filenames:
                    files.append(os.path.relpath(os.path.join(root, f), dst))
    files = sorted(set(f for f in files if f and os.path.isfile(os.path.join(dst, f))))

    open(os.path.join(dst, "tools", "build_manifest.py"), "w", encoding="utf-8").write(
        manifest_builder(name, files))
    print("بُني", name, "·", len(files), "ملفاً")
    return True


def main():
    for name, cfg in VERSIONS.items():
        build(name, cfg)
    return 0


if __name__ == "__main__":
    sys.exit(main())
