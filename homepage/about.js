/* About page — each text + photo block fades up once as it scrolls into view.
   Primed from here so nothing starts hidden without script to bring it back.
   A block already on screen at load (the first one) waits for the hero title
   to finish its own entrance first, so the order reads: title, then the photo
   and copy beneath it. Waiting on the title's animation rather than a fixed
   delay keeps the order right on slow or throttled loads. */
(function () {
  "use strict";

  var blocks = document.querySelectorAll("[data-reveal]");
  if (!blocks.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  var title = document.querySelector(".inner-hero__title-line");
  var titleDone =
    title && title.getAnimations
      ? Promise.all(
          title.getAnimations().map(function (a) {
            return a.finished.catch(function () {});
          })
        )
      : Promise.resolve();

  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        titleDone.then(function () {
          el.classList.add("is-in");
        });
      });
    },
    { threshold: 0.2 }
  );

  Array.prototype.forEach.call(blocks, function (block) {
    block.classList.add("is-primed");
    io.observe(block);
  });
})();
