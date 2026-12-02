/* Creator App page.
   1. Each feature card plays its entrance when it scrolls into view and resets
      once it has fully left, so it replays on every visit (the card gains and
      loses `.in`, same contract as the For Artists cards).
   2. The app-screen collage is laid out at 536x480 and scaled down with --k in
      narrower columns; it and the copy beside it reveal as they come into view.
   Everything is primed from here, so nothing starts hidden without script to
   bring it back. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- collage fit (layout only, runs regardless of motion preference) ---- */
  var collage = document.querySelector(".ca-collage");
  function fit() {
    if (!collage) return;
    collage.style.setProperty("--k", Math.min(1, collage.clientWidth / 536.083).toFixed(4));
  }
  window.addEventListener("resize", fit);
  fit();

  if (reduce || !("IntersectionObserver" in window)) return;

  var HERO_DONE_MS = 2100; // the hero's last piece, the button, lands ~2.1s after load
  var STAGGER_MS = 150;

  /* ---- feature cards: replay on every visit ---- */
  var cards = Array.prototype.slice.call(document.querySelectorAll(".ca-card"));
  var stops = [];
  for (var i = 0; i <= 20; i++) stops.push(i / 20);

  function reveal(card) {
    // a card already on screen at load waits for the hero, then the pair plays left to right
    var wait = Math.max(0, HERO_DONE_MS - performance.now());
    var col = cards.indexOf(card) % 2;
    window.clearTimeout(card._t);
    card._t = window.setTimeout(function () {
      card.classList.add("in");
    }, wait + (wait > 0 ? col * STAGGER_MS : 0));
  }

  var cardIO = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        var c = entry.target;
        if (entry.intersectionRatio >= 0.35) {
          reveal(c);
        } else if (entry.intersectionRatio === 0) {
          window.clearTimeout(c._t);
          c.classList.remove("in");
        }
      });
    },
    { threshold: stops }
  );
  cards.forEach(function (card) {
    card.classList.add("is-primed");
    cardIO.observe(card);
  });

  /* ---- collage + copy: reveal once ---- */
  var block = document.querySelector("[data-ca-reveal]");
  if (block) {
    block.classList.add("is-primed");
    var blockIO = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        blockIO.disconnect();
        block.classList.add("is-in");
      },
      { threshold: 0.3 }
    );
    blockIO.observe(block);
  }
})();
