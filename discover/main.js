// Audiomack — Discover (mobile) interactions.
// Header backdrop on scroll, follow toggles, dismissible banners and tab bar.

(() => {
  const scroll = document.getElementById("scroll");
  const header = document.getElementById("header");

  // Header picks up a backdrop once content slides underneath it.
  const syncHeader = () => header.classList.toggle("is-scrolled", scroll.scrollTop > 8);
  scroll.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  // Genre pills — single select.
  const filters = document.querySelectorAll(".filter");
  filters.forEach((pill) => {
    pill.addEventListener("click", () => {
      filters.forEach((p) => {
        const on = p === pill;
        p.classList.toggle("is-active", on);
        p.setAttribute("aria-pressed", String(on));
      });
    });
  });

  // Marquee clips loop silently; hold them still for reduced-motion users.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    document.querySelectorAll(".marquee video").forEach((v) => {
      v.removeAttribute("autoplay");
      v.pause();
    });
  }

  // Clips with data-start-delay (ms) wait that long after the loader has faded
  // out, i.e. once the marquee is actually on screen, before they start.
  const delayed = [...document.querySelectorAll(".marquee video[data-start-delay]")];
  if (delayed.length && !reduceMotion) {
    const loader = document.querySelector(".loader");
    let started = false;
    const startDelayed = () => {
      if (started) return;
      started = true;
      delayed.forEach((v) => setTimeout(() => v.play().catch(() => {}), Number(v.dataset.startDelay) || 0));
    };
    if (loader) {
      loader.addEventListener("animationend", (e) => {
        if (e.target === loader && e.animationName === "loader-out") startDelayed();
      });
      setTimeout(startDelayed, 6000); // safety net if the event never fires
    } else {
      startDelayed();
    }
  }

  // Follow buttons.
  document.querySelectorAll(".follow").forEach((btn) => {
    btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "Following" : "Follow";
    });
  });

  // Dismissible upsell banner.
  document.querySelectorAll("[data-dismiss]").forEach((btn) => {
    btn.addEventListener("click", () => document.getElementById(btn.dataset.dismiss)?.remove());
  });

  // Tab bar — move the active state.
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", (event) => {
      event.preventDefault();
      tabs.forEach((t) => (t === tab ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    });
  });

})();
