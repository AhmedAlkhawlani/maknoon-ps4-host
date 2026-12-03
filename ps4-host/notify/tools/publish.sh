#!/bin/sh
# ينشر البايلودات المبنية إلى مواقعها ثم يعيد توليد كاش 672.
# استخدمه بعد تنزيل الـartifact من GitHub Actions:
#   Actions ← build notify ← Run workflow ← نزّل maknoon-notify
#   فُكّ الضغط داخل notify/ ثم:  sh notify/tools/publish.sh
set -e
cd "$(dirname "$0")/../.."

FILES="notify/notify-v1.bin notify/notify-v2.bin notify/notify-v3.bin notify/notify-v4.bin notify/notify-v5.bin"

for f in $FILES; do
    if [ ! -f "$f" ]; then
        echo "ناقص: $f"
        echo "ابنِ أولاً: Actions ← build notify، ثم فُكّ الـartifact داخل notify/"
        exit 1
    fi
done

i=1
for f in $FILES; do
    cp "$f" "payloads/notify/notify-v$i.bin"
    cp "$f" "672/notify-v$i.bin"
    echo "  ✓ notify-v$i.bin  ($(wc -c < "$f") بايت)"
    i=$((i + 1))
done

python3 672/tools/build_manifest.py
echo
echo "تم. أعد فتح صفحة التثبيت على الكونسول لتنزيل الحزمة الجديدة."
