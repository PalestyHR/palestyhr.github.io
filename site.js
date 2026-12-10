(() => {
  "use strict";

  const SITE_TITLE = "Youbin He @PolyU";
  const TILT_OPTIONS = {
    maximumAngleDegrees: 0.75,
    anglePerUnitDistance: 0.55,
    horizontalShadowPixels: 2,
    verticalShadowPixels: 8,
    verticalShadowRangePixels: 1.2,
  };

  function greetingForHour(hour) {
    if (hour >= 5 && hour < 12) return "Morning!";
    if (hour >= 12 && hour < 14) return "Had lunch?";
    if (hour >= 14 && hour < 18) return "Good afternoon!";
    if (hour >= 18 && hour < 22) return "Good evening!";
    return "Still up?";
  }

  function initializeGreeting() {
    const headline = document.querySelector(".greeting-main");
    if (!headline) return;

    function updateGreeting() {
      const greeting = greetingForHour(new Date().getHours());
      if (headline.textContent !== greeting) headline.textContent = greeting;
    }

    function updateVisibleGreeting() {
      if (!document.hidden) updateGreeting();
    }

    updateGreeting();
    document.addEventListener("visibilitychange", updateVisibleGreeting);
    window.setInterval(updateVisibleGreeting, 60_000);
  }

  function initializeSectionEntrance(surfaces) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("reveal-enter");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08 },
    );

    for (const surface of surfaces) {
      observer.observe(surface);
    }
  }

  function initializePageTitle() {
    if (document.querySelector(".journey-card")) {
      document.title = `My Journey - ${SITE_TITLE}`;
      return;
    }

    const sectionTitles = {
      "#publications": "Publications",
      "#about": "About Me",
    };
    document.title = SITE_TITLE;

    function updateTitle(hash) {
      const section = sectionTitles[hash];
      if (section) document.title = `${section} - ${SITE_TITLE}`;
    }

    document.addEventListener("click", (event) => {
      const modifiedClick =
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (event.defaultPrevented || event.button !== 0 || modifiedClick) return;

      const link = event.target.closest("a[href]");
      if (!link) return;
      const target = new URL(link.href, location.href);
      if (
        target.origin === location.origin &&
        target.pathname === location.pathname
      ) {
        updateTitle(target.hash);
      }
    });
    window.addEventListener("hashchange", () => updateTitle(location.hash));
  }

  function renderPointerTilt(surface, pointer) {
    const bounds = surface.getBoundingClientRect();
    const relativeX = ((pointer.x - bounds.left) / bounds.width) * 2 - 1;
    const relativeY = ((pointer.y - bounds.top) / bounds.height) * 2 - 1;
    const x = Math.max(-1, Math.min(1, relativeX));
    const y = Math.max(-1, Math.min(1, relativeY));
    const distance = Math.hypot(x, y);
    const angle = Math.min(
      TILT_OPTIONS.maximumAngleDegrees,
      distance * TILT_OPTIONS.anglePerUnitDistance,
    );
    const shadowX = -x * TILT_OPTIONS.horizontalShadowPixels;
    const shadowY =
      TILT_OPTIONS.verticalShadowPixels -
      y * TILT_OPTIONS.verticalShadowRangePixels;

    surface.style.setProperty("--tilt-axis-x", distance ? -y / distance : 1);
    surface.style.setProperty("--tilt-axis-y", distance ? x / distance : 0);
    surface.style.setProperty("--tilt-angle", `${angle}deg`);
    surface.style.setProperty("--hover-shadow-x", `${shadowX}px`);
    surface.style.setProperty("--hover-shadow-y", `${shadowY}px`);
  }

  function attachPointerTilt(surface, motionQuery) {
    const pointer = { x: 0, y: 0 };
    let pendingFrame = 0;

    function resetTilt() {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
      // Preserve the current axis while the angle returns to zero to avoid a sideways twist.
      surface.style.setProperty("--tilt-angle", "0deg");
      surface.style.removeProperty("--hover-shadow-x");
      surface.style.removeProperty("--hover-shadow-y");
    }

    function handlePointerMove(event) {
      if (!motionQuery.matches || event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (pendingFrame) return;

      pendingFrame = requestAnimationFrame(() => {
        pendingFrame = 0;
        renderPointerTilt(surface, pointer);
      });
    }

    surface.addEventListener("pointermove", handlePointerMove);
    surface.addEventListener("pointerleave", resetTilt);
    surface.addEventListener("pointercancel", resetTilt);
    motionQuery.addEventListener("change", resetTilt);
    window.addEventListener("blur", resetTilt);
  }

  function initializePointerTilt(surfaces) {
    const motionQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    for (const surface of surfaces) {
      attachPointerTilt(surface, motionQuery);
    }
  }

  const surfaces = document.querySelectorAll("main .card, .news-feed");
  initializeGreeting();
  initializeSectionEntrance(surfaces);
  initializePageTitle();
  initializePointerTilt(surfaces);
})();
