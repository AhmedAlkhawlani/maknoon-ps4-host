#!/usr/bin/env python3
"""مولّد كاش محرّك wobkot (PS4 9.00 – 14.02) بهوية مكنون الذهبية.

manifest واحد، بلا أي مسار قديم (لا ../style.css ولا ../brand): كل الأصول
محليّة داخل wobkot/. يُشغَّل من داخل wobkot:  python3 tools/build_manifest.py
"""
import hashlib
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FILES = [
    # الهوية الذهبية المحليّة
    "brand/favicon.svg",
    "brand/fonts/plex-ar-400.woff2",
    "brand/fonts/plex-ar-500.woff2",
    "brand/fonts/plex-ar-600.woff2",
    "brand/fonts/plex-ar-700.woff2",
    "brand/mark.svg",
    "brand/quotes.js",
    "gold.css",
    # الصفحة وبوابة التشغيل
    "index.html",
    "mkready.js",
    # نقطة دخول المحرّك وسلسلته الكاملة (تُحمَّل ديناميكياً)
    "src/main.js",
    "src/misc.js",
    "src/lapse.js",
    "src/thread.js",
    "src/worker.js",
    "src/userland.js",
    "src/kernel.js",
    "src/ps4/impl.js",
    "src/ps4/afterglow.js",
    "src/ps4/payload.bin",
    # إشعارات البصمة الذهبية (يمرّرها المحرّك داخل الذاكرة + احتياط BinLoader)
    "../payloads/notify/notify-v1.bin",
    "../payloads/notify/notify-v2.bin",
    "../payloads/notify/notify-v3.bin",
    "../payloads/notify/notify-v4.bin",
    "../payloads/notify/notify-v5.bin",
]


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
    files = sorted(FILES)
    miss = [f for f in files if not os.path.isfile(os.path.join(BASE, f))]
    if miss:
        print("ناقص:")
        for m in miss:
            print("  -", m)
        return 1

    b = digest(files)
    out = [
        "CACHE MANIFEST",
        "# مِفتاح مكنون — محرّك wobkot · PS4 9.00 – 14.02 · ذهبي",
        "# build=" + b,
        "# python3 tools/build_manifest.py",
        "# كل المسارات بشرطة مائلة للأمام /. الشرطة العكسية تُفسد الـmanifest.",
        "# المسارات نسبةً إلى هذا الملف (wobkot/) لا إلى الصفحة.",
        "CACHE:",
    ] + files + [
        "",
        "NETWORK:",
        "*",
        "",
    ]

    path = os.path.join(BASE, "cache.manifest")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(out))
    print("wobkot/cache.manifest  build=%s · %d ملفاً" % (b, len(files)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
