(() => {
  "use strict";

  const NEWS_SCROLL_OPTIONS = {
    minimumThumbPixels: 18,
    keyboardStepPixels: 32,
  };

  function initializePublicationFeed() {
    const feed = document.querySelector(".publication-feed");
    if (!feed) return;

    const visiblePaperCount = 3;
    const papers = [...feed.querySelectorAll(".paper-row")];
    if (papers.length <= visiblePaperCount) return;

    const visiblePapers = papers.slice(0, visiblePaperCount);
    const lastVisiblePaper = visiblePapers.at(-1);
    feed.classList.add("is-scrollable");
    feed.tabIndex = 0;
    feed.setAttribute("role", "region");
    feed.setAttribute("aria-labelledby", "publications-heading");

    // Measure real cards because titles and author lists wrap as the page resizes.
    function updateFeedHeight() {
      const bottom = lastVisiblePaper.offsetTop + lastVisiblePaper.offsetHeight;
      feed.style.maxHeight = `${bottom}px`;
    }

    updateFeedHeight();
    const observer = new ResizeObserver(updateFeedHeight);
    for (const paper of visiblePapers) observer.observe(paper);
  }

  function measureNewsScrollbar(feed, rail) {
    const maximumScroll = Math.max(0, feed.scrollHeight - feed.clientHeight);
    const railHeight = rail.clientHeight;
    const contentRatio = feed.clientHeight / feed.scrollHeight;
    const thumbHeight = Math.min(
      railHeight,
      Math.max(
        NEWS_SCROLL_OPTIONS.minimumThumbPixels,
        railHeight * contentRatio,
      ),
    );
    return {
      maximumScroll,
      thumbHeight,
      thumbTravel: railHeight - thumbHeight,
    };
  }

  function scrollNewsWithKeyboard(event, feed) {
    let distance;
    switch (event.key) {
      case "ArrowDown":
        distance = NEWS_SCROLL_OPTIONS.keyboardStepPixels;
        break;
      case "ArrowUp":
        distance = -NEWS_SCROLL_OPTIONS.keyboardStepPixels;
        break;
      case "PageDown":
        distance = feed.clientHeight;
        break;
      case "PageUp":
        distance = -feed.clientHeight;
        break;
      case "Home":
        distance = -feed.scrollHeight;
        break;
      case "End":
        distance = feed.scrollHeight;
        break;
      default:
        return;
    }
    event.preventDefault();
    feed.scrollTop += distance;
  }

  function initializeNewsScrollbar() {
    const feed = document.querySelector("#news-feed");
    const rail = document.querySelector(".news-scrollbar");
    if (!feed || !rail) return;

    const thumb = rail.querySelector(".news-scroll-thumb");
    let dragStart = null;

    function updateScrollbar() {
      const { maximumScroll, thumbHeight, thumbTravel } = measureNewsScrollbar(
        feed,
        rail,
      );
      const position = maximumScroll
        ? (feed.scrollTop / maximumScroll) * thumbTravel
        : 0;
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${position}px)`;
      rail.setAttribute("aria-valuemax", maximumScroll);
      rail.setAttribute("aria-valuenow", Math.round(feed.scrollTop));
      rail.setAttribute("aria-disabled", maximumScroll ? "false" : "true");
      rail.tabIndex = maximumScroll ? 0 : -1;
    }

    function startDrag(event) {
      const { maximumScroll, thumbTravel, thumbHeight } = measureNewsScrollbar(
        feed,
        rail,
      );
      if (!maximumScroll || !thumbTravel || event.button !== 0) return;
      event.preventDefault();

      if (event.target !== thumb) {
        const pointerPosition =
          event.clientY - rail.getBoundingClientRect().top;
        feed.scrollTop =
          ((pointerPosition - thumbHeight / 2) / thumbTravel) * maximumScroll;
      }
      dragStart = { pointerY: event.clientY, scrollTop: feed.scrollTop };
      rail.setPointerCapture(event.pointerId);
    }

    function moveDrag(event) {
      if (!dragStart) return;
      const { maximumScroll, thumbTravel } = measureNewsScrollbar(feed, rail);
      if (!thumbTravel) return;
      const pointerDistance = event.clientY - dragStart.pointerY;
      feed.scrollTop =
        dragStart.scrollTop + (pointerDistance / thumbTravel) * maximumScroll;
    }

    function stopDrag() {
      dragStart = null;
    }

    rail.addEventListener("pointerdown", startDrag);
    rail.addEventListener("pointermove", moveDrag);
    rail.addEventListener("lostpointercapture", stopDrag);
    rail.addEventListener("pointerup", stopDrag);
    rail.addEventListener("pointercancel", stopDrag);
    rail.addEventListener("keydown", (event) =>
      scrollNewsWithKeyboard(event, feed),
    );
    feed.addEventListener("scroll", updateScrollbar, { passive: true });

    const observer = new ResizeObserver(updateScrollbar);
    observer.observe(feed);
    observer.observe(feed.querySelector(".news-list"));
    updateScrollbar();
  }

  initializeNewsScrollbar();
  initializePublicationFeed();
})();
