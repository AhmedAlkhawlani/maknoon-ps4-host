/* ============================================================
   مفتاح مكنون — الإصدار الذهبي · كتالوج البايلودات
   مصدر الحقيقة الوحيد: منه تُبنى الواجهة، ومنه تُولَّد ملفات الكاش.
   يجب أن يبقى JSON صالحاً بين "=" و ";" كي يقرأه tools/build_manifests.py
   ============================================================ */
var MK_CATALOG = {
  "edition": "gold",
  "version": "1.1.0",
  "updated": "2026-12-01",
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
        "fallback": "../505/index.html",
        "cachePage": "../505/cache.html"
      },
      "groups": [
        {
          "title": "أساسية",
          "items": [
            { "id": "gh24", "label": "GoldHEN v2.4b18.14", "file": "../505/goldhen_2.4b18.14.bin", "kind": "core" },
            { "id": "gh23", "label": "GoldHEN v2.3", "file": "../505/goldhen_2.3_505.bin", "kind": "core" },
            { "id": "toolbox", "label": "Orbis ToolBox", "file": "../505/Orbis-Toolbox-505.bin", "kind": "core" },
            { "id": "todex", "label": "ToDex", "file": "../505/todex.bin", "kind": "core" }
          ]
        },
        {
          "title": "أدوات",
          "items": [
            { "id": "ftp", "label": "FTP", "file": "../505/ftp.bin", "kind": "tool" },
            { "id": "app2usb", "label": "App2USB", "file": "../505/app2usb.bin", "kind": "tool" },
            { "id": "ps4debug", "label": "PS4 Debug", "file": "../505/ps4debug100.bin", "kind": "tool" },
            { "id": "webrte", "label": "WebRTE", "file": "../505/webrte.bin", "kind": "tool" },
            { "id": "dumper", "label": "Game Dumper", "file": "../505/dumper.bin", "kind": "tool" },
            { "id": "kernel-dumper", "label": "Kernel Dumper", "file": "../505/kernel-dumper.bin", "kind": "tool" },
            { "id": "backup", "label": "DB Backup", "file": "../505/backup.bin", "kind": "tool" },
            { "id": "restore", "label": "DB Restore", "file": "../505/restore.bin", "kind": "tool" },
            { "id": "rif-renamer", "label": "RIF Renamer", "file": "../505/rif-renamer.bin", "kind": "tool" },
            { "id": "parental", "label": "Parental Controls", "file": "../505/parental-controls.bin", "kind": "tool" }
          ]
        },
        {
          "title": "صيانة الجهاز",
          "items": [
            { "id": "disable-updates", "label": "تعطيل التحديثات", "file": "../505/disable-updates.bin", "kind": "tool" },
            { "id": "enable-updates", "label": "تفعيل التحديثات", "file": "../505/enable-updates.bin", "kind": "tool" },
            { "id": "fan-50", "label": "مروحة 50°", "file": "../505/fan-threshold50.bin", "kind": "tool" },
            { "id": "fan-55", "label": "مروحة 55°", "file": "../505/fan-threshold55.bin", "kind": "tool" },
            { "id": "fan-60", "label": "مروحة 60°", "file": "../505/fan-threshold60.bin", "kind": "tool" },
            { "id": "fan-65", "label": "مروحة 65°", "file": "../505/fan-threshold65.bin", "kind": "tool" },
            { "id": "fan-70", "label": "مروحة 70°", "file": "../505/fan-threshold70.bin", "kind": "tool" },
            { "id": "fan-75", "label": "مروحة 75°", "file": "../505/fan-threshold75.bin", "kind": "tool" }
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
      "id": "672",
      "label": "6.72",
      "min": 6.72,
      "max": 6.72,
      "engine": {
        "mode": "oneshot",
        "adapter": "672",
        "scripts": ["../672goldhen/jb.js"],
        "fallback": "../672goldhen/index.html"
      },
      "groups": [
        {
          "title": "أساسية",
          "items": [
            { "id": "gh24", "label": "GoldHEN v2.4b18.14", "file": "../672goldhen/goldhen_2.4b18.14.bin", "kind": "core" }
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
      "id": "900",
      "label": "9.00",
      "min": 9.00,
      "max": 9.00,
      "engine": {
        "mode": "native",
        "adapter": "900",
        "scripts": [
          "../900v3/int64.js",
          "../900v3/rop.js",
          "../900v3/kexploit.js",
          "../900v3/webkit.js"
        ],
        "fallback": "../900v3/index.html",
        "cachePage": "../900v3/cache.html"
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
          { "min": 10.00, "max": 11.02, "label": "10.00 — 11.02", "src": "../g2all/css/main.js", "module": false, "after": "doJb" },
          { "min": 11.50, "max": 11.52, "label": "11.50 — 11.52", "src": "../g2all/slopkit/chain_lapse.js", "module": true },
          { "min": 12.00, "max": 14.02, "label": "12.00 — 14.02", "src": "../g2all/slopkit/jb.js", "module": true }
        ]
      }
    }
  ]
};
