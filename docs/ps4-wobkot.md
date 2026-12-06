# ps4-host/wobkot — محرّك PS4 (9.00 – 14.02) بهوية مكنون الذهبية

مرجع توثيقي لمجلد `ps4-host/wobkot/`: نسخة **مُضمَّنة (vendored)** من محرّك
[wobkot](https://github.com/ufm42/wobkot) الخاص بـ PS4، بواجهة **مكنون الذهبية**
الخاصة بالمشروع، وخطاف نجاح يُشغّل إشعار البصمة الذهبية ويعرض بطاقة التوقيع.

---

## 1. المصدر

| البند | القيمة |
|---|---|
| المستودع | `https://github.com/ufm42/wobkot` |
| المنصّة المستهدفة | **PS4 9.00 – 14.02** (وPS5 3.00 – 13.60 في الأصل) |
| الرخصة | منسوخة حرفياً في `wobkot/LICENSE.txt` (SHA-256 `238b5dc7…`) |
| طريقة upstream | `py host.py` ثم فتح `https://{PC_IP}` من متصفح الجهاز |

هنا نعتمد مسار PS4 فقط. لم نُضمّن مجلد `src/ps5/` ولا `host.py`؛ الصفحة تُخدَم من
`serve.py` داخل المشروع الأم.

---

## 2. الملفات المُضمَّنة (vendored)

مجلد `wobkot/src/` كما هو من المصدر (بلا أي تعديل على المنطق)، عدا خطاف واحد في
`kernel.js` (انظر §4).

| الملف | الحجم (B) | الدور |
|---|---:|---|
| `src/main.js` | 1,991 | نقطة الدخول: يحمّل الأجزاء ثم يشغّل `main()` |
| `src/misc.js` | 12,651 | الأنواع البدائية (`BInt`, `Struct`, `NativeFunction`…) وكشف الإصدار |
| `src/ps4/impl.js` | 39,397 | تكامل PS4: `exploit()` و`post_jailbreak()` وجداول الإزاحات لكل إصدار |
| `src/ps4/afterglow.js` | 9,893 | سلسلة البيضة (afterglow) و`exploit_main()` |
| `src/lapse.js` | 35,972 | سلسلة/utm مساعدة + `Thread` |
| `src/thread.js` | 2,743 | غلاف `Worker` (Thread) |
| `src/worker.js` | 2,159 | منطق العامل داخل الـWorker |
| `src/userland.js` | 27,426 | البدائي `arw` + `notify()` النظامي + `userland_main()` |
| `src/kernel.js` | 18,782 | الاستغلال النووي: `exploit` → `jailbreak` → `post_jailbreak` |
| `src/ps4/payload.bin` | 298,776 | البصمة المحقونة: **GoldHEN 2.4b18.14** |

مجموع الـJS الأساسي (بلا `payload.bin`): **150,434 B ≈ 146.9 KiB**.
بصمة `payload.bin` = `c5480587d99efc2e…` وهي **مطابقة حرفياً** لـ`g2all/goldhen_2.4b18.14.bin`.

---

## 3. الواجهة الذهبية (`wobkot/index.html`)

مستبدَلة بالكامل بواجهة مكنون: خلفية `#0C0E11` والذهبي `#D4AF37`/`#F0C75E`،
الشعار `../brand/maknoon-mark.svg`، الخطوط `../style.css` (Plex Arabic)،
والعبارة اليومية `../brand/quotes.js`.

- `<html … manifest="cache.manifest" data-mk-engine="wobkot">`.
- `<pre id="console">`: سجلّ تشغيل صغير هادئ (يلتقطه `logger` في `main.js` إن وُجد).
- `<div id="mkReady">`: **بطاقة التوقيع الذهبية** نفسها المستخدمة في g2all (وسط الشاشة).
- تُحمَّل `mkready.js` فقط — وهي التي تُشغّل `src/main.js` بعد استقرار الحزمة.

---

## 4. خطاف النجاح `window.mkReady`

### أ. في `src/kernel.js` (بعد `post_jailbreak()` مباشرةً)

```js
await post_jailbreak();

if (typeof window.mkReady === 'function') {
  try { window.mkReady(); }
  catch (err) { logger.error(`mkReady hook failed: ${err && err.message ? err.message : err}`); }
}
```

الخطاف **اختياري تماماً**: غياب `mkready.js` لا يُفشل السلسلة (تشغيل upstream المباشر
يبقى سليماً). و`post_jailbreak()` آخرها `load_bin()` يحمّل `payload.bin` (GoldHEN)
وينتظر انتهاء خيطه — فيكون خادم BinLoader جاهزاً لحظة نداء الخطاف.

### ب. في `wobkot/mkready.js` (ES5 خالص)

وظيفتان:

1. **بوابة AppCache**: لا تُحمَّل `src/main.js` قبل `applicationCache.status === 1`،
   ولا عند `updateready`/`obsolete` (يُطلب إعادة فتح المتصفح). مع كاش مثبّت سابقاً،
   يُعامل حدث `error` كتأكيد أوفلاين ويُكمل التشغيل. (منطق مطابق لـ`g2all/mkboot.js`).
2. **`window.mkReady`**: يُظهر `#mkReady` ثم — بعد 1.5ث — يُرسل أحد
   `../payloads/notify/notify-v1..v5.bin` عبر `POST` إلى BinLoader على المنفذ
   **9020 ثم 9090** بالتناوب (حتى 6 محاولات)، لأن الخادم يحتاج لحظةً ليقف.

---

## 5. `cache.manifest` (أوفلاين)

`wobkot/cache.manifest` (25 مدخلاً · 0.67 MB) — `# build=d0f124c5`. يسرد:

- الأصول المشتركة: `../style.css`، الشعار، الأيقونة، الخطوط الأربعة، `../brand/quotes.js`.
- `index.html` و`mkready.js`.
- سلسلة المحرّك كاملة: `src/main.js`, `src/misc.js`, `src/lapse.js`, `src/thread.js`,
  `src/worker.js`, `src/userland.js`, `src/kernel.js`, `src/ps4/impl.js`,
  `src/ps4/afterglow.js`, `src/ps4/payload.bin`.
- إشعارات البصمة: `../payloads/notify/notify-v1..v5.bin`.

مسار كل مدخل نسبةً إلى **ملف الـmanifest** (داخل `wobkot/`) لا إلى الصفحة.

**التدفق أوفلاين**: افتح الصفحة مرة واحدة على الشبكة المحلية حتى تُثبَّت الحزمة
(`cached`)، ثم أغلق المتصفح وأعِد فتحه — تعمل الآن من الكاش حتى لو أُطفئ المضيف.

---

## 6. سلسلة التشغيل (مختصر)

```
mkready.js  ──(AppCache IDLE)──►  src/main.js
  │
  ├─ misc.js            كشف الإصدار + الأنواع
  ├─ ps4/impl.js        exploit() ─► afterglow.js ─► userland_main()
  ├─ userland.js        البدائي arw (قراءة/كتابة العناوين)
  └─ kernel.js          kernel_main():
                          exploit()      ← سلسلة البيضة
                          find_all_proc()
                          jailbreak()    ← cr_uid/prison/caps
                          notify('Jailbroken !!')
                          post_jailbreak() ─► kexec shellcode ─► load_bin(payload.bin = GoldHEN)
                          window.mkReady()   ← إشعار البصمة الذهبية + البطاقة
```

---

## 7. الربط داخل البوابة

- `ps4-host/index.html`: بطاقة `wobkot/` بعنوان «9.00 – 14.02» ضمن الأركان الأربعة.
- البوابة الآن **أربعة أبواب فقط**: `505/` (الذهبي) · `672/` · `wobkot/` · `g2all/index.html`.
  حُذف `classic.html` القديم، و`ps4-host/cache.manifest` (مولّد بـ`tools/build_hub_manifest.py`) يضمّ `index.html` فقط من صفحات البوابة.

---

## 8. التحقق

- `python3 ps4-host/gold/tools/verify.py` → `wobkot/cache.manifest` OK (25 مدخلاً)، صفر مشاكل.
- فحص HTTP: `index.html`، `mkready.js`، وكل مدخل manifest يستجيب 200 (صفر 404).
- `mkready.js` بلا ES6؛ تعديل `kernel.js` وحده (سطر خطاف) داخل ملف مستورد.

---

## 9. غير مُختبَر على العتاد

الواجهة والخطاف والـmanifest تحقّقت ساكناً (verify + HTTP + قراءة الكود)، ولم تُختبر
سلسلة wobkot الكاملة على جهاز PS4 حقيقي في هذه الجلسة. إن لم يقم BinLoader على
9020/9090 فوراً، تُعاد المحاولة 6 مرات؛ وإن بقي مغلقاً تظهر البطاقة الذهبية دون
إشعار البصمة (لا يتوقف التفعيل).
