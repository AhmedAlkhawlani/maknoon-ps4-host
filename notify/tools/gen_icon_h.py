#!/usr/bin/env python3
"""يحوّل notify/maknoon_icon.png إلى notify/icon_png.h (مصفوفة بايتات C).

لماذا تضمين لا قراءة من الشبكة؟
  البايلود يُحمَّل داخل النواة ولا يملك متصفحاً ولا قرصاً خارجياً.
  فالصورة تُدفن داخل الـELF كبيانات، ويكتبها البايلود على القرص
  عند التشغيل، ثم يمرّر مسارها إلى إشعار النظام.

لماذا ملف PNG في المستودع أيضاً؟
  ليكون المصدر مرئياً وقابلاً للتعديل. الهيدر مولَّد منه، فلا
  يصبح ثنائياً غامضاً لا يُقرأ.

الاستخدام:
    python3 notify/tools/gen_icon_h.py
الخروج: 0 نجح · 1 الصورة غير صالحة.
"""

import os
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
PNG = os.path.join(BASE, "maknoon_icon.png")
OUT = os.path.join(BASE, "icon_png.h")

# قيود إشعار النظام: 128×128 · 8 بت لكل قناة · RGBA (color type 6)
WANT_W = 128
WANT_H = 128


def main():
    if not os.path.isfile(PNG):
        print("لا أجد", PNG)
        return 1

    data = open(PNG, "rb").read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        print("الملف ليس PNG صالحاً.")
        return 1

    w, h, depth, ctype = struct.unpack(">IIBB", data[16:26])
    if (w, h) != (WANT_W, WANT_H):
        print("المقاس %dx%d — المطلوب %dx%d." % (w, h, WANT_W, WANT_H))
        return 1
    if depth != 8 or ctype != 6:
        print("الترميز depth=%d color=%d — المطلوب 8/RGBA(6)." % (depth, ctype))
        return 1

    rows = []
    for i in range(0, len(data), 12):
        rows.append("    " + ", ".join("0x%02x" % b for b in data[i:i + 12]) + ",")

    header = """/* ============================================================
   مِفتاح مكنون — أيقونة إشعار النظام
   مولّد آلياً من maknoon_icon.png — لا تحرّره بيدك.
   أعد التوليد بـ:  python3 notify/tools/gen_icon_h.py
   %dx%d · 8 بت/قناة · RGBA · %d بايت
   ============================================================ */

#pragma once

static const unsigned char maknoon_icon_png[] = {
%s
};

static const unsigned int maknoon_icon_png_len = %d;
""" % (w, h, len(data), "\n".join(rows), len(data))

    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(header)

    print("كُتب notify/icon_png.h · %d بايت · %dx%d RGBA" % (len(data), w, h))
    return 0


if __name__ == "__main__":
    sys.exit(main())
