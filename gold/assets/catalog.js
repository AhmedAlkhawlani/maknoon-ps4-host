/* ============================================================
   مفتاح مكنون — الإصدار الذهبي · كتالوج البايلودات
   مصدر الحقيقة الوحيد: منه تُبنى الواجهة، ومنه تُولَّد ملفات الكاش.
   يجب أن يبقى JSON صالحاً بين "=" و ";" كي يقرأه tools/build_manifests.py
   ============================================================ */
var MK_CATALOG = {
  "edition": "gold",
  "version": "1.0.0",
  "updated": "2026-12-01",
  "targets": [
    {
      "id": "505",
      "label": "5.05",
      "min": 5.05,
      "max": 5.07,
      "package": "fw505",
      "engine": {
        "mode": "handoff",
        "page": "../505/index.html",
        "cachePage": "../505/cache.html"
      },
      "note": "محرّك 5.05 الكلاسيكي — يُفتح كما هو، والكاش الذهبي يغطّيه"
    },
    {
      "id": "672",
      "label": "6.72",
      "min": 6.72,
      "max": 6.72,
      "package": "fw672",
      "engine": {
        "mode": "handoff",
        "page": "../672goldhen/index.html"
      },
      "note": "GoldHEN 6.72 — محرّك مستقرّ ومُجرَّب"
    },
    {
      "id": "900",
      "label": "9.00",
      "min": 9.00,
      "max": 9.60,
      "package": "fw900",
      "engine": {
        "mode": "native",
        "scripts": [
          "../900v3/int64.js",
          "../900v3/rop.js",
          "../900v3/kexploit.js",
          "../900v3/webkit.js"
        ],
        "fallback": "../900v3/index.html"
      },
      "groups": [
        {
          "title": "أساسية",
          "items": [
            { "id": "gh24", "label": "GoldHEN v2.4b18.14", "file": "../900v3/goldhen_2.4b18.14.bin", "kind": "core" },
            { "id": "gh23", "label": "GoldHEN v2.3", "file": "../900v3/goldhen_2.3.bin", "kind": "core" },
            { "id": "todex", "label": "ToDex", "file": "../900v3/todex.bin", "kind": "core" },
            { "id": "toolbox", "label": "Orbis ToolBox", "file": "../900v3/Orbis-Toolbox-900.bin", "kind": "core" }
          ]
        },
        {
          "title": "أدوات",
          "items": [
            { "id": "ftp", "label": "FTP", "file": "../900v3/ftp.bin", "kind": "tool" },
            { "id": "app2usb", "label": "App2USB", "file": "../900v3/app2usb.bin", "kind": "tool" },
            { "id": "ps4debug", "label": "PS4 Debug", "file": "../900v3/ps4debug.bin", "kind": "tool" },
            { "id": "webrte", "label": "WebRTE", "file": "../900v3/webrte.bin", "kind": "tool" },
            { "id": "dumper", "label": "Game Dumper", "file": "../900v3/dumper.bin", "kind": "tool" },
            { "id": "kernel-dumper", "label": "Kernel Dumper", "file": "../900v3/kernel-dumper.bin", "kind": "tool" },
            { "id": "module-dumper", "label": "Module Dumper", "file": "../900v3/module-dumper.bin", "kind": "tool" },
            { "id": "southbridge", "label": "Southbridge", "file": "../900v3/southbridge.bin", "kind": "tool" },
            { "id": "backup", "label": "DB Backup", "file": "../900v3/backup.bin", "kind": "tool" },
            { "id": "restore", "label": "DB Restore", "file": "../900v3/restore.bin", "kind": "tool" },
            { "id": "rif-renamer", "label": "RIF Renamer", "file": "../900v3/rif-renamer.bin", "kind": "tool" },
            { "id": "history-blocker", "label": "History Blocker", "file": "../900v3/history-blocker.bin", "kind": "tool" }
          ]
        },
        {
          "title": "صيانة الجهاز",
          "items": [
            { "id": "disable-updates", "label": "تعطيل التحديثات", "file": "../900v3/disable-updates.bin", "kind": "tool" },
            { "id": "enable-updates", "label": "تفعيل التحديثات", "file": "../900v3/enable-updates.bin", "kind": "tool" },
            { "id": "disable-aslr", "label": "تعطيل ASLR", "file": "../900v3/disable-aslr.bin", "kind": "tool" },
            { "id": "permanent-uart", "label": "Permanent UART", "file": "../900v3/permanent-uart.bin", "kind": "tool" },
            { "id": "exit-idu", "label": "Exit IDU", "file": "../900v3/exit-idu.bin", "kind": "tool" },
            { "id": "fan-50", "label": "مروحة 50°", "file": "../900v3/fan-threshold50.bin", "kind": "tool" },
            { "id": "fan-60", "label": "مروحة 60°", "file": "../900v3/fan-threshold60.bin", "kind": "tool" },
            { "id": "fan-70", "label": "مروحة 70°", "file": "../900v3/fan-threshold70.bin", "kind": "tool" }
          ]
        }
      ]
    },
    {
      "id": "multi",
      "label": "10 — 14",
      "min": 10.00,
      "max": 14.02,
      "package": "multi",
      "engine": {
        "mode": "handoff",
        "page": "../g2all/index.html"
      },
      "note": "اختيار تلقائي بين سلاسل 10.00 — 14.02"
    }
  ]
};
