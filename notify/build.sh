#!/bin/sh
# يشرح كيف يتحوّل notify/notify.c إلى notify-v1.bin … notify-v5.bin.
# لا يبني بنفسه: البناء يحتاج gcc + ld لإنتاج ELF x86-64،
# وهذا غير متاح على macOS (لا ld.lld ولا Docker).

set -e
cd "$(dirname "$0")"

cat <<'MSG'
ثلاث طرق، بالأولوية:

١) GitHub Action (الأسهل — لا تثبّت شيئاً)
   - ادفع المستودع إلى GitHub.
   - Actions ← build notify ← Run workflow
   - نزّل الـartifact «maknoon-notify»: يحتوي الخمسة.
   الملف الجاهز: .github/workflows/build-notify.yml

٢) Docker محلياً (إن كان مثبّتاً عندك)
   من جذر المستودع:
     docker build -t ps4sdk https://github.com/Scene-Collective/ps4-payload-sdk.git
     docker run --rm -v "$PWD/notify":/app -w /app ps4sdk make

٣) جهاز Linux x86-64 مع الـSDK في /lib/ps4-payload-sdk
     cd notify && make

بعد الحصول على الملفات:
   - ضعها في:  gold/payloads/notify-v1.bin … notify-v5.bin
   - أعد توليد الكاش:   python3 gold/tools/build_manifests.py
   - اربطها في gold/assets/catalog.js كـ "post" بعد GoldHEN.

اختبر واحداً منها أولاً على بايلود منفصل قبل أي ربط تلقائي.
MSG
