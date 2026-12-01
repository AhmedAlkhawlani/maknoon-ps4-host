#!/usr/bin/env python3
"""يبني ApplicationCache.db يحمل مضيف مكنون داخل «دليل المستخدم» في الجهاز.

الفكرة:
  بايلودات restore/*/payload.bin تنسخ ملفاً واحداً إلى
  /user/system/webkit/webbrowser/appcache/ApplicationCache.db
  وتفضّل نسخة الفلاشة إن وجدت (/mnt/usb0 أو usb1).

  القاعدة المضمّنة في البايلود تُحوّل دليل المستخدم إلى gamerhack.github.io.
  هذه الأداة تبني قاعدة بديلة: دليل المستخدم يصبح **المضيف نفسه**،
  بلا تحويل وبلا DNS وبلا إنترنت وبلا اعتبار لعنوان أي جهاز.

كيف تعمل:
  1. تفكّ القاعدة المرجعية من بايلود موجود (تأخذ مخططها وترويساتها كما هي).
  2. تستبدل محتوى / و /index.html بواجهة مكنون الذهبية.
  3. تضيف كل أصول الحزمة وبايلوداتها تحت أصل manuals.playstation.net
     بنفس المسارات النسبية التي تشير إليها الصفحة.
  4. تكتب الناتج، ثم تقرأه وتتحقق منه.

الاستخدام:
    python3 gold/tools/build_ug_cache.py
    python3 gold/tools/build_ug_cache.py --out dist/ApplicationCache.db
    python3 gold/tools/build_ug_cache.py --from restore/900v3/payload.bin
    python3 gold/tools/build_ug_cache.py --verify-only
"""

import argparse
import base64
import os
import posixpath
import re
import sqlite3
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GOLD = os.path.join(ROOT, "gold")
DEFAULT_FROM = os.path.join(ROOT, "restore", "672goldhen", "payload.bin")
DEFAULT_OUT = os.path.join(ROOT, "dist", "ApplicationCache.db")

ORIGIN = "http://manuals.playstation.net"
PAGE = os.path.join(GOLD, "index.html")
MANIFEST = os.path.join(GOLD, "gold.manifest")

MIME = {
    ".html": "text/html", ".css": "text/css", ".js": "application/javascript",
    ".svg": "image/svg+xml", ".woff2": "font/woff2", ".bin": "application/octet-stream",
    ".json": "application/json", ".ico": "image/x-icon",
}


def extract_db(payload_path):
    """يفكّ كتلة SQLite المضمّنة في البايلود (base64) ويعيد بايتاتها."""
    with open(payload_path, "rb") as fh:
        data = fh.read()
    m = re.search(rb"U1FMaXRlIGZvcm1hdCAz[A-Za-z0-9+/=\r\n]{100,}", data)
    if not m:
        raise SystemExit("لم أجد قاعدة SQLite مضمّنة في: %s" % payload_path)
    return base64.b64decode(m.group(0))


def manifest_entries():
    """كل مسارات gold.manifest الحقيقية (لا التعليقات ولا الأقسام)."""
    out = []
    with open(MANIFEST, encoding="utf-8") as fh:
        for line in fh.read().splitlines():
            s = line.strip()
            if not s or s.startswith("#") or s == "*":
                continue
            if s.upper().startswith("CACHE MANIFEST") or s.upper() in ("CACHE:", "NETWORK:", "FALLBACK:"):
                continue
            out.append(s)
    return out


def url_path(entry):
    """../900v3/x.bin  →  /900v3/x.bin   ·   assets/gold.css → /assets/gold.css"""
    return posixpath.normpath("/" + entry)


def read_page():
    with open(PAGE, encoding="utf-8") as fh:
        html = fh.read()
    # الصفحة داخل كاش دليل المستخدم لا يجب أن تعلن manifest خاصاً بها،
    # وإلا حاول المتصفح جلب gold.manifest من أصل لا يملكه.
    html = re.sub(r'\s+manifest="[^"]*"', "", html, count=1)
    return html


def headers_for(mime, length):
    return "Accept-Ranges:bytes\nContent-Length:%d\nContent-Type:%s\n" % (length, mime)


def build(from_payload, out_path):
    raw = extract_db(from_payload)

    tmpdir = tempfile.mkdtemp(prefix="mkug-")
    tmp = os.path.join(tmpdir, "work.db")
    with open(tmp, "wb") as fh:
        fh.write(raw)

    con = sqlite3.connect(tmp)
    cur = con.cursor()

    cache_id = cur.execute("select id from Caches order by id limit 1").fetchone()
    if not cache_id:
        raise SystemExit("القاعدة المرجعية لا تحوي أي كاش.")
    cache_id = cache_id[0]

    # ---- 1) الصفحة الرئيسية: / و /index.html ----
    html = read_page()
    blob = html.encode("utf-8")
    hdr = headers_for("text/html", len(blob))

    rows = cur.execute(
        "select id, data from CacheResources where url in (?,?)",
        (ORIGIN + "/", ORIGIN + "/index.html")).fetchall()
    if not rows:
        raise SystemExit("لم أجد مدخلات / و /index.html في القاعدة المرجعية.")
    for rid, did in rows:
        cur.execute("update CacheResourceData set data=? where id=?", (blob, did))
        cur.execute("update CacheResources set headers=?, mimeType='text/html', statusCode=200 where id=?",
                    (hdr, rid))

    # ---- 2) أصول الحزمة وبايلوداتها ----
    added, skipped = 0, []
    for entry in manifest_entries():
        src = os.path.normpath(os.path.join(GOLD, entry))
        if not os.path.isfile(src):
            skipped.append(entry)
            continue
        url = ORIGIN + url_path(entry)
        if cur.execute("select 1 from CacheResources where url=?", (url,)).fetchone():
            continue  # موجود مسبقاً (الصفحة نفسها)

        with open(src, "rb") as fh:
            payload = fh.read()
        mime = MIME.get(os.path.splitext(src)[1].lower(), "application/octet-stream")

        cur.execute("insert into CacheResourceData (data, path) values (?, NULL)", (payload,))
        did = cur.lastrowid
        cur.execute(
            "insert into CacheResources (url,statusCode,responseURL,mimeType,textEncodingName,headers,data) "
            "values (?,200,?,?,NULL,?,?)",
            (url, url, mime, headers_for(mime, len(payload)), did))
        rid = cur.lastrowid
        cur.execute("insert into CacheEntries (cache,type,resource) values (?,1,?)", (cache_id, rid))
        added += 1

    # ---- 3) حجم الكاش ----
    total = cur.execute("select coalesce(sum(length(data)),0) from CacheResourceData").fetchone()[0]
    cur.execute("update Caches set size=? where id=?", (total, cache_id))

    con.commit()
    con.close()

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    os.replace(tmp, out_path)
    try:
        os.remove(tmpdir)
    except OSError:
        pass

    return added, skipped, len(blob), total


def _resolve(base_url, ref):
    """يحلّ مرجعاً نسبياً مقابل عنوان داخل أصل دليل المستخدم (بلا مساس بـ //)."""
    if ref.startswith(("http://", "https://", "//", "#", "data:", "tel:", "mailto:", "javascript:")):
        return None
    base_path = base_url[len(ORIGIN):] or "/"
    joined = posixpath.join(posixpath.dirname(base_path), ref.split("?")[0].split("#")[0])
    return ORIGIN + posixpath.normpath(joined)


def audit(con):
    """يتصرف كالمتصفح: يقرأ الصفحة المخزّنة ويطالب بكل أصل تشير إليه."""
    cur = con.cursor()

    def body(url):
        row = cur.execute(
            "select d.data from CacheEntries e join CacheResources r on r.id=e.resource "
            "join CacheResourceData d on d.id=r.data where r.url=?", (url,)).fetchone()
        if not row:
            return None
        return row[0] if isinstance(row[0], str) else row[0].decode("utf-8", "replace")

    cached = set(x[0] for x in cur.execute("select url from CacheResources"))
    page_url = ORIGIN + "/index.html"

    ref_re = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.I)
    url_re = re.compile(r"""url\(\s*["']?([^"')]+)["']?\s*\)""", re.I)
    asset_ext = (".css", ".js", ".svg", ".woff2", ".woff", ".ttf", ".png", ".ico", ".bin")

    need, missing = [], []

    page = body(page_url) or ""
    for ref in ref_re.findall(page):
        u = _resolve(page_url, ref)
        if u and u.lower().endswith(asset_ext):
            need.append(u)

    css_url = ORIGIN + "/assets/gold.css"
    for ref in url_re.findall(body(css_url) or ""):
        u = _resolve(css_url, ref)
        if u and u.lower().endswith((".woff2", ".woff", ".ttf")):
            need.append(u)

    cat_url = ORIGIN + "/assets/catalog.js"
    for ref in re.findall(r'"((?:\.\./)?[^"]+\.(?:bin|js))"', body(cat_url) or ""):
        u = _resolve(page_url, ref)
        if u:
            need.append(u)

    for u in need:
        if u not in cached:
            missing.append(u)

    # شبكة استيرادات الوحدات: أي import نسبي داخل أي سكربت مكاش يجب أن يكون مكاشاً،
    # وإلا انكسرت السلسلة أوفلاين عند أول سطر استيراد.
    import_re = re.compile(r"""from\s+["'](\.[^"']+)["']""")
    js_urls = [u for u in cached if u.endswith(".js")]
    imports = 0
    for u in js_urls:
        for ref in import_re.findall(body(u) or ""):
            imports += 1
            target = _resolve(u, ref)
            if target and target not in cached:
                missing.append(target)

    print("  تدقيق الاستيرادات: %d سكربتاً · %d استيراداً" % (len(js_urls), imports))

    print("  تدقيق الأصول: %d مطلوباً · %d مفقود" % (len(set(need)), len(set(missing))))
    for u in sorted(set(missing))[:10]:
        print("    ✗ %s" % u)
    return len(set(missing))


def verify(db_path):
    con = sqlite3.connect(db_path)
    cur = con.cursor()
    print("=== فحص الناتج ===")
    groups = cur.execute("select manifestURL, origin, newestCache from CacheGroups").fetchall()
    for g in groups:
        print("  مجموعة: %s" % g[0])
        print("  أصل   : %s" % g[1])

    rows = cur.execute(
        "select r.url, r.mimeType, length(d.data) from CacheEntries e "
        "join CacheResources r on r.id=e.resource "
        "join CacheResourceData d on d.id=r.data order by r.url").fetchall()
    print("  مدخلات: %d" % len(rows))

    home = [r for r in rows if r[0] in (ORIGIN + "/", ORIGIN + "/index.html")]
    for h in home:
        print("  الصفحة: %s · %s · %d بايت" % h)

    body = cur.execute(
        "select d.data from CacheEntries e join CacheResources r on r.id=e.resource "
        "join CacheResourceData d on d.id=r.data where r.url=?",
        (ORIGIN + "/index.html",)).fetchone()[0]
    text = body if isinstance(body, str) else body.decode("utf-8", "replace")
    if "gamerhack" in text or "night-king" in text:
        print("  ✗ ما زال يحوي تحويلاً إلى طرف ثالث!")
        return 1
    if "مِفتاح مكنون" not in text and "مكنون" not in text:
        print("  ✗ الصفحة لا تبدو واجهة مكنون.")
        return 1
    print("  ✓ الصفحة هي واجهة مكنون، بلا أي تحويل خارجي.")

    bins = [r for r in rows if r[0].endswith(".bin")]
    print("  بايلودات مكاشة: %d" % len(bins))

    gaps = audit(con)
    if gaps:
        print("  ✗ الحزمة ناقصة — لن تعمل أوفلاين بالكامل.")
        con.close()
        return 1
    print("  ✓ كل ما تحتاجه الصفحة موجود داخل القاعدة.")
    con.close()
    return 0


def main():
    ap = argparse.ArgumentParser(description="يبني قاعدة كاش دليل المستخدم لمضيف مكنون.")
    ap.add_argument("--from", dest="src", default=DEFAULT_FROM, help="بايلود مرجعي يحوي قاعدة SQLite")
    ap.add_argument("--out", dest="out", default=DEFAULT_OUT, help="مسار الناتج")
    ap.add_argument("--verify-only", action="store_true", help="افحص ملفاً موجوداً فقط")
    args = ap.parse_args()

    if args.verify_only:
        if not os.path.isfile(args.out):
            raise SystemExit("لا يوجد ملف للفحص: %s" % args.out)
        return verify(args.out)

    if not os.path.isfile(args.src):
        raise SystemExit("البايلود المرجعي غير موجود: %s" % args.src)
    if not os.path.isfile(MANIFEST):
        raise SystemExit("gold.manifest غير موجود — شغّل build_manifests.py أولاً.")

    added, skipped, page_len, total = build(args.src, args.out)

    print("المصدر : %s" % os.path.relpath(args.src, ROOT))
    print("الناتج : %s" % os.path.relpath(args.out, ROOT))
    print("الصفحة : %d بايت" % page_len)
    print("أُضيف  : %d أصلاً" % added)
    if skipped:
        print("تُخطّي : %s" % ", ".join(skipped))
    print("الحجم  : %.2f MB" % (total / 1048576.0))
    print()
    print("تنبيه: هذا الملف يحلّ محلّ ApplicationCache.db كاملاً عند نسخه،")
    print("      فيمحو كاش أي أصل آخر على الجهاز. انسخه أولاً ثم ثبّت ما شئت بعده.")
    print()
    return verify(args.out)


if __name__ == "__main__":
    sys.exit(main())
