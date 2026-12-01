/* ============================================================
   مِفتاح مكنون — عبارات قصيرة تتبدّل بهدوء
   ملف مشترك لكل صفحات المضيف · ES5 · بلا أي طلب خارجي
   يُحمَّل من: index.html وكل صفحة فرعية عبر
     <script src="../brand/quotes.js"></script>
   يعمل على عنصر واحد فقط: #mkQuote
   لا يلمس أي سكربت استغلال ولا أي عنصر آخر.
   ============================================================ */
(function () {
  var QUOTES = [
    "«لا تجعل الألعاب تلهيك عن الصلاة»",
    "«الصلاة أولى، واللعبة تُستأنف»",
    "«خذ من اللعب ما يريحك، ولا تأخذ منه ما يُلهيك»",
    "«اذكر الله قبل أن تبدأ، واشكره إذا انتهيت»",
    "«راحة القلب في الصلاة، لا في الشاشة»",
    "«العب بقدر، واذكر بلا حد»",
    "«وقت الصلاة لا يُعوَّض»"
  ];
  var DELAY = 7000;

  /* مطابقة النص الثابت الموجود في HTML بأحد العناصر، حتى لا يقفز
     النص فجأة عند أول تبديل. يُرجع -1 إذا لم يطابق شيئاً. */
  function currentIndex(el) {
    var raw = el.textContent || el.innerText || "";
    var text = raw.replace(/^\s+|\s+$/g, "");
    for (var k = 0; k < QUOTES.length; k++) {
      if (QUOTES[k] === text) return k;
    }
    return -1;
  }

  function start() {
    var el = document.getElementById("mkQuote");
    if (!el) return;

    var i = currentIndex(el);
    if (i < 0) {
      el.innerHTML = QUOTES[0];
      i = 0;
    }
    if (QUOTES.length < 2) return;

    setInterval(function () {
      i = (i + 1) % QUOTES.length;
      el.innerHTML = QUOTES[i];
    }, DELAY);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, false);
  } else {
    start();
  }
})();
