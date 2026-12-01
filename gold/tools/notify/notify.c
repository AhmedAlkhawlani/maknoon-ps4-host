/*
 * notify.c — إشعار نظام PlayStation 4 يحمل توقيع مكنون
 * =====================================================
 * بايلود صغير لا يفعل شيئاً سوى إظهار إشعار في الزاوية العليا،
 * على هيئة إشعارات النظام نفسها (لا داخل المتصفح).
 *
 * الواجهة المستخدمة:
 *     sceSysUtilSendSystemNotificationWithText(type, text)
 * من /system/common/lib/libSceSysUtil.sprx
 * وهي نفس الواجهة التي تستعملها بايلودات restore/*/payload.bin
 * وps4-hen. النوع 222 هو «إشعار نظام» عادي.
 *
 * لماذا نحلّ الدالة وقت التشغيل بدل ربطها وقت البناء؟
 *   لأن بعض إصدارات الـSDK لا تصدّر هذه الدالة في stubs،
 *   فـ sceKernelLoadStartModule + sceKernelDlsym يعملان مع أي إصدار.
 *
 * البناء: انظر build.sh المجاور.
 * تحذير: لم يُختبر على جهاز حقيقي. اختبره أولاً على بايلود منفصل
 *         قبل ربطه تلقائياً بعد GoldHEN.
 */

#include <stddef.h>
#include <stdint.h>

/* نعلنهما بأنفسنا حتى لا نعتمد على ترويسات إصدار معيّن من الـSDK. */
extern int sceKernelLoadStartModule(const char *path, size_t args,
                                    const void *argp, uint32_t flags,
                                    const void *opt, uint32_t *pRes);
extern int sceKernelDlsym(int handle, const char *symbol, void **addr);

#define NOTIFY_TYPE 222
#define NOTIFY_LIB "/system/common/lib/libSceSysUtil.sprx"

/* نص الإشعار. الأسطر القصيرة أفضل — النظام يقصّ الطويل.
   غيّر هذا النص وحده إن أردت صياغة أخرى. */
static const char NOTIFY_TEXT[] =
    "مفتاح مكنون\n"
    "احمد الخولاني — صيانة وتعبئة ألعاب PS3 PS4 PS5\n"
    "775057134";

typedef int (*notify_text_fn)(int type, const char *text);

int _main(void) {
    uint32_t res = 0;
    notify_text_fn notify = NULL;

    int lib = sceKernelLoadStartModule(NOTIFY_LIB, 0, NULL, 0, NULL, &res);
    if (lib < 0) {
        return 1;
    }

    if (sceKernelDlsym(lib, "sceSysUtilSendSystemNotificationWithText",
                       (void **)&notify) < 0 || notify == NULL) {
        return 2;
    }

    notify(NOTIFY_TYPE, NOTIFY_TEXT);
    return 0;
}
