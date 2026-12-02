/* For Artists page.
   1. Each feature card plays its entrance when it scrolls into view and resets
      when it has fully left, so it replays on every visit (same contract as the
      creator-onboarding slides: the card gains/loses `.in`).
   2. Cards are laid out at 564x730 and scaled down with --k in narrower columns.
   3. The wireframe globe on "Get Discovered" turns while its card is in view. */
(function () {
  "use strict";

  var cards = Array.prototype.slice.call(document.querySelectorAll(".fa-card"));
  if (!cards.length) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- fit ---- */
  function fit() {
    cards.forEach(function (card) {
      card.style.setProperty("--k", Math.min(1, card.clientWidth / 564).toFixed(4));
    });
  }
  window.addEventListener("resize", fit);
  fit();

  /* ---- first row is fully loaded on arrival (no entrance), replays after it has left view ---- */
  var pre = cards.slice(0, 2);
  pre.forEach(function (card) {
    card._pre = true;
    card.classList.add("instant", "in");
  });
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      pre.forEach(function (card) { card.classList.remove("instant"); });
    });
  });

  /* ---- entrance replay ---- */
  if (reduce || !("IntersectionObserver" in window)) {
    cards.forEach(function (card) { card.classList.add("in"); });
  } else {
    var stops = [];
    for (var i = 0; i <= 20; i++) stops.push(i / 20);
    // The hero text cascades first (its last piece, the button, lands ~2.1s
    // after load), so a card that is already on screen at load waits for that,
    // then the pair plays one after the other, left to right.
    var HERO_DONE_MS = 2100;
    var STAGGER_MS = 150;

    function reveal(card) {
      var wait = Math.max(0, HERO_DONE_MS - performance.now());
      var col = cards.indexOf(card) % 2;
      window.clearTimeout(card._t);
      card._t = window.setTimeout(function () {
        card.classList.add("in");
      }, wait + (wait > 0 ? col * STAGGER_MS : 0));
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var c = entry.target;
          if (entry.intersectionRatio > 0) c._seen = true;
          if (entry.intersectionRatio >= 0.35) {
            if (!c._pre || !c.classList.contains("in")) reveal(c);
          } else if (entry.intersectionRatio === 0 && !(c._pre && !c._seen)) {
            window.clearTimeout(entry.target._t);
            entry.target.classList.remove("in");
          }
        });
      },
      { threshold: stops }
    );
    cards.forEach(function (card) { io.observe(card); });
  }

  /* ---- spinning wireframe globe ---- */
  (function globe() {
    var canvas = document.querySelector("canvas.globe");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var card = canvas.closest(".fa-card");
    var W = 300, H = 289, CX = 150, CY = 148, R = 134;
    var DEG = Math.PI / 180;
    var tilt = 17 * DEG, pitch = 22 * DEG;
    var ct = Math.cos(tilt), st = Math.sin(tilt), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var REV_SECONDS = 26;

    var K = 391.67 / W; // drawn at 300x289, shown at the design's 391.67x377
    canvas.width = Math.round(W * 2 * K);
    canvas.height = Math.round(H * 2 * K);
    ctx.scale(2 * K, 2 * K);

    function project(lat, lon, spin) {
      var cl = Math.cos(lat), l = lon + spin;
      var x = cl * Math.sin(l), y = Math.sin(lat), z = cl * Math.cos(l);
      var y1 = y * cp - z * sp, z1 = y * sp + z * cp;
      return [CX + R * (x * ct + y1 * st), CY - R * (-x * st + y1 * ct), z1];
    }

    function draw(spin) {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      var front = new Path2D(), back = new Path2D();
      function line(pts) {
        for (var i = 1; i < pts.length; i++) {
          var a = pts[i - 1], b = pts[i];
          var p = (a[2] + b[2]) / 2 > 0 ? front : back;
          p.moveTo(a[0], a[1]);
          p.lineTo(b[0], b[1]);
        }
      }
      var pts, k, lat, lon;
      for (k = 0; k < 24; k++) {
        pts = [];
        for (lat = -90; lat <= 90; lat += 5) pts.push(project(lat * DEG, k * 15 * DEG, spin));
        line(pts);
      }
      for (lat = -75; lat <= 75; lat += 15) {
        pts = [];
        for (lon = 0; lon <= 360; lon += 5) pts.push(project(lat * DEG, lon * DEG, spin));
        line(pts);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,.22)";
      ctx.stroke(back);
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.stroke(front);
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,.28)";
      ctx.stroke();

      // fade out toward the bottom, like the design
      ctx.globalCompositeOperation = "destination-in";
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    /* Country pills pop in one at a time, stay, then leave again (same loop as the
       creator-onboarding "Get discovered" screen): each is on for WINDOW of a PERIOD,
       the four start evenly one after another, so 2-3 are showing at a time. */
    var pills = Array.prototype.slice.call(card.querySelectorAll(".pill"));
    var PERIOD = 4.2, WINDOW = 0.6, START_DELAY = 0.6, t0 = null;
    function updatePills(now) {
      if (!card.classList.contains("in")) {
        if (t0 !== null) { pills.forEach(function (p) { p.classList.remove("show"); }); t0 = null; }
        return;
      }
      if (t0 === null) t0 = now;
      var t = (now - t0) / 1000 - START_DELAY;
      pills.forEach(function (p, i) {
        var offset = i / pills.length, on = false;
        if (t / PERIOD >= offset) on = ((((t / PERIOD - offset) % 1) + 1) % 1) < WINDOW;
        if (on !== p.classList.contains("show")) p.classList.toggle("show", on);
      });
    }

    draw(0.4);
    if (reduce) { pills.forEach(function (p) { p.classList.add("show"); }); return; }
    (function tick(now) {
      if (card.classList.contains("in")) draw((now / 1000) * (2 * Math.PI / REV_SECONDS));
      updatePills(now);
      window.requestAnimationFrame(tick);
    })(performance.now());
  })();
})();
