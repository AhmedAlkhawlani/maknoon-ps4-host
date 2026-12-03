#!/usr/bin/env python3
"""كاش صفحة g900 المستقلة — مولّد آلياً بلا مسارات خارجة."""
import hashlib, os, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = [
    "app.js",
    "brand/favicon.svg",
    "brand/fonts/plex-ar-400.woff2",
    "brand/fonts/plex-ar-500.woff2",
    "brand/fonts/plex-ar-700.woff2",
    "brand/mark.svg",
    "brand/quotes.js",
    "config.js",
    "engine.js",
    "gold.css",
    "goldhen_2.4b18.14.bin",
    "index.html",
    "install.html",
    "install.js",
    "int64.js",
    "kexploit.js",
    "notify-v1.bin",
    "notify-v2.bin",
    "notify-v3.bin",
    "notify-v4.bin",
    "notify-v5.bin",
    "rop.js",
    "webkit.js",
]

def main():
    miss = [f for f in FILES if not os.path.isfile(os.path.join(BASE, f))]
    if miss:
        print("ناقص:", miss); return 1
    h = hashlib.sha256()
    total = 0
    for f in FILES:
        h.update(f.encode()); h.update(b"\0")
        p = os.path.join(BASE, f)
        total += os.path.getsize(p)
        with open(p, "rb") as fh:
            while True:
                c = fh.read(65536)
                if not c: break
                h.update(c)
        h.update(b"\0")
    b = h.hexdigest()[:8]
    out = ["CACHE MANIFEST", "# مفتاح مكنون — g900", "# build=" + b,
           "# python3 tools/build_manifest.py", "CACHE:"] + FILES + ["", "NETWORK:", "*", ""]
    open(os.path.join(BASE, "cache.manifest"), "w", encoding="utf-8", newline="\n").write("\n".join(out))
    print("build=" + b + " · " + str(len(FILES)) + " ملفاً")
    return 0

if __name__ == "__main__":
    sys.exit(main())
