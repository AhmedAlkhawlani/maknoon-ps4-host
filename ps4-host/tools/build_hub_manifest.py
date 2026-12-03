#!/usr/bin/env python3
"""يولّد cache.manifest لبوابة الجذر.

نفس مبدأ 672/tools/build_manifest.py: قائمة صريحة، وبصمة محتوى
لا تاريخ — كي لا تُعتبر الحزمة جديدة عند كل بناء فتُعاد في كل زيارة.

الاستخدام:
    python3 tools/build_hub_manifest.py
"""

import hashlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
OUT = os.path.join(BASE, "cache.manifest")

FILES = [
    "index.html",
    "classic.html",
    "hub.css",
    "style.css",
    "brand/maknoon-mark.svg",
    "brand/maknoon-favicon.svg",
    "brand/quotes.js",
    "brand/fonts/plex-ar-400.woff2",
    "brand/fonts/plex-ar-500.woff2",
    "brand/fonts/plex-ar-600.woff2",
    "brand/fonts/plex-ar-700.woff2",
]


def digest(rel_paths):
    h = hashlib.sha256()
    for rel in rel_paths:
        h.update(rel.encode("utf-8"))
        h.update(b"\0")
        with open(os.path.join(BASE, rel), "rb") as fh:
            while True:
                chunk = fh.read(65536)
                if not chunk:
                    break
                h.update(chunk)
        h.update(b"\0")
    return h.hexdigest()[:8]


def main():
    missing = [f for f in FILES if not os.path.isfile(os.path.join(BASE, f))]
    if missing:
        print("ملفات ناقصة — البناء متوقّف:")
        for m in missing:
            print("  404:", m)
        return 1

    for f in FILES:
        if f.startswith("/") or ".." in f.split("/"):
            print("مسار خارج الجذر مرفوض:", f)
            return 1

    build = digest(FILES)
    total = sum(os.path.getsize(os.path.join(BASE, f)) for f in FILES)

    lines = [
        "CACHE MANIFEST",
        "# مفتاح مكنون — بوابة الجذر · أزرار الإصدارات",
        "# build=%s" % build,
        "# لا تُحرّره بيدك: python3 tools/build_hub_manifest.py",
        "# جذر واحد · بلا مسارات خارجة · %d ملفاً · %.2f MB" % (len(FILES), total / 1048576.0),
        "",
        "CACHE:",
    ]
    lines.extend(FILES)
    lines.extend(["", "NETWORK:", "*", ""])

    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines))

    print("كُتب cache.manifest")
    print("  build = %s" % build)
    print("  %d ملفاً · %.2f MB" % (len(FILES), total / 1048576.0))
    return 0


if __name__ == "__main__":
    sys.exit(main())
