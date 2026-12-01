#!/usr/bin/env python3
"""يولّد cache.manifest لصفحة 6.72 المستقلة.

لماذا مولّد وليس ملفاً مكتوباً بيد؟
  لأن العطل الأصلي كان «نسينا ملفاً في الكاش»، ثم صار «ملف واحد
  مفقود يُسقط الكاش كله». هنا: الملفات قائمة صريحة، وأي ملف ناقص
  يُفشل البناء قبل النشر — لا بعد التثبيت على الجهاز.

ولماذا بصمة محتوى لا تاريخ؟
  لأن المتصفح يقارن الـ manifest بايت ببايت. تاريخ في التعليق يعني
  «نسخة جديدة» عند كل بناء، أي إعادة تنزيل كاملة عند كل زيارة —
  وهي الحلقة التي عانينا منها. البصمة تتغيّر فقط إذا تغيّر محتوى.

الاستخدام:
    python3 672/tools/build_manifest.py
الخروج: 0 نجح · 1 يوجد ملف ناقص.
"""

import hashlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
OUT = os.path.join(BASE, "cache.manifest")

# قائمة صريحة ومقصودة: كل ما تحتاجه هذه الصفحة وحدها.
# لا `../` إطلاقاً — كل المسارات نسبية إلى هذا المجلد.
FILES = [
    # الصفحات
    "index.html",
    "install.html",
    # الأنماط والسكربتات
    "gold.css",
    "app.js",
    "install.js",
    # الهوية (نسخة محلية — لا تخرج عن المجلد)
    "brand/mark.svg",
    "brand/favicon.svg",
    "brand/quotes.js",
    "brand/fonts/plex-ar-400.woff2",
    "brand/fonts/plex-ar-500.woff2",
    "brand/fonts/plex-ar-700.woff2",
    # محرّك 6.72: engine.js يعرّف الأوليات، jb.js يعرّف jailbreak()
    # الذي يستدعيها، وjb.js يحقن exp_loader.js تلقائياً — ثلاثتها إلزامية.
    "engine.js",
    "jb.js",
    "exp_loader.js",
    "goldhen_2.4b18.14.bin",
    # بطاقة مكنون — خمس نبرات
    "notify-v1.bin",
    "notify-v2.bin",
    "notify-v3.bin",
    "notify-v4.bin",
    "notify-v5.bin",
]


def digest(rel_paths):
    """بصمة sha256 على (الاسم + المحتوى) لكل ملف، بترتيب ثابت."""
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

    # لا مسار يخرج من المجلد: هذا شرط البنية، لا تفضيل.
    for f in FILES:
        if f.startswith("/") or ".." in f.split("/"):
            print("مسار خارج المجلد مرفوض:", f)
            return 1

    build = digest(FILES)
    total = sum(os.path.getsize(os.path.join(BASE, f)) for f in FILES)

    lines = [
        "CACHE MANIFEST",
        "# مفتاح مكنون — PS4 6.72 · حزمة مستقلة",
        "# build=%s" % build,
        "# لا تُحرّره بيدك: python3 672/tools/build_manifest.py",
        "# جذر واحد · بلا مسارات خارجة · %d ملفاً · %.2f MB" % (len(FILES), total / 1048576.0),
        "",
        "CACHE:",
    ]
    lines.extend(FILES)
    lines.extend(["", "NETWORK:", "*", ""])

    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines))

    print("كُتب %s" % os.path.relpath(OUT, os.path.dirname(BASE)))
    print("  build = %s" % build)
    print("  %d ملفاً · %.2f MB" % (len(FILES), total / 1048576.0))
    return 0


if __name__ == "__main__":
    sys.exit(main())
