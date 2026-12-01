/*
 * notify.c — إشعار نظام PlayStation 4 بأيقونة مكنون الذهبية
 * ==========================================================
 * يبني خمسة بايلودات: notify-v1.bin … notify-v5.bin
 *
 * تصحيح مهم عن النسخة السابقة:
 *   الواجهة النصية  sceSysUtilSendSystemNotificationWithText(type, text)
 *   لا تقبل أيقونة مخصّصة — كانت تأخذ نصاً فقط، وهذا صحيح.
 *   لكن المسار الآخر  sceKernelSendNotificationRequest  يقبلها،
 *   عبر SceNotificationRequest.use_icon_image_uri + uri.
 *
 * البنية والاستدعاء مأخوذان من الـSDK نفسه، لا من الذاكرة:
 *
 *     libPS4/include/kernel.h
 *       typedef struct {
 *         int type;                // 0x00
 *         int req_id;              // 0x04
 *         int priority;            // 0x08
 *         int msg_id;              // 0x0C
 *         int target_id;           // 0x10
 *         int user_id;             // 0x14
 *         int unk1;                // 0x18
 *         int unk2;                // 0x1C
 *         int app_id;              // 0x20
 *         int error_num;           // 0x24
 *         int unk3;                // 0x28
 *         char use_icon_image_uri; // 0x2C
 *         char message[1024];      // 0x2D
 *         char uri[1024];          // 0x42D
 *         char unkstr[1024];       // 0x82D
 *       } SceNotificationRequest;  // الحجم 0xC30
 *
 *       extern int (*sceKernelSendNotificationRequest)
 *                  (int device, SceNotificationRequest *req, size_t size, int blocking);
 *
 *   وinitKernel() يحلّ المؤشّر — لا dlsym يدوي.
 *
 * مسار الأيقونة:
 *   تُضمَّن الصورة في الـELF (icon_png.h)، ويكتبها البايلود على القرص
 *   عند التشغيل، ثم يمرّر مسارها في req.uri. هذا نفس أسلوب GoldHEN:
 *   النظام يقرأ ملف PNG من القرص، لا صورة من الذاكرة.
 *
 * ⚠️ حدّ المنصّة:
 *   لم يُختبر على جهاز بعد. اختبره على بايلود منفصل قبل أي ربط تلقائي،
 *   وابدأ بنبرة واحدة (v1) لا بالخمس.
 *
 * البناء: انظر Makefile و .github/workflows/build-notify.yml
 */

#include "ps4.h"
#include "icon_png.h"

#ifndef VARIANT
#define VARIANT 1
#endif

#ifndef NOTIFY_TYPE
#define NOTIFY_TYPE 222
#endif

/* /user/data موجود على كل إصدارات PS4 وقابل للكتابة من البايلودات. */
#define MK_ICON_PATH "/user/data/maknoon_icon.png"

/* شكل تمرير المسار إلى إشعار النظام:
 *   1 = بادئة file://   (الافتراضي — الحقل اسمه uri لا path)
 *   0 = مسار خام بلا بادئة
 * إن ظهر الإشعار بلا أيقونة على جهازك، جرّب 0: سطر واحد.
 */
#ifndef MK_ICON_URI_STYLE
#define MK_ICON_URI_STYLE 1
#endif

/* أيقونة النظام الاحتياطية — تظهر إن فشل حفظ الصورة على القرص. */
#define MK_SYSTEM_ICON_URI "cxml://psnotification/tex_icon_system"

/* ---------- النبرات الخمس — نصوص خدمة نقية، بلا أي عبارة تقنية ---------- */

#if VARIANT == 1
/* الرسمية — الاسم ثم الخدمة ثم الرقم */
static const char NOTIFY_TEXT[] =
    "أحمد الخولاني\n"
    "صيانة وتعبئة ألعاب PS3 • PS4 • PS5\n"
    "هاتف: 775057134";

#elif VARIANT == 2
/* التوقيع — الخدمة أولاً ثم الاسم */
static const char NOTIFY_TEXT[] =
    "صيانة وتعبئة ألعاب البلايستيشن\n"
    "أحمد الخولاني — PS3 • PS4 • PS5\n"
    "للتواصل: 775057134";

#elif VARIANT == 3
/* الترحيبية — للاعبين */
static const char NOTIFY_TEXT[] =
    "نتمنى لكم تجربة لعب ممتعة\n"
    "أحمد الخولاني — صيانة وتعبئة الألعاب\n"
    "PS3 • PS4 • PS5 | 775057134";

#elif VARIANT == 4
/* الخدمات — أقصر وأكثف */
static const char NOTIFY_TEXT[] =
    "أحمد الخولاني لخدمات الأجهزة\n"
    "صيانة • تعبئة ألعاب • برمجة\n"
    "PS3 • PS4 • PS5 — 775057134";

#else
/* المختصرة — سطران ورقم */
static const char NOTIFY_TEXT[] =
    "صيانة وتعبئة ألعاب\n"
    "أحمد الخولاني — PS3 • PS4 • PS5\n"
    "هاتف 775057134";

#endif

/* حرس وقت البناء: إن اختلف الحجم عن 0xC30 فالنواة ترفض الطلب،
   والأفضل أن يفشل البناء بدل أن يفشل الإشعار بصمت على الجهاز. */
_Static_assert(sizeof(SceNotificationRequest) == 0xC30,
               "SceNotificationRequest must be 0xC30");

/* يكتب الأيقونة على القرص. يرجع 1 إن كُتبت كاملة. */
static int mk_write_icon(void) {
    FILE *fp;
    size_t written;

    fp = fopen(MK_ICON_PATH, "wb");
    if (!fp) {
        return 0;
    }
    written = fwrite(maknoon_icon_png, 1, maknoon_icon_png_len, fp);
    fclose(fp);

    return written == maknoon_icon_png_len;
}

int _main(void) {
    SceNotificationRequest req;
    int icon_ok;

    initKernel();
    initLibc();
    initSysUtil();

    /* الأيقونة أولاً: الإشعار يُقرأ من القرص لحظة إرساله. */
    icon_ok = mk_write_icon();

    memset(&req, 0, sizeof(req));
    req.type = 0;
    req.unk3 = 0;
    req.target_id = -1;
    req.use_icon_image_uri = 1;

    strncpy(req.message, NOTIFY_TEXT, sizeof(req.message) - 1);

    if (icon_ok) {
#if MK_ICON_URI_STYLE
        strncpy(req.uri, "file://" MK_ICON_PATH, sizeof(req.uri) - 1);
#else
        strncpy(req.uri, MK_ICON_PATH, sizeof(req.uri) - 1);
#endif
    } else {
        strncpy(req.uri, MK_SYSTEM_ICON_URI, sizeof(req.uri) - 1);
    }

    if (sceKernelSendNotificationRequest) {
        sceKernelSendNotificationRequest(0, &req, sizeof(req), 0);
        return 0;
    }

    /* احتياط أخير: الواجهة النصية القديمة — بلا أيقونة، لكن الإشعار يظهر. */
    if (sceSysUtilSendSystemNotificationWithText) {
        sceSysUtilSendSystemNotificationWithText(NOTIFY_TYPE, (char *)NOTIFY_TEXT);
    }

    return 0;
}
