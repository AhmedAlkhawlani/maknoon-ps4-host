# مصادر ps3-host — التحقق والبصمات

كل ملف في هذا المجلد مأخوذ من حزمة PS3Xploit الرسمية. لم يُكتب أي كود
استغلال ولا أي إزاحة ذاكرة يدوياً.

## المصدر الأساسي

| البند | القيمة |
|---|---|
| المستودع | https://github.com/PS3Xploit/PS3HEN |
| الحزمة | `html/hen_installer/offline_local/offline.zip` |
| الرابط | https://raw.githubusercontent.com/PS3Xploit/PS3HEN/master/html/hen_installer/offline_local/offline.zip |
| حجم الحزمة | 935,941 بايت |
| SHA-256 | `b61f0eec2ae4c7222c21e9e64501e2105c748e7741898e0808d484b93e7a4d84` |

> ملاحظة: قائمة Releases في المستودع فارغة حالياً (حُذفت)، لذا المصدر
> المعتمد هو المسار أعلاه داخل شجرة `master`. أُعيد تنزيله والتحقق من
> بصمته أثناء البناء — طابقت القيمة المسجّلة حرفياً.

الحزمة تحتوي 4.80 حتى 4.93 + نسختَي DEX (4.82D و4.84D) + `index.html`
+ `ps3hen_v100.js`. استُخدمت منها إصدارات CEX المطلوبة فقط.

## المحرّك (مكرّر في كل مجلد — بلا `../`)

| البند | القيمة |
|---|---|
| الملف | `ps3hen_v100.js` |
| المصدر | `master` (وليس نسخة `offline.zip`) |
| الحجم | 105,897 بايت |
| SHA-256 | `0b110bf3722c15470dfad0abd91f6a1bd9e8acadb6f551cc31daf85daa9c5c93` |

لم يُعدَّل حرف واحد. لا يحتوي أي مرجع شبكة: صفر `http://` · `https://` ·
`XMLHttpRequest` · `fetch`. صفر `const` / `let` / `=>`.

### لماذا لم نستخدم محرّك `offline.zip`؟

محرّك الحزمة (`3b73df02…`, 108,824 بايت) فيه **خلل حقيقي في 4.93**:

```js
var fwCompat = [... ,"4.91","4.92"];        // 35 عنصراً: الفهارس 0..34
...
case fwCompat[35]:                          // ⇒ undefined
    loadcex_493();
    break;
```

`fwCompat[35]` قيمة غير معرّفة، و`switch (fwVersion)` لا يطابقها أبداً،
فيسقط 4.93 إلى `default:` ويُعطّل كل شيء. أُثبت ذلك بتشغيل `ps3chk()`
داخل Node مع DOM وهمي:

| المحرّك | الإصدار | الناتج |
|---|---|---|
| `offline.zip` | 4.93 | `disable_all()` + تنبيه «not compatible» |
| `master` | 4.93 | `loadcex_493()` ✅ |
| `master` | 4.92 | `loadcex_492()` ✅ |
| `master` | 4.89 | `loadcex_489()` ✅ |
| `master` | 4.94 | `disable_all()` + تنبيه (سلوك صحيح) |

الرسالة نفسها متناقضة: تقول «not on FW 4.80 - 4.93» ثم ترفض 4.93.
أصلحه المشروع الرسمي بإضافة `"4.93"` إلى المصفوفة — **أخذنا ملفه كما هو**
بدل تعديل كود الاستغلال بأيدينا (صفر تخمين).

الفرق بين المحرّكين سطران فقط (مصفوفة `fwCompat` + مسافة زائدة)، وفرق
الحجم كله من نهايات الأسطر (CRLF مقابل LF). لا تغيير في أي دالة.

## البايلودات

كل ملف `PS3HEN.p3t` بحجم 1,114,112 بايت (`0x110000`) — وهو نفس طول القراءة
داخل المحرّك. البصمات مطابقة للحزمة الرسمية ومطابقة للمخدوم عبر HTTP.

| الإصدار | المسار | SHA-256 |
|---|---|---|
| 4.89 | `489/4.89/PS3HEN.p3t` | `f143b05fd0c0d4c6e3e5b90607f6e1f2d8e54c88f00db352a9763507e14a322d` |
| 4.90 | `490/4.90/PS3HEN.p3t` | `7262535eca4b375e21ea595ab7f8fcedbcf717bb7f93186c02570dd3b588cb5e` |
| 4.91 | `491/4.91/PS3HEN.p3t` | `15b5c13635705ac36b2c7355ec346534448c862fa05239c3abac5ca8a2141217` |
| 4.92 | `492/4.92/PS3HEN.p3t` | `4be95abbd7e17139a8b4f53a94d5295e2fb63ff508030157627125e79b1b0e18` |
| 4.93 | `493/4.93/PS3HEN.p3t` | `4d67551fc0bb28210ce917c554a1222049616cd26e075ebb06d3a1f6f0e9d332` |

## لماذا المسار `489/4.89/PS3HEN.p3t`؟

صفحة الأوفلاين الرسمية تنزّل البايلود عبر:

```js
window.location.href = fwVersion + '/PS3HEN.p3t';
```

حيث `fwVersion` مقروء من User-Agent (مثل `4.89`). فوضع البايلود في مجلد
`4.89/` داخل مجلد الإصدار يجعل المسار صحيحاً **دون تعديل أي سطر JS**.

## التنزيل التلقائي عند فتح الصفحة (سلوك رسمي)

الصفحة الرسمية فيها:

```html
<body id="bodyId" onload="javascript:downloadhen()">
```

أي أن فتح الصفحة يبدأ تنزيل `PS3HEN.p3t` فوراً — وهذا مقصود: المحرّك
يقرأ البايلود من `/dev_hdd0/theme/PS3HEN.p3t`. أُبقي كما هو حرفياً.

تحقّقنا في متصفح حقيقي (Chromium + معالجة تنزيلات) أن الصفحة **تبقى
معروضة** ويُطلق التنزيل `PS3HEN.p3t`، ولا تُستبدل بالملف:

```
url       : /ps3-host/489/index.html      (لم يتغيّر)
downloads : ["PS3HEN.p3t"]
errors    : []
```

> في لقطة الشاشة الآلية فقط (أداة headless بلا معالجة تنزيلات) يظهر
> `ERR_INVALID_RESPONSE` — وهو قصور في أداة اللقطة لا في الصفحة.

سلسلة المسار الكاملة (من التنزيل حتى إنشاء الأيقونة)، وإثبات عدم وجود أي
تحميل `.pkg`، في **§15**.

## الرابط الثاني `fwVersion + 'D/PS3HEN.p3t'`

- `downloadhenD()` مخصّص لنسخ **DEX** (Developer) فقط.
- في `dex()`، فروع 4.85 حتى 4.93 **معلّقة بالكامل** في المصدر الرسمي،
  أي أن `downloadhenD()` لا تُستدعى على CEX 4.89–4.93 إطلاقاً.
- مربّع DEX مخفي ومعطّل في الصفحة (`visibility:hidden` + `disabled`).
- لذلك أُبقيت الدالة كما هي بلا تغيير، ولم نُشحن أي بايلود DEX.

## 4.93 مدعوم فعلاً

- `ps3chk()` يستدعي `loadcex_493()`.
- `loadcex_493()` معرّفة وبها جدول إزاحات كامل (`toc_addr_493` …، 95 موضعاً).
- رسالة عدم الدعم تقول: `4.80 - 4.93`.

## Auto-HEN مقابل المثبّت العادي

| البند | `index.html` (عادي) | `auto/index.html` |
|---|---|---|
| عدد الضغطات | ضغطتان: تهيئة ثم تثبيت | ضغطة واحدة ثم تشغيل تلقائي |
| وضوح الحالة | يعرض «تمّ التهيئة» قبل التثبيت | يشغّل بعد 3 ثوانٍ بلا تأكيد |
| حساسية الإعداد | متوسطة | يحتاج Home Page = about:blank عند الفشل |
| القرار | **اعتمدناه** — أوضح وأسهل في التشخيص | لم يُستخدم |

## مطابقة الـ DOM

كل معرّفات الصفحة الرسمية موجودة كما هي: `bodyId` · `btnROP` ·
`btnTrigger` · `btnReset` · `reset` · `auto_close` · `dex` · `dex_txt` ·
`result` · `log` · `exploit` · `trigger` · `footer`.

المستثنى الوحيد: `headerId` (حاوية تنسيق فقط) — المحرّك لا يشير إليها
إطلاقاً (صفر إشارة). وكل معالجات `onclick` مطابقة حرفياً:
`initROP(true)` · `triggerX()` · `autoclose()` · `dex()` · `disable_trigger()`.

المحرّك لا يستخدم `getElementById` إلا على `trigger`، وباقي الدوال تمرّ
عبر `log` · `result` · `footer` · `btnTrigger` — وكلها موجودة.

## تنسيق فقط: تصحيح ألوان المحرّك على الخلفية الداكنة

المحرّك يكتب ألواناً مصمّمة لخلفية فاتحة (`#FFD097`)، وهي غير مقروءة
على خلفيتنا `#14171C`. عولج ذلك في `gold.css` وحده، بلا لمس المحرّك:

| ما يكتبه المحرّك | المشكلة | الحل |
|---|---|---|
| `<font color=%22386E38%22>` | قيمة غير صالحة ⇒ لون داكن | `.p3result font{color:inherit!important}` |
| `<span style='color:#000000'>` | أسود غير مرئي | `.p3result span{color:inherit!important}` |
| `<font color='red'>` | صالح — يجب أن يبقى | `.p3result font[color="red"]{color:#FF6B6B!important}` |
| `<hr>` داخل `#footer` و`#log` | خط أبيض صارخ | `#footer hr, .p3log hr {display:none}` |

النتيجة المقيسة بـ `getComputedStyle`:

```
success   rgb(127, 217, 138)   أخضر
installed rgb(127, 217, 138)   أخضر
failure   rgb(255, 107, 107)   أحمر
```

## ترويسات `serve.py` لـ `.p3t`

الخادم الرسمي `ps3xploit.me` يرسل:

```
Content-Type: application/octet-stream
Content-Disposition: attachment
Accept-Ranges: bytes
```

`serve.py` يرسل نفس الشيء، **بلا `filename=`**، حتى لا يغيّر متصفح PS3
اسم الملف أو مساره. المحرّك يتوقع الملف في:

```
/dev_hdd0/theme/PS3HEN.p3t
```

## نتائج التحقق (آخر بناء)

| الفحص | النتيجة |
|---|---|
| كل ملفات `ps3-host/` عبر HTTP | 18/18 = 200 |
| `Content-Type` للـ `.p3t` | `application/octet-stream` |
| `Content-Disposition` | `attachment` |
| `Range: bytes=0-0` | 206 + `bytes 0-0/1114112` |
| SHA-256 للبايلودات (HTTP مقابل القرص مقابل الحزمة) | 5/5 مطابق |
| روابط خارجية (`http://` · `ps3xploit`) | صفر |
| ES6 (`const`/`let`/`=>`/`fetch`) في الملفات المكتوبة | صفر |
| CSS حديث (grid/flex/`var()`/`rem`/`calc`) | صفر |
| عناصر HTML5 (`section`/`header`/`main` …) | صفر |
| أخطاء JS عند التحميل | صفر |
| الحجم الكلي | 5.9 ميجابايت (18 ملفاً) |

## ما لم يُتحقق منه

- لم يُختبر التثبيت على جهاز PS3 حقيقي. التحقق هنا: تطابق البصمات، سلامة
  المسارات، صفر روابط خارجية، صحة اختيار نسخة المحرّك، وتوافق الصفحة مع
  متصفح 2012.

---

## 13. التوسيع إلى 4.80 – 4.93 (14 مجلداً مستقلاً)

كل الإصدارات الـ14 تستخدم **نفس المحرّك** (`0b110bf3…`) وبنية مستقلة بلا `../`:

```
ps3-host/480/4.80/PS3HEN.p3t … ps3-host/493/4.93/PS3HEN.p3t
```

البايلودات مأخوذة من حزمة 3.6.0 الرسمية أعلاه (SHA-256 للحزمة `b61f0eec…`).
تحقّق ثلاثي لكل ملف: **HTTP = القرص = الحزمة** — صفر اختلاف.

| الإصدار | SHA-256 للبايلود | المتطلب الرسمي |
|---|---|---|
| 4.80 | `0a4f2b2f8d3c61f8…` | **CEX OFW 4.80** |
| 4.81 | `dc6e11ade98c45c6…` | **CEX OFW 4.81** |
| 4.82 | `c9d0b31a8e162ccf…` | **CEX OFW 4.82** |
| 4.83 | `c74e826a10f82ff5…` | HFW 4.83.1 |
| 4.84 | `9e087b1f3e231d55…` | HFW 4.84.2 |
| 4.85 | `b05c9879c77cebad…` | HFW 4.85.1 |
| 4.86 | `357732470ca8aa3b…` | HFW 4.86.1 |
| 4.87 | `872eba5bc119c535…` | HFW 4.87.1 |
| 4.88 | `c67b34fb29b9bb17…` | HFW 4.88.1 |
| 4.89 | `f143b05fd0c0d4c6…` | HFW 4.89.1 |
| 4.90 | `7262535eca4b375e…` | HFW 4.90.1 |
| 4.91 | `15b5c13635705ac3…` | HFW 4.91.1 |
| 4.92 | `4be95abbd7e17139…` | HFW 4.92.1 |
| 4.93 | `4d67551fc0bb2821…` | HFW 4.93.1 |

**تمييز مهم من README الرسمي:** الإصدارات **4.80 – 4.82 تعمل على OFW مباشرةً**
ولا تحتاج HFW إطلاقاً. من **4.83** فصاعداً يلزم HFW. لذلك نصوص صفحات
480/481/482 تقول «OFW» لا «HFW» — وهذا ليس تبسيطاً بل شرط رسمي.

**لماذا لم نأخذ بايلودات الهارد الخارجي؟** لأنها من HEN 3.1.1/3.2.2 (أقدم)،
بينما حزمة 3.6.0 الرسمية تضم 4.80 – 4.93 كاملة. أخذ الأحدث من مصدره أنظف
من خلط محرّك 3.6.0 ببايلود 3.2.2.

## 14. صور HFW التي فُحصت على هارد العمل — مرجع فقط

هذه الملفات **لم تُنسخ إلى المشروع** (205 MB لكل صورة، ولا لزوم لها للاستضافة).
وُثّقت هنا كمرجع تحقّق فقط. كلها قراءة فقط من الهارد الخارجي.

| الصورة | الحجم | SHA-256 | MD5 |
|---|---|---|---|
| 4.93.1 HFW | 205,929,009 | `1feae7f8b333c97f705974a5cff74e9805a6b7dc5e9e5133a6e3c5a3e6dcdc6e` | `D5B1F953972D0FBBBA5981181D5DD086` |
| 4.89.1 HFW | 205,918,541 | `c45306221d49b37b6f89c5f65afd5a0661f7808d66a09dba60f2c067029709e1` | `1746FD1A7BA9F6DBB9428C9C64B54B0A` |
| 4.88.1 HFW | 205,867,854 | `cfbb1ac605ce1caa8284742e0ec17e5ae3359bd759907fbb73527d0ca81454a7` | `23F60BAF3C3D38BC77AA452E770D1248` |
| 4.87.1 HFW | 205,867,420 | `005ca9efbca2f21fc5713cc56a5c33ea6bca51b008f0bf0cf2638b56820a4fb6` | `9FCD8EFAB97EC54E52EF7DA4FFF1FE15` |
| 4.84.2 HFW | 205,877,622 | `8cb723cbfe69441648b9b9853cebbd39e89ae194ae83f20a437611d25fba1973` | `4247362B54FADD2E4D7C09007F720803` |
| 4.84 OFW | 206,146,716 | `3bd059c6fdc9757aa59db921ab4ff1743134801de7e00e814efd57621471823f` | `DA485A99E39105B2CCFFA5AF59F82221` |
| ⚠️ 4.84.2 REBUG RE (**CFW**) | 213,201,802 | `d14b416d535fee6c839bec521d4663d21032557aa00120634ce5de8c47d20e74` | `9211252D41841461C6299BFAD48FA7F1` |

**تحقّق مستقل لـ4.88.1:** MD5 أعلاه `23F60BAF3C3D38BC77AA452E770D1248` هو
نفس البصمة المنشورة علناً لحزمة HFW 4.88 الرسمية (PSXHAX) ⇒ الملف أصلي.

### ⚠️ تحذير REBUG
الملف الموجود في `HFW 4.88/PS3/PS3/UPDATE/PS3UPDAT.PUP` **ليس HFW** — إنه
**REBUG 4.84.2 RE**، أي **CFW**. الاسم المضلّل للمجلد الأب خطر: تثبيت CFW
على جهاز OFW مرفوض وقد يكون وقعه كارثياً. لا يُستخدم أبداً على أجهزة العملاء.

---


## 15. من أين يأتي البايلود؟ وهل يلزم أي `.pkg`؟ (فحص 2026-12-05)

> **تصحيح مهم.** النسخة الأولى من هذا القسم (كوميت `bae6773`) خلصت إلى أنه
> «لا يوجد أي تحميل `.pkg` إطلاقاً». هذا **خطأ**، وقد صُحّح هنا بعد فحص مجلد
> `henplugin/` في المستودع، وهو المجلد الذي يحوي إضافة VSH.
>
> **الخلاصة الصحيحة:** البايلود `.p3t` نفسه لا يتصل بالشبكة أبداً. لكن إضافة
> VSH التي يحمّلها البايلود (`HENplugin.sprx`) **تنزّل حزمة `.pkg` فعلاً**
> من `www.ps3xploit.me` على المنفذ 80 بعد إغلاق المتصفح — وهو بالضبط ما وصفه
> المستخدم.

### 15.1 سلسلة المسار الكاملة

| # | الحدث | المصدر |
|---|---|---|
| 1 | فتح الصفحة ⇒ `downloadhen()` | `<body onload="javascript:downloadhen()">` |
| 2 | المتصفح ينزّل `4.XX/PS3HEN.p3t` | مسار **نسبي** ⇒ من خادمنا |
| 3 | المتصفح يحفظه في `/dev_hdd0/theme/PS3HEN.p3t` | مجلد تنزيلات المتصفح |
| 4 | المحرّك يقرأه في الذاكرة | `sc_fs_open` + `sc_fs_read` بـ`0x110000` |
| 5 | البايلود يثبّت النواة ويحمّل `HENplugin.sprx` | `prx_load_module("/dev_hdd0/HENplugin.sprx")` |
| 6 | **الإضافة تنزّل `.pkg`** | `download_interface->DownloadURL(...)` |
| 7 | الإضافة تثبّت الحزمة | `game_ext_plugin->installPKG("/dev_hdd0/Latest_HEN_Installer_signed.pkg")` |

**الخطوة 4 بالحرف** — `ps3hen_v100.js` السطر 37:

```js
var usb_sp='/dev_hdd0/theme/PS3HEN.p3t';
```

وحجم القراءة `0x110000` = 1,114,112 بايت = حجم البايلود بالضبط.

### 15.2 البايلود `.p3t`: صفر روابط

مسح بايتات مباشر (`grep -aob`) على المحرّك وعلى الـ14 بايلوداً:

| النمط | المحرّك | 14 بايلود |
|---|---|---|
| `http` · `ps3xploit` · `.pkg` · `Latest_HEN` | 0 | 0 |

الموضعان الوحيدان لسلسلة `pkg` داخل البايلود هما اسم `hen_pkg_manager_full.xml`
— مدخل XMB لمدير الحزم، لا تنزيل.

### 15.3 صفحة الأونلاين: رابط الـ`.p3t` فقط

`html/hen_installer/index.html` (أونلاين):

```js
window.location.href = 'http://ps3xploit.me/hen/installer/' + fwVersion + '/PS3HEN.p3t';
```

`offline_local/offline/index.html` (أوفلاين): نفس السطر بلا نطاق.
الفرق سطر واحد، وصفحاتنا تستخدم النسخة النسبية (لا `ps3xploit` ولا `http://`
في أي صفحة إصدار — مُتحقَّق).

### 15.4 التنزيل الحقيقي للـ`.pkg` — من `henplugin/main.c`

هذا هو مصدر الالتباس الذي صُحّح. الثوابت:

```c
#define SERVER_PORT htons(80)                 // السطر 48 — HTTP لا HTTPS
#define HOST_SERVER "www.ps3xploit.me"        // السطر 49
```

القالب (السطر 483) والاستدعاء (السطر 629):

```c
const wchar_t* pkg_url_tmp = L"http://www.ps3xploit.me/hen/%ls/%ls/%ls/installer/Latest_HEN_Installer%ls";
...
swprintf(pkg_url, sizeof(pkg_url), pkg_url_tmp,
         build_type_path, fw_version, kernel_type, pkg_suffix);
download_interface->DownloadURL(0, pkg_url, (wchar_t*)pkg_dl_path);   // pkg_dl_path = /dev_hdd0
```

ترتيب الوسائط هو `(build_type, fw_version, kernel_type, suffix)`، فينتج للـ4.93 CEX:

```
http://www.ps3xploit.me/hen/release/493/cex/installer/Latest_HEN_Installer_signed.pkg
```

| الجزء | القيم |
|---|---|
| `build_type` | `release` أو `dev` |
| `fw_version` | `480` … `493` (تُقرأ من peek على نواة lv2) |
| `kernel_type` | `cex` أو `dex` |
| `suffix` | `_signed.pkg` أو `_WMM_signed.pkg` (إن وُجد webMAN-MOD) |

يُحفظ في `/dev_hdd0/Latest_HEN_Installer_signed.pkg` ثم يُثبَّت عبر
`game_ext_plugin->installPKG()` — نفس محرّك «تثبيت ملفات الحزمة» في XMB.

**شرط التشغيل** (`main.c`، السطور 1052–1080):

```c
do_install_hen = cellFsStat("/dev_flash/vsh/resource/explore/icon/hen_enable.png", &stat);
hen_restore    = cellFsStat("/dev_hdd0/game/PS3XPLOIT/USRDIR/hen.installed", &stat);
do_update      = (cellFsStat("/dev_hdd0/hen_updater.off", &stat) ? hen_updater() : 0);

if ((do_install_hen != 0) || (do_update == 1) || (hen_restore != 0)) {
    ... downloadPKG_thread2();  installPKG_thread();
}
```

⇒ على جهاز **جديد** تكون أيقونة `hen_enable.png` غير موجودة ⇒ `do_install_hen != 0`
⇒ **التنزيل يحدث دائماً** في التثبيت الأول. وعند النجاح تُحذف الحزمة المؤقتة
عند الإقلاع التالي:

```c
cellFsUnlink("/dev_hdd0/Latest_HEN_Installer_signed.pkg");
```

### 15.5 فحص التحديث: `hen_version.bin`

`hen_updater()` يفتح TCP إلى `www.ps3xploit.me:80` ويرسل:

```
GET /hen/hen_version.bin HTTP/1.0        (أو /hen/hen_version_dev.bin)
```

ثم يقرأ **آخر بايتين** من الرد كـ`uint16` ويقارنها بـ`hen_version`.
إن كانت أحدث ⇒ `return 1` ⇒ تنزيل الحزمة.

- إن فشل التحليل (DNS أو اتصال): يطبع رسالة ويعيد `0` ⇒ **لا تحديث إجباري**.
- لكن هذا لا يعفينا من الحاجة للحزمة، لأن شرط `do_install_hen` مستقل عنه.

### 15.6 ملفات `.pkg` في المستودع: صفر

شجرة `master` (245 ملفاً) لا تحوي أي `.pkg` — لا `3.6.0_signed.pkg` ولا
`493C`/`488C`. الموجود: `PS3HEN.BIN_CEX_480` … `_493` (1,114,112 لكل واحد)،
و`offline.zip` بلا PNG/XML/PKG. ⇒ الحزم توزيع منفصل، لا مصدر git.

### 15.7 حزم `.pkg` على هارد العمل (مرجع — غير منسوخة للمشروع)

| الحزمة | الحجم | الإصدار |
|---|---|---|
| `Latest_HEN_Installer_signed.pkg` | 20,332,064 | = 3.5.0-493C حرفياً (`e0563753…`) |
| `Latest_HEN_Installer_3.5.0_signed-493C.pkg` | 20,332,064 | 4.93 |
| `Latest_HEN_Installer_3.2.2_signed-489C.pkg` | 21,284,576 | 4.89 |
| `Latest_HEN_Installer_3.2.2_signed-488C.pkg` | 20,164,944 | 4.88 |
| `Latest_HEN_Installer_3.1.1_signed-488C.pkg` | 11,761,872 | 4.88 |
| `Latest_HEN_Installer_3.0.2_signed-487C.pkg` | 10,960,720 | 4.87 |

معرّف المحتوى داخل الترويسة `CUSTOM-PS3XPLOIT_00-0000000000000000` ⇒ homebrew
بتوقيع مخصّص. الحجم يختلف بين `488C` و`489C` ⇒ الحزمة **تُبنى لكل إصدار**.

### 15.8 الأيقونة — مسارها الحقيقي

```
/dev_flash/vsh/resource/explore/icon/hen_enable.png      ← الصورة (توضعها الحزمة)
/dev_hdd0/hen/xml/hen_enable.xml                         ← تعريف المدخل
/dev_flash/hen/remap/xml/hen_enable.xml                  ← هدف إعادة التوجيه
```

- **الأيقونة صورة PNG** في مسار `dev_flash`، ووجودها هو **علامة «HEN مثبّت»**
  التي يفحصها الكود (`cellFsStat`) قبل كل تنزيل.
- البايلود لا يكتب XML ولا PNG: `main.c` يستدعي فقط
  `map_path("/dev_hdd0/hen/xml/hen_enable.xml", "/dev_flash/hen/remap/xml/hen_enable.xml", …)`
  و`cleanup_files()` يحذف المسارات القديمة.
- لذلك ملفات XML والـPNG تأتي **من الحزمة**، لا من البايلود ولا من المستودع.

### 15.9 الأثر على خادم القطعة — تغيّر جوهري

خلافاً لما ورد في النسخة الأولى من هذا القسم، **القطعة تحتاج فعلاً**:

| المطلوب | التفصيل |
|---|---|
| DNS | `www.ps3xploit.me` ⇒ `192.168.1.222` (و`ps3xploit.me` أيضاً للاحتياط) |
| HTTP 80 | لأن `SERVER_PORT = htons(80)` — لا HTTPS |
| المسار | `/hen/release/<fw>/cex/installer/Latest_HEN_Installer_signed.pkg` |
| الحزمة | المطابقة للإصدار (`493C` لـ4.93 · `488C` لـ4.88 …) |
| اختياري | `/hen/hen_version.bin` ببايتين (rev صغير) لمنع رسالة خطأ التحديث |

بدون ذلك: التثبيت الأول على جهاز جديد يفشل عند خطوة الأيقونة، لأن الإضافة
لا تجد الحزمة. **هذا أهم فرق عملي اكتُشف في هذه الجولة.**

---

## 16. التوحيد النهائي على 4.93 — القرار والأدلة (ديسمبر 2026)

بعد اكتشاف أن 4.80–4.92 تحتاج حزمة `.pkg` مستقلة لكل إصدار، تقرّر توحيد
المشروع كله على إصدار قياسي واحد: **HFW 4.93.1 + HEN 3.6.0**. هذا القسم
يوثّق الأدلة التي بُني عليها القرار، وحُذفت بموجبه مجلدات `480/`…`492/`.

### 16.1 أصول 493 على السيرفر الرسمي (قياس فعلي)

| المسار | HTTP | الحجم | SHA-256 |
|---|---|---|---|
| `/hen/hen_version.bin` | 200 | **2 بايت** | `03 60` = 3.6.0 |
| `/hen/release/493/cex/installer/Latest_HEN_Installer_signed.pkg` | 200 | **20,376,848** | `1c6e875a…1c5ac6fe` |
| `/hen/release/493/cex/installer/PS3HEN.BIN` | **404** | — | غير موجود |

- البايتان `03 60` يقرأهما `hen_updater()` كـ`uint16` من آخر بايتين.
- `PS3HEN.BIN` **ليس على السيرفر** — موقعه مستودع GitHub فقط.
- Cloudflare يحجب `https://` وكل طلب بلا User-Agent (403 challenge).
  لكن `main.c:698` يرسل UA يشبه Chrome/64 عبر **HTTP/1.0 على المنفذ 80**،
  لذلك البلايستيشن يمرّ بينما `curl` وحده يُحجب. أي أن مسار التحميل الرسمي حيّ.

### 16.2 `HEN_UPD.pkg` هو نفسه `Latest_HEN_Installer_signed.pkg` — بدليل البصمة

`henplugin/main.c` يفحص `/dev_usb00%d/HEN_UPD.pkg` ثم يستدعي
`package_install()` ← `installPKG(pkg_path)` — نفس الدالة المستخدمة للحزمة
المحمّلة من الشبكة. والملفان متطابقان بالبايت:

| الملف | الحجم | SHA-256 |
|---|---|---|
| `easyhen/4.93/HEN_UPD.pkg` | 20,332,064 | `e0563753…29ebb158` |
| `Latest_HEN_Installer_signed.pkg` (3.5.0-493C، على الهارد) | 20,332,064 | `e0563753…29ebb158` |

**نفس البصمة حرفياً ⇒ ملف واحد باسمين.** (نسخة easyhen هي 3.5.0؛ السيرفر
يقدّم 3.6.0 الأحدث بـ44,784 بايت.)

### 16.3 `PS3HEN.p3t` = `PS3HEN.BIN` — تحقّق متقاطع

| الملف | الحجم | SHA-256 |
|---|---|---|
| `ps3-host/493/4.93/PS3HEN.p3t` (مستخرج من 3.6.0) | 1,114,112 | `4d67551f…f0e9d332` |
| `PS3HEN.BIN_CEX_493` (مستودع PS3Xploit/PS3HEN) | 1,114,112 | `4d67551f…f0e9d332` |

`cmp` يثبتهما متطابقين ⇒ البايلود الذي نستضيفه أصلي 100%، ويمكن نسخه إلى
جذر الفلاشة باسم `PS3HEN.BIN` مباشرةً لمسار `enabler/usb`.

### 16.4 ترتيب التنفيذ في `henplugin_thread` — لماذا يعمل USB بلا شبكة

```
1. ترحيب + check_badwdsd
2. ★ حلقة /dev_usb000..007/HEN_UPD.pkg     ← قبل أي اتصال
      وُجد ⇒ package_install() ⇒ goto done
3. create_default_dirs / restore_act_dat
4. do_install_hen / hen_restore / فحص webMAN
5. do_update = hen_updater()                ← الشبكة، لا يُصل إليه
6. حذف الحزم المؤقتة + التحميل + التثبيت
```

`goto done` يقفز فوق `hen_updater()` كلياً ⇒ **صفر شبكة**. لكنه يقفز أيضاً
فوق إنشاء مجلدات ISO واستعادة `act.dat`، ولا يعيد التشغيل تلقائياً
(`reboot_flag` يبقى 0) — لذلك تظهر رسالة «reboot manually».

**ليس مسار تثبيت أول مستقل**: الحلقة داخل الإضافة، والإضافة لا تعمل إلا
وHEN في الرام. الترتيب الصحيح على جهاز بكر:
صفحتنا ← `PS3HEN.p3t` ← HEN في الرام ← يجد `HEN_UPD.pkg` ← يثبّت.

⚠️ تحذير easyhen الرسمي: أخرج الفلاشة بعد التثبيت، وإلا أُعيد التثبيت في
كل مرة يُشغَّل فيها HEN.

### 16.5 صفحات المُفعّل: فرق سطر واحد

| الصفحة | `usb_sp` | المصدر |
|---|---|---|
| `html/ps3hen_enabler_flash.html` | `/dev_flash/hen/PS3HEN.BIN` | 35,734 بايت — `689c1ed8…` |
| `html/ps3hen_enabler_usb000.html` | `/dev_usb000/PS3HEN.BIN` | 35,732 بايت — `7d751e3b…` |

الفرق بين الملفين **سطر واحد فقط**؛ بقية المحرّك متطابقة. كلاهما يُكتب
عبر `document.write` واحد يحوي الصفحة كاملة، و`showResult()` تستبدل
`#result` بالكامل — لذا أي تنسيق ذهبي يجب أن يبقى داخل ذلك الاستدعاء.

### 16.6 ما نستضيفه الآن

| المسار في المشروع | يُخدم عند | البصمة |
|---|---|---|
| `ps3-host/hen/hen_version.bin` | `/hen/hen_version.bin` | `03 60` |
| `ps3-host/hen/release/493/cex/installer/Latest_HEN_Installer_signed.pkg` | نفس المسار الرسمي | `1c6e875a…` |
| `ps3-host/hen/enabler/index.html` | `/hen/enabler/` | نسخة الفلاش، ذهبية |
| `ps3-host/493/enabler/index.html` | `/hen/enabler/usb/` | نسخة USB، ذهبية |
| `ps3-host/493/4.93/PS3HEN.p3t` | `493/4.93/PS3HEN.p3t` | `4d67551f…` |

الصفحتان الذهبيتان مشتقّتان آلياً من الملفين الرسميين: يُستبدل **استدعاء
`document.write` وحده**، ويُتحقَّق أن شريحة المحرّك (34,378 بايت) باقية
حرفياً في الخرج. الملفان الأصليان محفوظان بجانبهما للرجوع.

### 16.7 حارس الإصدار في `493/index.html`

`downloadhen()` يستخدم `fwVersion` العام من `ps3hen_v100.js`، أي أن جهاز
4.88 كان سيجلب `4.88/PS3HEN.p3t` غير الموجود (404 صامت). أُضيف `bootPage()`
الذي يمنع إعادة التوجيه ويُظهر سبباً عربياً واضحاً عند أي إصدار ≠ 4.93.
تم التحقق: 4.88 ⇒ صفر طلبات `.p3t`، و4.93 ⇒ طلب واحد ناجح.
