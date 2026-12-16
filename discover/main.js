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

  // Stories — tap the first deck to open. Tap the right of the screen for the
  // next page and the left for the previous one; the timeline follows along.
  const story = document.getElementById("story");
  if (story) {
    const pages = [...story.querySelectorAll(".sv__face--main .sv__page")];
    const bars = [...story.querySelectorAll(".sv__face--main .sv__bars span")];
    let current = 0;

    // Tap the middle of a video (or the last screen) to pause / resume it.
    let paused = false;
    let holdStart = 0;
    let holdLeft = 0;
    const resetPause = () => {
      paused = false;
      story.classList.remove("is-paused");
    };

    const show = (i) => {
      resetPause();
      current = Math.max(0, Math.min(pages.length - 1, i));
      pages.forEach((p, n) => {
        const on = n === current;
        p.classList.toggle("is-active", on);
        p.querySelectorAll("video").forEach((v) => {
          if (on) {
            v.currentTime = 0;
            v.muted = false; // sound on: playback starts from a tap
            v.play().catch(() => {
              // Autoplay with sound was refused; fall back to silent playback.
              v.muted = true;
              v.play().catch(() => {});
            });
          } else {
            v.pause();
          }
        });
      });
      bars.forEach((b, n) => b.classList.toggle("is-done", n <= current));
    };

    // After the Recap, the story cube-turns to the next artist and holds for
    // 10 seconds while its timeline bar fills; then the story closes.
    const nextFace = story.querySelector(".sv__face--next");
    const HOLD_MS = 10000;
    const CUBE_MS = 400;
    let cubeTimer;
    let holdTimer;

    const cube = story.querySelector(".sv__cube");
    const masa = story.querySelector(".sv__audio");
    const stopMasa = () => {
      masa.pause();
      masa.currentTime = 0;
    };
    const leaveNext = (instant) => {
      resetPause();
      clearTimeout(cubeTimer);
      clearTimeout(holdTimer);
      stopMasa();
      if (instant) cube.style.transition = "none";
      story.classList.remove("is-next", "is-timing");
      if (instant) {
        void cube.offsetWidth; // commit the reset before transitions come back
        cube.style.transition = "";
      }
      nextFace.setAttribute("aria-hidden", "true");
    };

    const startHold = (ms) => {
      holdStart = Date.now();
      holdLeft = ms;
      holdTimer = setTimeout(() => close(), ms);
    };

    const enterNext = () => {
      resetPause();
      story.classList.add("is-next");
      nextFace.setAttribute("aria-hidden", "false");
      cubeTimer = setTimeout(() => {
        story.classList.add("is-timing");
        masa.currentTime = 0;
        masa.play().catch(() => {});
        startHold(HOLD_MS);
      }, CUBE_MS);
    };

    const setPaused = (on) => {
      const onNext = story.classList.contains("is-next");
      const video = onNext ? null : pages[current].querySelector("video");
      paused = on;
      story.classList.toggle("is-paused", on);
      if (on) {
        if (video) video.pause();
        masa.pause();
        if (onNext) {
          clearTimeout(holdTimer);
          holdLeft -= Date.now() - holdStart;
        }
      } else {
        if (video) video.play().catch(() => {});
        if (onNext) {
          masa.play().catch(() => {});
          startHold(holdLeft);
        }
      }
    };

    // Middle taps pause only where there is something playing.
    const canPause = () =>
      story.classList.contains("is-next")
        ? story.classList.contains("is-timing")
        : !!pages[current].querySelector("video");

    let openingTimer;
    const open = () => {
      show(0);
      // Fade the overlay in first, then the content under the bars.
      story.classList.add("is-opening");
      clearTimeout(openingTimer);
      openingTimer = setTimeout(() => story.classList.remove("is-opening"), 1000);
      story.classList.add("is-open");
      story.setAttribute("aria-hidden", "false");
    };

    const close = () => {
      leaveNext(true);
      story.classList.remove("is-open", "is-opening");
      story.setAttribute("aria-hidden", "true");
      pages.forEach((p) => p.querySelectorAll("video").forEach((v) => v.pause()));
    };

    document.querySelectorAll("[data-story-open]").forEach((el) =>
      el.addEventListener("click", (event) => {
        event.preventDefault();
        open();
      })
    );

    story.addEventListener("click", (event) => {
      if (event.target.closest(".sv__close")) return close();
      if (event.target.closest("button, a")) {
        const follow = event.target.closest(".sv__follow");
        if (follow) {
          const on = follow.getAttribute("aria-pressed") !== "true";
          follow.setAttribute("aria-pressed", String(on));
          follow.textContent = on ? "Following" : "Follow";
        }
        event.preventDefault();
        return;
      }
      // Tapping a timeline bar jumps straight to that screen.
      const bar = event.target.closest(".sv__face--main .sv__bars span");
      if (bar) return show(bars.indexOf(bar));
      if (event.target.closest(".sv__bars")) return;

      const { left, width } = story.getBoundingClientRect();
      const { top } = story.getBoundingClientRect();
      const x = (event.clientX - left) / width;
      const y = event.clientY - top;
      if (x >= 0.3 && x < 0.7 && y > 140 && y < 650 && canPause()) {
        return setPaused(!paused);
      }
      if (story.classList.contains("is-next")) {
        if (x < 0.3) leaveNext();
        else close();
      } else if (x < 0.3) {
        show(current - 1);
      } else if (current === pages.length - 1) {
        enterNext();
      } else {
        show(current + 1);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!story.classList.contains("is-open")) return;
      if (event.key === "Escape") close();
      const onNext = story.classList.contains("is-next");
      if (event.key === "ArrowRight") {
        if (onNext) close();
        else if (current === pages.length - 1) enterNext();
        else show(current + 1);
      }
      if (event.key === "ArrowLeft") {
        if (onNext) leaveNext();
        else show(current - 1);
      }
    });
  }

})();
