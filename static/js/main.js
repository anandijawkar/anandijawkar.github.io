(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header state + mobile nav + theme toggle */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var themeBtn = document.getElementById("theme-toggle");

  if (themeBtn) {
    var syncThemeBtn = function () {
      var isDark = document.documentElement.dataset.theme === "dark";
      themeBtn.setAttribute("aria-pressed", String(isDark));
      themeBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      themeBtn.innerHTML = isDark
        ? '<i class="fas fa-sun" aria-hidden="true"></i>'
        : '<i class="fas fa-moon" aria-hidden="true"></i>';
    };
    syncThemeBtn();
    themeBtn.addEventListener("click", function () {
      var nextDark = document.documentElement.dataset.theme !== "dark";
      if (nextDark) {
        document.documentElement.dataset.theme = "dark";
        localStorage.setItem("theme", "dark");
      } else {
        delete document.documentElement.dataset.theme;
        localStorage.setItem("theme", "light");
      }
      syncThemeBtn();
    });
  }

  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", function () {
    setNav(!document.body.classList.contains("nav-open"));
  });

  document.querySelectorAll(".site-nav a").forEach(function (link) {
    link.addEventListener("click", function () { setNav(false); });
  });

  /* Rotating hero word */
  var rotator = document.getElementById("rotator");
  var words = ["builder.", "product person.", "software engineer.", "change maker.", "developer.", "dreamer.", "tech enthusiast."];

  if (rotator) {
    rotator.textContent = words[0];
    rotator.setAttribute("aria-label", words.join(" "));
  }

  if (rotator) {
    var wordIndex = 0;
    var charIndex = words[0].length;
    var deleting = true;

    var tick = function () {
      var delay;
      if (deleting) {
        charIndex--;
        delay = 45;
        if (charIndex === 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          delay = 300;
        }
      } else {
        charIndex++;
        delay = 85;
        if (charIndex === words[wordIndex].length) {
          deleting = true;
          delay = 2200;
        }
      }
      rotator.textContent = words[wordIndex].slice(0, charIndex) || "\u200b";
      setTimeout(tick, delay);
    };

    setTimeout(tick, 2200);
  }

  /* Record play / pause */
  var record = document.getElementById("record");
  var deck = document.querySelector(".deck");
  var spinBtn = document.getElementById("spin-toggle");

  if (spinBtn && record) {
    spinBtn.addEventListener("click", function () {
      var paused = record.classList.toggle("is-paused");
      deck.classList.toggle("is-paused", paused);
      spinBtn.setAttribute("aria-pressed", String(!paused));
      spinBtn.innerHTML = paused
        ? '<i class="fas fa-play"></i><span>Play record</span>'
        : '<i class="fas fa-pause"></i><span>Pause record</span>';
    });
  }

  /* Project filters */
  var filters = document.querySelectorAll(".filter");
  var albums = document.querySelectorAll(".album");

  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tag = btn.dataset.filter;
      filters.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      albums.forEach(function (album) {
        var tags = album.dataset.tags.split(" ");
        var hide = tag !== "all" && tags.indexOf(tag) === -1;
        album.classList.toggle("is-hidden", hide);
        album.classList.remove("is-entering");
        if (!hide) {
          void album.offsetWidth;
          album.classList.add("is-entering");
        }
      });
    });
  });

  /* Count-up for the split board */
  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    var decimals = parseInt(el.dataset.decimals || "0", 10);
    var format = function (n) {
      return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    };
    var start = null;
    var duration = 2000;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(target * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* B-sides paged carousel */
  var bsides = document.getElementById("bsides");
  var BSIDES_INTERVAL_MS = 6000;

  if (bsides) {
    var track = bsides.querySelector(".bsides-track");
    var cards = track.children;
    var dotsWrap = document.querySelector(".bsides-dots");
    var page = 0;
    var pageCount = 1;
    var perPage = 4;
    var paused = false;
    var onScreen = false;
    var timer = null;

    var render = function () {
      var maxStart = Math.max(cards.length - perPage, 0);
      var startIndex = Math.min(page * perPage, maxStart);
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var offset = startIndex * (cards[0].getBoundingClientRect().width + gap);
      track.style.transform = "translateX(" + -offset + "px)";
      Array.prototype.forEach.call(cards, function (card, i) {
        card.setAttribute("aria-hidden", String(i < startIndex || i >= startIndex + perPage));
      });
      Array.prototype.forEach.call(dotsWrap.children, function (dot, i) {
        dot.classList.toggle("is-active", i === page);
        dot.setAttribute("aria-current", i === page ? "true" : "false");
      });
    };

    var goTo = function (p) {
      page = (p + pageCount) % pageCount;
      render();
    };

    var restartTimer = function () {
      clearInterval(timer);
      timer = setInterval(function () {
        if (paused || !onScreen || document.hidden || pageCount < 2) return;
        goTo(page + 1);
      }, BSIDES_INTERVAL_MS);
    };

    var setup = function () {
      perPage = parseInt(getComputedStyle(bsides).getPropertyValue("--per-page"), 10) || 1;
      var count = Math.ceil(cards.length / perPage);
      if (count !== pageCount || dotsWrap.children.length !== count) {
        pageCount = count;
        page = Math.min(page, pageCount - 1);
        dotsWrap.innerHTML = "";
        for (var i = 0; i < pageCount; i++) {
          var dot = document.createElement("button");
          dot.type = "button";
          dot.setAttribute("aria-label", "Show page " + (i + 1) + " of " + pageCount);
          dot.addEventListener("click", (function (n) {
            return function () { goTo(n); restartTimer(); };
          })(i));
          dotsWrap.appendChild(dot);
        }
        dotsWrap.hidden = pageCount < 2;
      }
      render();
    };

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setup, 120);
    });

    bsides.addEventListener("mouseenter", function () { paused = true; });
    bsides.addEventListener("mouseleave", function () { paused = false; });
    bsides.addEventListener("focusin", function () { paused = true; });
    bsides.addEventListener("focusout", function () { paused = false; });

    var touchX = null;
    bsides.addEventListener("touchstart", function (e) {
      touchX = e.touches[0].clientX;
      paused = true;
    }, { passive: true });
    bsides.addEventListener("touchend", function (e) {
      if (touchX !== null) {
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) goTo(page + (dx < 0 ? 1 : -1));
      }
      touchX = null;
      paused = false;
      restartTimer();
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
      }).observe(bsides);
    } else {
      onScreen = true;
    }

    setup();
    restartTimer();
  }

  /* Scroll reveal */
  var revealEls = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    document.querySelectorAll("[data-count]").forEach(countUp);
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        entry.target.querySelectorAll("[data-count]").forEach(countUp);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });

    revealEls.forEach(function (el) { revealObserver.observe(el); });

    /* Active nav link */
    var navLinks = document.querySelectorAll(".site-nav a[href^='#']");
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    document.querySelectorAll("main section[id]").forEach(function (s) { sectionObserver.observe(s); });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
