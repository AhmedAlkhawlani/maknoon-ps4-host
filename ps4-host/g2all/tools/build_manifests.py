#!/usr/bin/env python3
"""مولّد كاشات المضيف الشامل (g2all) بهوية مكنون الذهبية.

خمسة manifests مستقلّة، لكل إصدار صفحته وسلسلته، بلا أي مسار قديم خارجي.
يُشغَّل من داخل g2all:  python3 tools/build_manifests.py
"""
import hashlib
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# أصول مشتركة لكل الإصدارات: الهوية الذهبية + وحدة التحكّم + الإشعار.
COMMON = [
    "brand/favicon.svg",
    "brand/fonts/plex-ar-400.woff2",
    "brand/fonts/plex-ar-500.woff2",
    "brand/fonts/plex-ar-700.woff2",
    "brand/mark.svg",
    "brand/quotes.js",
    "gold.css",
    "goldhen_2.4b18.14.bin",
    "index.html",
    "mkboot.js",
    "mknotify.js",
    "../payloads/notify/notify-v1.bin",
    "../payloads/notify/notify-v2.bin",
    "../payloads/notify/notify-v3.bin",
    "../payloads/notify/notify-v4.bin",
    "../payloads/notify/notify-v5.bin",
]

# لكل إصدار: صفحته المستقلة + مجلد سلسلته (يُقرأ آلياً).
VERSIONS = {
    "505":     {"label": "5.05 / 5.07",   "page": "index505.html",     "chains": ["505"]},
    "700":     {"label": "7.00 – 8.52",   "page": "index700.html",     "chains": ["700"]},
    "900":     {"label": "9.00 – 9.60",   "page": "index900.html",     "chains": ["900"]},
    "css":     {"label": "10.00 – 11.02", "page": "indexcss.html",     "chains": ["css"]},
    "slopkit": {"label": "11.50 – 14.02", "page": "indexslopkit.html", "chains": ["slopkit"]},
}


def chain_files(dirs):
    out = []
    for d in dirs:
        root = os.path.join(BASE, d)
        for dirpath, _dirnames, filenames in os.walk(root):
            for f in filenames:
                rel = os.path.relpath(os.path.join(dirpath, f), BASE)
                out.append(rel.replace(os.sep, "/"))
    return sorted(out)


def digest(files):
    h = hashlib.sha256()
    for f in files:
        h.update(f.encode())
        h.update(b"\0")
        with open(os.path.join(BASE, f), "rb") as fh:
            while True:
                c = fh.read(65536)
                if not c:
                    break
                h.update(c)
        h.update(b"\0")
    return h.hexdigest()[:8]


def main():
    rc = 0
    for key, meta in VERSIONS.items():
        files = sorted(COMMON + [meta["page"]] + chain_files(meta["chains"]))
        miss = [f for f in files if not os.path.isfile(os.path.join(BASE, f))]
        if miss:
            print("ناقص في %s: %s" % (key, miss))
            rc = 1
            continue
        b = digest(files)
        out = [
            "CACHE MANIFEST",
            "# مِفتاح مكنون — المضيف الشامل · %s · ذهبي" % meta["label"],
            "# build=" + b,
            "# python3 tools/build_manifests.py",
            "# كل المسارات بشرطة مائلة للأمام /. الشرطة العكسية تُفسد الـmanifest.",
            "CACHE:",
        ] + files + [
            "",
            "FALLBACK:",
            "index.html " + meta["page"],
            "",
            "NETWORK:",
            "*",
            "",
        ]
        path = os.path.join(BASE, key + ".manifest")
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write("\n".join(out))
        print("%-8s build=%s · %d ملفاً · %s" % (key, b, len(files), meta["page"]))
    return rc


if __name__ == "__main__":
    sys.exit(main())
