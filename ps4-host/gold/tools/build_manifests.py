#!/usr/bin/env python3
"""يولّد gold/gold.manifest من كتالوج البايلودات ومن فحص ملفات الواجهة.

لماذا مولّد وليس ملفاً مكتوباً بيد؟
  لأن العطل الأصلي في المشروع القديم كان «نسينا ملفاً في الكاش».
  هنا: أي ملف تشير إليه الواجهة ولا يوجد في الكاش = البناء يفشل.

الاستخدام:
    python3 gold/tools/build_manifests.py
"""

import hashlib
import json
import os
import re
import sys

GOLD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(GOLD)
MANIFEST = os.path.join(GOLD, "gold.manifest")

HEADER = "CACHE MANIFEST"


def load_catalog():
    path = os.path.join(GOLD, "assets", "catalog.js")
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    m = re.search(r"var\s+MK_CATALOG\s*=\s*", text)
    if not m:
        raise SystemExit("لم أجد var MK_CATALOG في assets/catalog.js")
    start = m.end()
    end = text.rindex(";")
    return json.loads(text[start:end])


def css_urls(css_path):
    with open(css_path, encoding="utf-8") as fh:
        text = fh.read()
    out = []
    for m in re.finditer(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", text):
        u = m.group(1).strip()
        if u.startswith(("data:", "http://", "https://", "//")):
            continue
        out.append(os.path.normpath(os.path.join(os.path.dirname(css_path), u)))
    return out


def collect(catalog):
    """يرجع قائمة مسارات نسبية إلى gold/ (بصيغة posix)."""
    items = set()

    # 1) ملفات الواجهة الثابتة
    for rel in ("index.html",
                "toast-lab.html",
                "assets/gold.css",
                "assets/shell.js",
                "assets/catalog.js",
                "assets/brand/mark.svg",
                "assets/brand/favicon.svg",
                "../brand/quotes.js"):
        items.add(os.path.normpath(os.path.join(GOLD, rel)))

    # 2) كل ما يشير إليه CSS (الخطوط)
    for u in css_urls(os.path.join(GOLD, "assets", "gold.css")):
        items.add(u)

    # 3) سكربتات المحرّك وبايلودات كل هدف يُشغَّل من الواجهة
    for t in catalog.get("targets", []):
        eng = t.get("engine", {})
        mode = eng.get("mode")

        if mode == "chain":
            # وحدات السلسلة تستورد بعضها نسبياً، فنأخذ الشجرة كاملة
            # وإلا فشل التحميل أوفلاين عند أول import.
            for ch in eng.get("chains", []):
                src = os.path.normpath(os.path.join(GOLD, ch["src"]))
                for dirpath, _dirnames, filenames in os.walk(os.path.dirname(src)):
                    for f in filenames:
                        items.add(os.path.join(dirpath, f))
            continue

        if mode not in ("native", "oneshot"):
            continue
        for s in eng.get("scripts", []):
            items.add(os.path.normpath(os.path.join(GOLD, s)))
        for grp in t.get("groups", []):
            for it in grp.get("items", []):
                # عنصر واحد قد يمثّل عدة ملفات (random)، فتُدرج كلها.
                for f in (it.get("random") or [it.get("file")]):
                    if f:
                        items.add(os.path.normpath(os.path.join(GOLD, f)))

    return items


def to_entry(path):
    rel = os.path.relpath(path, GOLD).replace(os.sep, "/")
    return rel


def main():
    catalog = load_catalog()
    paths = collect(catalog)

    missing = [p for p in sorted(paths) if not os.path.isfile(p)]
    if missing:
        print("ملفات مذكورة وغير موجودة على القرص:", file=sys.stderr)
        for p in missing:
            print("  -", os.path.relpath(p, ROOT), file=sys.stderr)
        return 1

    local, external = [], []
    for p in paths:
        rel = to_entry(p)
        (local if not rel.startswith("../") else external).append(rel)

    total = sum(os.path.getsize(p) for p in paths)

    with open(os.path.join(GOLD, "index.html"), "rb") as fh:
        build = hashlib.sha256(fh.read()).hexdigest()[:8]

    lines = [HEADER,
             "# مفتاح مكنون — الإصدار الذهبي · مولّد آلياً",
             "# لا تُحرّره بيدك: عدّل assets/catalog.js ثم أعد التوليد.",
             "# gold/tools/build_manifests.py · v%s · %s" % (catalog.get("version"), catalog.get("updated")),
             "# build=" + build,
             "#",
             "CACHE:"]
    lines.extend(sorted(local))
    lines.extend(sorted(external))
    lines.append("")
    lines.append("NETWORK:")
    lines.append("*")
    lines.append("")

    with open(MANIFEST, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))

    print("gold.manifest: %d مدخلاً · %.2f MB" % (len(local) + len(external), total / 1048576.0))
    print("  محلي : %d" % len(local))
    print("  خارجي: %d (بايلودات وسكربتات مشتركة)" % len(external))
    return 0


if __name__ == "__main__":
    sys.exit(main())
