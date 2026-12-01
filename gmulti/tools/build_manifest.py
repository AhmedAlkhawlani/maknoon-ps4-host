#!/usr/bin/env python3
"""كاش صفحة gmulti المستقلة — مولّد آلياً بلا مسارات خارجة."""
import hashlib, os, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = [
    "505/exploit.js",
    "700/alert.js",
    "700/config.js",
    "700/kpatch/700.elf",
    "700/kpatch/750.elf",
    "700/kpatch/800.elf",
    "700/kpatch/850.elf",
    "700/lapse.js",
    "700/lapse/700.js",
    "700/lapse/750.js",
    "700/lapse/751.js",
    "700/lapse/800.js",
    "700/lapse/850.js",
    "700/lapse/852.js",
    "700/module/chain.js",
    "700/module/int64.js",
    "700/module/mem.js",
    "700/module/memtools.js",
    "700/module/offset.js",
    "700/module/rw.js",
    "700/module/utils.js",
    "700/module/view.js",
    "700/psfree.js",
    "700/rop/700.js",
    "700/rop/750.js",
    "700/rop/800.js",
    "700/rop/850.js",
    "700/send.js",
    "900/alert.js",
    "900/config.js",
    "900/kpatch/900.elf",
    "900/kpatch/903.elf",
    "900/kpatch/950.elf",
    "900/lapse.js",
    "900/lapse/900.js",
    "900/lapse/903.js",
    "900/lapse/950.js",
    "900/module/chain.js",
    "900/module/constants.js",
    "900/module/int64.js",
    "900/module/mem.js",
    "900/module/memtools.js",
    "900/module/offset.js",
    "900/module/rw.js",
    "900/module/utils.js",
    "900/module/view.js",
    "900/psfree.js",
    "900/rop/900.js",
    "900/rop/950.js",
    "900/send.js",
    "app.js",
    "brand/favicon.svg",
    "brand/fonts/plex-ar-400.woff2",
    "brand/fonts/plex-ar-500.woff2",
    "brand/fonts/plex-ar-700.woff2",
    "brand/mark.svg",
    "brand/quotes.js",
    "config.js",
    "css/lapse.js",
    "css/loader.js",
    "css/main.js",
    "css/misc.js",
    "css/ps4/constants.js",
    "css/ps4/kernel.js",
    "css/ps4/patches/1000.bin",
    "css/ps4/patches/1050.bin",
    "css/ps4/patches/1100.bin",
    "css/ps4/patches/1102.bin",
    "css/ps4/userland.js",
    "css/worker.js",
    "css/workers.js",
    "engine.js",
    "gold.css",
    "index.html",
    "install.html",
    "install.js",
    "notify-v1.bin",
    "notify-v2.bin",
    "notify-v3.bin",
    "notify-v4.bin",
    "notify-v5.bin",
    "slopkit/afterglow.js",
    "slopkit/chain_lapse.js",
    "slopkit/core.js",
    "slopkit/int64.js",
    "slopkit/jb.js",
    "slopkit/mem.js",
    "slopkit/patches/1150.bin",
    "slopkit/patches/1200.bin",
    "slopkit/patches/1202.bin",
    "slopkit/patches/1250.bin",
    "slopkit/patches/1252.bin",
    "slopkit/patches/1300.bin",
    "slopkit/patches/1302.bin",
    "slopkit/patches/1304.bin",
    "slopkit/patches/1350.bin",
    "slopkit/patches/1352.bin",
    "slopkit/patches/1400.bin",
    "slopkit/patches/1402.bin",
    "slopkit/ps4_offsets.js",
    "slopkit/rpc_worker.js",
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
    out = ["CACHE MANIFEST", "# مفتاح مكنون — gmulti", "# build=" + b,
           "# python3 tools/build_manifest.py", "CACHE:"] + FILES + ["", "NETWORK:", "*", ""]
    open(os.path.join(BASE, "cache.manifest"), "w", encoding="utf-8", newline="\n").write("\n".join(out))
    print("build=" + b + " · " + str(len(FILES)) + " ملفاً")
    return 0

if __name__ == "__main__":
    sys.exit(main())
