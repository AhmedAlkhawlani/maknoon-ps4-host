/* ============================================================
   مفتاح مكنون — الإصدار الذهبي · كتالوج البايلودات
   مصدر الحقيقة الوحيد: منه تُبنى الواجهة، ومنه تُولَّد ملفات الكاش.
   يجب أن يبقى JSON صالحاً بين "=" و ";" كي يقرأه tools/build_manifests.py

   ملاحظة (2026-12-06): حُذف هدفا 6.72 و9.00 لأن مصدرهما كان
   المجلدين الكلاسيكيين 672goldhen/ و900v3/ (أُزيلا نهائياً).
   الإصدارات تُخدَم الآن من الأركان الذهبية: 6.72 ← 672/ (بوابة الجذر)،
   و9.00–14.02 ← wobkot/ أو g2all/. تبقى هنا 5.05 + السلسلة 7–14.
   ============================================================ */
var MK_CATALOG = {
  "edition": "gold",
  "version": "1.2.0",
  "updated": "2026-12-06",
  "targets": [
    {
      "id": "505",
      "label": "5.05",
      "min": 5.05,
      "max": 5.07,
      "engine": {
        "mode": "native",
        "adapter": "505",
        "scripts": ["../505/exploit.js"],
        "fallback": "../505/index.html"
      },
      "groups": [
        {
          "title": "أساسية",
          "items": [
            { "id": "gh24", "label": "GoldHEN v2.4b18.14", "file": "../505/goldhen_2.4b18.14.bin", "kind": "core" }
          ]
        },
        {
          "title": "بطاقة مكنون",
          "items": [
            {
              "id": "maknoon-card",
              "label": "♛ بطاقة مكنون",
              "kind": "core",
              "random": [
                "../payloads/notify/notify-v1.bin",
                "../payloads/notify/notify-v2.bin",
                "../payloads/notify/notify-v3.bin",
                "../payloads/notify/notify-v4.bin",
                "../payloads/notify/notify-v5.bin"
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "multi",
      "label": "7 — 14",
      "min": 7.00,
      "max": 14.02,
      "note": "سلاسل 7.00 حتى 14.02 — تُختار تلقائياً",
      "engine": {
        "mode": "chain",
        "fallback": "../g2all/index.html",
        "chains": [
          { "min": 7.00, "max": 8.52, "label": "7.00 — 8.52", "src": "../g2all/700/alert.js", "module": true },
          { "min": 9.00, "max": 9.60, "label": "9.00 — 9.60", "src": "../g2all/900/alert.js", "module": true },
          { "min": 10.00, "max": 11.02, "label": "10.00 — 11.02", "src": "../g2all/css/main.js", "module": false, "after": "doJb" },
          { "min": 11.50, "max": 11.52, "label": "11.50 — 11.52", "src": "../g2all/slopkit/chain_lapse.js", "module": true },
          { "min": 12.00, "max": 14.02, "label": "12.00 — 14.02", "src": "../g2all/slopkit/jb.js", "module": true }
        ]
      }
    }
  ]
};
