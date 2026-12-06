/* مِفتاح مكنون — إشعار البطاقة الذهبية لكل إصدارات g2all.
   يراقب رسالة النجاح في #msgs ثم يرسل notify-v*.bin إلى BinLoader
   (9020 ثم 9090) ويظهر بطاقة التوقيع. ES5 خالص، بلا لمس النواة. */
(function () {
  var PORTS = [9020, 9090];
  var CARDS = [
    "../payloads/notify/notify-v1.bin",
    "../payloads/notify/notify-v2.bin",
    "../payloads/notify/notify-v3.bin",
    "../payloads/notify/notify-v4.bin",
    "../payloads/notify/notify-v5.bin"
  ];
  var OK_RE = /(GoldHEN[^<]{0,40}Loaded|تم تفعيل GoldHEN|GoldHEN مُفعّل بالفعل)/;
  var st = { sent: false, ticks: 0 };

  function msgEl() { return document.getElementById("msgs"); }
  function setMsg(h) { var m = msgEl(); if (m) { m.innerHTML = h; } }

  /* بطاقة مكنون الذهبية: تُفتح بالصنف ready--in (مثل الصفحة الذهبية)،
     وتُغلق بالنقر، ونُخرجها من ملء الشاشة عند ظهورها. */
  function showCard() {
    var e = document.getElementById("mkReady");
    if (e) {
      e.className = "ready ready--in";
      e.onclick = function () { e.className = "ready"; };
    }
    if (typeof window.mkExitFs === "function") { window.mkExitFs(); }
  }

  window.mkReady = showCard;

  function postBin(buf, port, cb) {
    var x = new XMLHttpRequest();
    var done = false;
    function fin(ok) { if (done) { return; } done = true; cb(ok); }
    try {
      x.open("POST", "http://127.0.0.1:" + port + "/", true);
      x.setRequestHeader("Content-Type", "text/plain;charset=x-user-defined");
      x.onload = function () { fin(true); };
      x.onerror = function () { fin(false); };
      x.send(buf);
    } catch (e) { fin(false); return; }
    setTimeout(function () { fin(false); }, 2500);
  }

  function retry(n) {
    if (st.sent || n >= 6) { return; }
    setTimeout(function () { sendCard(n); }, 1500);
  }

  function sendCard(n) {
    if (st.sent) { return; }
    n = n || 0;
    var port = PORTS[n % PORTS.length];
    var file = CARDS[Math.floor(Math.random() * CARDS.length)];
    var r = new XMLHttpRequest();
    r.responseType = "arraybuffer";
    r.open("GET", file, true);
    r.onload = function () {
      if (r.status && r.status !== 200) { retry(n + 1); return; }
      postBin(r.response, port, function (ok) {
        if (ok) {
          st.sent = true;
          setMsg("تم تفعيل GoldHEN — وصل إشعار مكنون &#9819;");
          showCard();
          return;
        }
        retry(n + 1);
      });
    };
    r.onerror = function () { retry(n + 1); };
    r.send();
  }

  var iv = setInterval(function () {
    var m = msgEl();
    var txt = m ? (m.innerHTML || "") : "";
    if (OK_RE.test(txt)) {
      clearInterval(iv);
      setTimeout(function () { sendCard(0); }, 4500);
      return;
    }
    if (++st.ticks > 300) { clearInterval(iv); }
  }, 400);
})();
