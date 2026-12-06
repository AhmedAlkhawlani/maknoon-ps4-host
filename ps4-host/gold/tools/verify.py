#!/usr/bin/env python3
"""مدقّق الكاش: يضمن أن كل مسار في كل manifest موجود، وأن كل ملف
تشير إليه صفحة أو ورقة أنماط مذكور في كاشه.

الاستخدام:
    python3 gold/tools/verify.py

الخروج: 0 سليم · 1 توجد مشاكل.
"""

import os
import re
import sys

GOLD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(GOLD)

REF_RE = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.I)
CSS_URL_RE = re.compile(r"""url\(\s*["']?([^"')]+)["']?\s*\)""", re.I)
SKIP = ("http://", "https://", "//", "#", "data:", "tel:", "mailto:", "javascript:")
# الروابط بين الصفحات ليست أصولاً: لا يلزم أن تكون مكاشة.
ASSET_EXT = (".css", ".js", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".ico",
             ".woff", ".woff2", ".ttf", ".otf", ".bin", ".json", ".elf")


def manifest_entries(path):
    base = os.path.dirname(path)
    out, bad = [], []
    section = "CACHE:"
    with open(path, encoding="utf-8", errors="replace") as fh:
        for raw in fh.read().splitlines():
            if raw != raw.rstrip():
                bad.append(("مسافة زائدة", raw))
            s = raw.strip()
            if not s or s.startswith("#"):
                continue
            up = s.upper()
            if up.startswith("CACHE MANIFEST"):
                section = "CACHE:"
                continue
            if up in ("CACHE:", "NETWORK:", "FALLBACK:"):
                section = up
                continue
            if s == "*":
                continue
            if "\\" in s:
                bad.append(("شرطة خلفية", s))
                continue
            if section == "CACHE:":
                out.append(os.path.normpath(os.path.join(base, s.split("?")[0])))
            elif section == "FALLBACK:":
                parts = s.split()
                if len(parts) == 2:
                    target = os.path.normpath(os.path.join(base, parts[1].split("?")[0]))
                    if not os.path.isfile(target):
                        bad.append(("FALLBACK 404", s))
    return out, bad


def refs_of(path):
    """كل ملفات محلية تشير إليها صفحة/نمط."""
    with open(path, encoding="utf-8", errors="replace") as fh:
        text = fh.read()
    found = []
    for r in REF_RE.findall(text):
        if r.startswith(SKIP):
            continue
        found.append(os.path.normpath(os.path.join(os.path.dirname(path), r.split("?")[0].split("#")[0])))
    if path.endswith(".css"):
        for u in CSS_URL_RE.findall(text):
            if u.startswith(SKIP):
                continue
            found.append(os.path.normpath(os.path.join(os.path.dirname(path), u)))
    return [f for f in found if os.path.isfile(f) and f.lower().endswith(ASSET_EXT)]


def main():
    manifests = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in (".git", ".idea", ".workbuddy-ai")]
        for f in filenames:
            if f.endswith(".manifest"):
                manifests.append(os.path.join(dirpath, f))
    manifests.sort()

    problems = 0
    total_entries = 0
    total_bytes = 0

    for m in manifests:
        entries, bad = manifest_entries(m)
        missing = [e for e in entries if not os.path.isfile(e)]
        total_entries += len(entries)
        total_bytes += sum(os.path.getsize(e) for e in entries if os.path.isfile(e))

        rel = os.path.relpath(m, ROOT)
        flag = "OK " if not (bad or missing) else "BAD"
        print("%s  %-28s %3d مدخلاً  %6.2f MB" % (flag, rel, len(entries),
                                                   sum(os.path.getsize(e) for e in entries if os.path.isfile(e)) / 1048576.0))
        for kind, s in bad:
            print("      %s: %r" % (kind, s))
            problems += 1
        for e in missing:
            print("      404: %s" % os.path.relpath(e, ROOT))
            problems += 1

    # تغطية: كل ما تشير إليه صفحة داخل مجلد له manifest يجب أن يكون مذكوراً
    gold_manifest = os.path.join(GOLD, "gold.manifest")
    if os.path.isfile(gold_manifest):
        entries, _ = manifest_entries(gold_manifest)
        cached = set(entries)
        gaps = []
        for rel in ("index.html", os.path.join("assets", "gold.css"), os.path.join("assets", "shell.js")):
            p = os.path.join(GOLD, rel)
            if not os.path.isfile(p):
                continue
            for f in refs_of(p):
                if f not in cached and os.path.abspath(f) != os.path.abspath(p):
                    gaps.append(f)
        gaps = sorted(set(gaps))
        if gaps:
            print("\nفجوات في gold.manifest (مُشار إليها وغير مكاشة):")
            for g in gaps:
                print("  -", os.path.relpath(g, ROOT))
            problems += len(gaps)
        else:
            print("\nتغطية gold.manifest: كاملة.")

    print("\nالمجموع: %d ملف كاش · %d مدخلاً · %.2f MB · مشاكل: %d"
          % (len(manifests), total_entries, total_bytes / 1048576.0, problems))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
