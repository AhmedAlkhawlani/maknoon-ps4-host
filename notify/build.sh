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
   - ضعها في:  payloads/notify/notify-v1.bin … notify-v5.bin
   - انسخها أيضاً إلى:  672/notify-v1.bin … notify-v5.bin
   - أعد توليد كاش 672:  python3 672/tools/build_manifest.py
   أو نفّذ الأمر الواحد الذي يفعل الثلاثة:
     sh notify/tools/publish.sh

ملاحظة عن الأيقونة:
   الصورة مدموجة داخل البايلود نفسه (icon_png.h)، والبـايلود يكتبها
   على الجهاز في /user/data/maknoon_icon.png ثم يمرّر مسارها.
   فلا تحتاج نسخ أي ملف صورة إلى الكونسول.
   إن غيّرت maknoon_icon.png فأعد التوليد: python3 notify/tools/gen_icon_h.py

اختبر واحداً منها أولاً على بايلود منفصل قبل أي ربط تلقائي.
MSG
