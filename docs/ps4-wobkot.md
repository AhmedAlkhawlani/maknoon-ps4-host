# ps4-host/wobkot — محرّك PS4 (9.00 – 14.02) بهوية مكنون الذهبية

مرجع توثيقي لمجلد `ps4-host/wobkot/`: نسخة **مُضمَّنة (vendored)** من محرّك
[wobkot](https://github.com/ufm42/wobkot) الخاص بـ PS4، بواجهة **مكنون الذهبية**
الكاملة (كـ`505/` و`672/`)، وخطاف نجاح يُظهر إشعار البصمة الذهبية **داخل الذاكرة**
ويعرض بطاقة التوقيع. لم تُمسّ خوارزمية الاستغلال (`lapse.js` / `userland.js`).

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

## 2. الملفات المُضمَّنة (vendored) وما عُدِّل فيها

مجلد `wobkot/src/` كما هو من المصدر، عدا:

- **`src/kernel.js`**: خطاف `window.mkReady()` بعد `post_jailbreak()` (اختياري).
- **`src/ps4/impl.js`**: `load_bin()` صار غلافاً حول `load_bin_path(path)`، وأُضيفت
  `mk_notify()` (حقن الإشعار داخل الذاكرة) ويُنادى بها بعد `load_bin()` — انظر §4.

| الملف | الدور |
|---|---|
| `src/main.js` | نقطة الدخول: يحمّل الأجزاء ثم يشغّل `main()` |
| `src/misc.js` | الأنواع البدائية (`BInt`, `Struct`, `NativeFunction`…) وكشف الإصدار |
| `src/ps4/impl.js` | تكامل PS4: `exploit()`, `post_jailbreak()`, `load_bin_path()`, `mk_notify()` |
| `src/ps4/afterglow.js` | سلسلة البيضة (afterglow) و`exploit_main()` |
| `src/lapse.js` | سلسلة/utm مساعدة + `Thread` (لم تُعدّل) |
| `src/thread.js` / `src/worker.js` | غلاف `Worker` ومنطق العامل |
| `src/userland.js` | البدائي `arw` + `notify()` النظامي + `userland_main()` (لم تُعدّل) |
| `src/kernel.js` | الاستغلال النووي: `exploit` → `jailbreak` → `post_jailbreak` → خطاف `mkReady` |
| `src/ps4/payload.bin` | البصمة المحقونة: **GoldHEN 2.4b18.14** (مطابقة لـ`g2all/goldhen_2.4b18.14.bin`) |

---

## 3. الواجهة الذهبية (`wobkot/index.html`)

هوية مكنون الكاملة، **محليّة داخل `wobkot/`**: `gold.css` (خلفية `#0C0E11`، ذهبي
`#D4AF37`/`#F0C75E`) و`brand/` (الشعار `brand/mark.svg`، الأيقونة، خطوط PlexAr
الأربعة، `brand/quotes.js`). **لا اعتماد على `../style.css` الكلاسيكي.**

- `<html … manifest="cache.manifest" data-mk-engine="wobkot">`.
- الشريط العلوي: الشعار + `مِفتاح مكنون` + `chip GOLD` + `#mkStatus` (شارات الكاش والإصدار).
- البطل: `kicker` + `title` + `lead`، ثم `#mkQuote` (العبارة اليومية من `brand/quotes.js`).
- `fwcard` + `#mkCacheStrip` (شريط تقدّم الكاش).
- `#mkAuto` = **شريط العدّاد الذهبي السفلي** (`cd` / `cd__num` / `cd__fill`).
- `#mkBar` + `#msgs` + `<pre id="console">` (سجلّ تشغيل هادئ).
- `#mkGate` = بوابة الدخول بزر واحد **«ابدأ الدخول والتفعيل»**.
- `#mkReady` = بطاقة التوقيع الذهبية (وسط الشاشة عند النجاح).
- تُحمَّل `mkready.js` وحدها — وهي التي تُقلع المحرّك بعد الزر + العدّاد.

---

## 4. خطاف النجاح والإشعار — سبب غياب الإشعار على 12.02 وإصلاحه

### أ. المشكلة (تشخيص)

على 12.02 نجح الاستغلال بسرعة، لكن **إشعار `notify-v*.bin` لم يظهر**. المسار القديم
كان يرسل البايلود من الصفحة إلى **BinLoader 9020/9090** بعد 1.5ث من `mkReady`. هذا
المسار هشّ: يعتمد على أن يكون خادم BinLoader قد وقف فعلاً، وعلى نجاح `XHR` من صفحة
الأصل (IP الجهاز) إلى `127.0.0.1`، وعلى المنفذ الصحيح لبناء GoldHEN على 12.02.

### ب. الحل (حقن داخل الذاكرة — الطريقة التي طلبها المستخدم)

بايلودات `notify-v*.bin` **مسطّحة**، مدخلها `jmp _main` عند الإزاحة 0 (بلا `exit()`)،
تماماً كـ`payload.bin` (GoldHEN). لذلك صار حقنها **داخل الذاكرة** آمناً ومكافئاً:

```js
// src/ps4/impl.js — بعد تحميل GoldHEN
await load_bin();          // load_bin_path('src/ps4/payload.bin')
await mk_notify();         // load_bin_path('../payloads/notify/notify-v1.bin')
```

`load_bin_path(path)` هي نفس آلية GoldHEN: `mmap(RWX)` ثم `mem.copy` ثم
`pthread_create(entry)` ثم `pthread_join`. `mk_notify()` محمية بـ`try/catch` فلا
تُسقط السلسلة، وتضبط `window.mkNotifyDone = true` عند النجاح.

هذا يلغي الاعتماد على الشبكة/المنفذ/CORS تماماً. ومسار BinLoader يبقى **احتياطاً**
في `mkready.js` فقط إن لم يضبط المحرّك `mkNotifyDone`.

### ج. في `src/kernel.js`

```js
await post_jailbreak();                    // ينتهي بـ load_bin + mk_notify
if (typeof window.mkReady === 'function') {
  try { window.mkReady(); }                // بطاقة + خروج من ملء الشاشة
  catch (err) { logger.error(...); }
}
```

---

## 5. التجربة الموحّدة (نفس فلسفة 505/672/g2all)

`wobkot/mkready.js` (ES5 خالص) — آلة حالة واحدة:

1. **بوابة كاش صارمة:** لا شيء يُشغَّل قبل `applicationCache.status === 1` (IDLE).
   في الانتظار **توقّف هادئ** (شريط الكاش فقط، بلا ثغرة وبلا عدّاد). ومع كاش مثبّت
   سابقاً، حدث `error` = تأكيد أوفلاين.
2. **عند الجاهزية (أو الأونلاين):** تظهر بوابة `#mkGate` بالشعار وزر واحد.
3. **الضغط:** `requestFullscreen` + واجهة ذهبية صافية + شريط العدّاد السفلي **3… 2… 1**.
4. **عند الصفر:** يُحمَّل `src/main.js` مرة واحدة (لا يبدأ تلقائياً قبل الزر والعدّاد).
5. **النجاح:** `window.mkReady` يُخرج من ملء الشاشة ويُظهر `#mkReady`.

---

## 6. `cache.manifest` (أوفلاين)

مولّد آلياً بـ`python3 wobkot/tools/build_manifest.py` (25 مدخلاً):

- الأصول المحليّة: `gold.css`، `brand/favicon.svg`، `brand/mark.svg`، الخطوط الأربعة، `brand/quotes.js`.
- `index.html` و`mkready.js`.
- سلسلة المحرّك: `src/main.js`, `src/misc.js`, `src/lapse.js`, `src/thread.js`,
  `src/worker.js`, `src/userland.js`, `src/kernel.js`, `src/ps4/impl.js`,
  `src/ps4/afterglow.js`, `src/ps4/payload.bin`.
- إشعارات البصمة: `../payloads/notify/notify-v1..v5.bin`.

مسار كل مدخل نسبةً إلى **ملف الـmanifest** (داخل `wobkot/`). البصمة `# build=` محسوبة
SHA-256 لأول 8 خانات وتتغيّر تلقائياً عند إعادة التوليد.

**التدفق أوفلاين**: افتح الصفحة مرة على الشبكة المحلية حتى تُثبَّت (`cached`)، ثم
أغلق المتصفح وأعِد فتحه — تعمل من الكاش حتى لو أُطفئ المضيف.

---

## 7. الربط داخل البوابة

- `ps4-host/index.html`: بطاقة `wobkot/` بعنوان «9.00 – 14.02» ضمن **الأركان الأربعة**:
  `505/` (الذهبي) · `672/` · `wobkot/` · `g2all/index.html`. لا وصلة إلى أي مجلد محذوف.

---

## 8. التحقق

- `python3 ps4-host/gold/tools/verify.py` → `wobkot/cache.manifest` OK، صفر مشاكل.
- فحص HTTP عبر `serve.py`: الصفحة وكل مدخل manifest يستجيب 200 (صفر 404).
- `mkready.js` بلا ES6 (`node --check` نظيف)، وكل عناصر الربط موجودة مرة واحدة.

---

## 9. ملاحظة صدق

الواجهة والخطاف والـmanifest تحقّقت ساكناً (verify + HTTP + لقطات شاشة)، والإشعار
بالحقن داخل الذاكرة لم يُختبَر على عتاد PS4 12.02 حقيقي في هذه الجلسة. إن بقيت أي
حالة حافة، يظل مسار BinLoader احتياطاً — والتفعيل نفسه لا يتوقف أبداً بسبب الإشعار.