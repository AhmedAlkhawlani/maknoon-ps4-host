/* ============================================================
   مِفتاح مكنون — عبارات قصيرة تتبدّل بهدوء
   ملف مشترك لكل صفحات المضيف · ES5 · بلا أي طلب خارجي
   يُحمَّل من: index.html وكل صفحة فرعية عبر
     <script src="../brand/quotes.js"></script>
   يعمل على عنصر واحد فقط: #mkQuote
   لا يلمس أي سكربت استغلال ولا أي عنصر آخر.

   ملاحظة تنسيق: أطوال العبارات تتفاوت بين 23 و46 حرفاً،
   فلو تُرك الارتفاع حرّاً لقفز ما تحت السطر عند كل تبديل.
   لذلك الحاوية في CSS ذات ارتفاع ثابت، والنص يُكتب داخل
   <span> يُوسَّط رأسياً. ومن لا يملك span يعمل كما كان.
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
  var FADE = 240;

  /* العنصر الذي يحمل النص فعلاً: span إن وُجد، وإلا الحاوية نفسها. */
  function host(el) {
    var spans = el.getElementsByTagName("span");
    return spans.length ? spans[0] : el;
  }

  function paint(el, text) {
    host(el).innerHTML = text;
  }

  function textOf(el) {
    var h = host(el);
    return (h.textContent || h.innerText || "").replace(/^\s+|\s+$/g, "");
  }

  /* مطابقة النص الثابت الموجود في HTML بأحد العناصر، حتى لا يقفز
     النص فجأة عند أول تبديل. يُرجع -1 إذا لم يطابق شيئاً. */
  function currentIndex(el) {
    var t = textOf(el);
    for (var k = 0; k < QUOTES.length; k++) {
      if (QUOTES[k] === t) { return k; }
    }
    return -1;
  }

  function start() {
    var el = document.getElementById("mkQuote");
    if (!el) { return; }

    var i = currentIndex(el);
    if (i < 0) {
      paint(el, QUOTES[0]);
      i = 0;
    }
    if (QUOTES.length < 2) { return; }

    var busy = false;
    setInterval(function () {
      if (busy) { return; }
      busy = true;

      el.style.opacity = "0";
      setTimeout(function () {
        i = (i + 1) % QUOTES.length;
        paint(el, QUOTES[i]);
        el.style.opacity = "1";
        setTimeout(function () { busy = false; }, FADE);
      }, FADE);
    }, DELAY);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, false);
  } else {
    start();
  }
})();
