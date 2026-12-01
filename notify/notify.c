/*
 * notify.c — إشعار نظام PlayStation 4 بتوقيع مكنون
 * =================================================
 * يبني خمسة بايلودات مختلفة في النبرة: notify-v1.bin … notify-v5.bin
 *
 * مكتوب على واجهة ps4-payload-sdk الحقيقية (Scene-Collective)،
 * مقروءة من مصدرها لا من الذاكرة:
 *
 *     libPS4/include/sysutil.h
 *       extern int (*sceSysUtilSendSystemNotificationWithText)
 *                  (int messageType, char *message);
 *
 *     libPS4/source/sysutil.c
 *       initSysUtil() يحمّل libSceSysUtil.sprx ويحلّ الدالة بنفسه
 *
 *     libPS4/crt0.s
 *       _start: jmp _main          ← لذا نقطة الدخول هي _main
 *
 * أي أن الحلّ اليدوي بـ dlsym غير لازم — الـSDK يفعله أصلاً.
 *
 * ⚠️ حدّ المنصّة (مهم):
 *   هذه الواجهة تأخذ **نصاً فقط**، والأيقونة تأتي من موارد النظام
 *   عبر cxml://psnotification/... — لا تقبل صورة أو شعاراً مخصّصاً.
 *   لذلك «تصاميم» إشعارات النظام الخمسة هنا هي **نبرات كلام**،
 *   لا أشكال. الأشكال الخمسة (v1..v5) موجودة في كرت المتصفح
 *   عبر gold/toast-lab.html لأنها المكان الوحيد الذي يقبل شعاراً.
 *
 * البناء: انظر Makefile و workflow.yml المجاورين.
 * تحذير: لم يُختبر على جهاز. اختبره على بايلود منفصل قبل ربطه.
 */

#include "ps4.h"

#ifndef VARIANT
#define VARIANT 1
#endif

#ifndef NOTIFY_TYPE
#define NOTIFY_TYPE 222
#endif

#if VARIANT == 1
/* الرسمي — الاسم والدور كاملين */
static const char NOTIFY_TEXT[] =
    "مفتاح مكنون\n"
    "تم تفعيل GoldHEN بنجاح\n"
    "احمد الخولاني — 775057134";

#elif VARIANT == 2
/* المختصر — سطران فقط */
static const char NOTIFY_TEXT[] =
    "مكنون — GoldHEN يعمل\n"
    "احمد الخولاني · 775057134";

#elif VARIANT == 3
/* التحية — نبرة دافئة */
static const char NOTIFY_TEXT[] =
    "طاب لعبك\n"
    "احمد الخولاني لصيانة ألعاب PS3 PS4 PS5\n"
    "775057134";

#elif VARIANT == 4
/* الافتتاح — نبرة مِفتاح مكنون */
static const char NOTIFY_TEXT[] =
    "أُذِن للجهاز بالانفتاح\n"
    "مِفتاح مكنون — احمد الخولاني\n"
    "775057134";

#else
/* التوقيع — الاسم في الصدارة */
static const char NOTIFY_TEXT[] =
    "احمد الخولاني\n"
    "لصيانة وتعبئة ألعاب البلايستيشن PS3 PS4 PS5\n"
    "775057134 — مع تحياتي";

#endif

int _main(void) {
    initKernel();
    initLibc();
    initSysUtil();

    if (sceSysUtilSendSystemNotificationWithText) {
        sceSysUtilSendSystemNotificationWithText(NOTIFY_TYPE, (char *)NOTIFY_TEXT);
    }

    return 0;
}
