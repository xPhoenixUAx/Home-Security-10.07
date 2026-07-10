(function () {
  "use strict";

  var config = window.siteConfig || {};
  var prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  function applyConfig() {
    document.querySelectorAll("[data-config]").forEach(function (node) {
      var key = node.getAttribute("data-config");
      if (Object.prototype.hasOwnProperty.call(config, key)) {
        node.textContent = config[key];
      }
    });

    document.querySelectorAll("[data-config-href]").forEach(function (node) {
      var key = node.getAttribute("data-config-href");
      var value = config[key];
      if (!value) return;

      if (key === "phoneHref") {
        node.setAttribute("href", "tel:" + value);
      } else if (key === "email") {
        node.setAttribute("href", "mailto:" + value);
      } else if (key === "website") {
        node.setAttribute("href", value);
      }
    });

    document.querySelectorAll("[data-company-line]").forEach(function (node) {
      node.textContent = [config.brandName, config.address, config.companyId]
        .filter(Boolean)
        .join(" | ");
    });
  }

  function setupNavigation() {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".menu-toggle");
    var nav = document.querySelector(".site-nav");
    var dropdownToggles = document.querySelectorAll(".nav-dropdown-toggle");
    var navigationScrollPosition = 0;

    function syncHeaderHeight() {
      if (!header) return;
      document.documentElement.style.setProperty(
        "--site-header-height",
        header.getBoundingClientRect().height + "px",
      );
    }

    if (header) {
      syncHeaderHeight();
      window.requestAnimationFrame(syncHeaderHeight);

      if (window.ResizeObserver) {
        var headerObserver = new ResizeObserver(syncHeaderHeight);
        headerObserver.observe(header);
      } else {
        window.addEventListener("resize", syncHeaderHeight);
      }

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncHeaderHeight);
      }
    }

    function closeDropdowns() {
      dropdownToggles.forEach(function (button) {
        var dropdown = button.closest(".nav-dropdown");
        if (dropdown) dropdown.classList.remove("is-open");
        button.setAttribute("aria-expanded", "false");
      });
    }

    function setNavigationOpen(open) {
      if (!toggle || !nav) return;
      var wasOpen = nav.classList.contains("is-open");
      if (open && !wasOpen) navigationScrollPosition = window.scrollY;

      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
      document.documentElement.classList.toggle("nav-open", open);
      document.body.classList.toggle("nav-open", open);

      if (open !== wasOpen) {
        var scrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollTo(0, navigationScrollPosition);
        document.documentElement.style.scrollBehavior = scrollBehavior;
      }
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var expanded = toggle.getAttribute("aria-expanded") === "true";
        closeDropdowns();
        setNavigationOpen(!expanded);
      });

      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          closeDropdowns();
          setNavigationOpen(false);
        });
      });

      document.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") return;
        closeDropdowns();
        setNavigationOpen(false);
      });

      var desktopNavigation = window.matchMedia("(min-width: 1101px)");
      var resetMobileNavigation = function (event) {
        if (!event.matches) return;
        closeDropdowns();
        setNavigationOpen(false);
      };

      if (desktopNavigation.addEventListener) {
        desktopNavigation.addEventListener("change", resetMobileNavigation);
      } else {
        desktopNavigation.addListener(resetMobileNavigation);
      }
    }

    dropdownToggles.forEach(function (button) {
      button.addEventListener("click", function () {
        var dropdown = button.closest(".nav-dropdown");
        if (!dropdown) return;
        var open = dropdown.classList.toggle("is-open");
        button.setAttribute("aria-expanded", String(open));
      });
    });

    function updateHeader() {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 200);
    }

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  function setupCarousels() {
    document.querySelectorAll("[data-carousel]").forEach(function (carousel) {
      var id = carousel.getAttribute("data-carousel");
      var track = carousel.querySelector("[data-carousel-track]");
      var items = track ? Array.from(track.children) : [];
      var prev = document.querySelector('[data-carousel-prev="' + id + '"]');
      var next = document.querySelector('[data-carousel-next="' + id + '"]');
      var dots = carousel.querySelector("[data-carousel-dots]");
      var autoplayDelay = Number(carousel.getAttribute("data-autoplay")) || 0;
      var index = 0;
      var timer = null;

      if (!track || items.length < 2) return;

      function isSwipeLayout() {
        return (
          id === "servicesCarousel" &&
          window.matchMedia("(max-width: 760px)").matches
        );
      }

      function visibleCount() {
        if (id === "testimonialCarousel") return 1;
        var firstWidth = items[0].getBoundingClientRect().width;
        var styles = window.getComputedStyle(track);
        var gap = parseFloat(styles.columnGap || styles.gap) || 0;
        return Math.max(
          1,
          Math.round((carousel.clientWidth + gap) / (firstWidth + gap)),
        );
      }

      function maxIndex() {
        return Math.max(0, items.length - visibleCount());
      }

      function renderDots() {
        if (!dots) return;
        dots.innerHTML = "";
        items.forEach(function (_, dotIndex) {
          var button = document.createElement("button");
          button.type = "button";
          button.setAttribute("aria-label", "Go to slide " + (dotIndex + 1));
          button.classList.toggle("is-active", dotIndex === index);
          button.addEventListener("click", function () {
            index = dotIndex;
            update();
            restart();
          });
          dots.appendChild(button);
        });
      }

      function update() {
        if (isSwipeLayout()) {
          track.style.transform = "none";
          return;
        }

        index = Math.min(index, maxIndex());
        var firstWidth = items[0].getBoundingClientRect().width;
        var styles = window.getComputedStyle(track);
        var gap = parseFloat(styles.columnGap || styles.gap) || 0;
        var offset = index * (firstWidth + gap);
        track.style.transform = "translate3d(" + -offset + "px, 0, 0)";

        if (dots) {
          Array.from(dots.children).forEach(function (dot, dotIndex) {
            dot.classList.toggle("is-active", dotIndex === index);
          });
        }
      }

      function move(direction) {
        var limit = maxIndex();
        index += direction;
        if (index > limit) index = 0;
        if (index < 0) index = limit;
        update();
      }

      function stop() {
        if (!timer) return;
        window.clearInterval(timer);
        timer = null;
      }

      function start() {
        stop();
        if (!autoplayDelay || prefersReducedMotion || isSwipeLayout()) return;
        timer = window.setInterval(function () {
          move(1);
        }, autoplayDelay);
      }

      function restart() {
        stop();
        start();
      }

      if (prev) {
        prev.addEventListener("click", function () {
          move(-1);
          restart();
        });
      }

      if (next) {
        next.addEventListener("click", function () {
          move(1);
          restart();
        });
      }

      carousel.addEventListener("mouseenter", stop);
      carousel.addEventListener("mouseleave", start);
      carousel.addEventListener("focusin", stop);
      carousel.addEventListener("focusout", start);
      window.addEventListener("resize", function () {
        update();
        restart();
      });

      renderDots();
      update();
      start();
    });
  }

  function setupFloatingCta() {
    var cta = document.querySelector(".floating-cta");
    if (!cta) return;

    function updateCta() {
      cta.classList.toggle("is-visible", window.scrollY > 320);
    }

    updateCta();
    window.addEventListener("scroll", updateCta, { passive: true });
  }

  function setupForms() {
    var modal = document.querySelector("#successModal");
    var closeButtons = document.querySelectorAll("[data-modal-close]");
    var lastFocus = null;

    function openModal() {
      if (!modal) return;
      lastFocus = document.activeElement;
      modal.removeAttribute("inert");
      modal.classList.add("is-visible");
      modal.setAttribute("aria-hidden", "false");
      var focusTarget = modal.querySelector("[data-modal-close]");
      if (focusTarget) {
        window.setTimeout(function () {
          focusTarget.focus();
        }, 60);
      }
    }

    function closeModal() {
      if (!modal) return;
      modal.classList.remove("is-visible");
      modal.setAttribute("aria-hidden", "true");
      modal.setAttribute("inert", "");
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
    }

    document.querySelectorAll("[data-lead-form]").forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        openModal();
        form.reset();
      });
    });

    closeButtons.forEach(function (button) {
      button.addEventListener("click", closeModal);
    });

    if (modal) {
      modal.addEventListener("click", function (event) {
        if (event.target === modal) closeModal();
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeModal();
    });
  }

  function setupMotion() {
    var revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!revealItems.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach(function (item) {
        item.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -10% 0px",
      },
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  }

  function setupIcons() {
    if (window.lucide) {
      window.lucide.createIcons({
        attrs: {
          "stroke-width": 1.8,
        },
      });
    }
  }

  function init() {
    if (document.documentElement.dataset.secureNestReady === "true") return;
    document.documentElement.dataset.secureNestReady = "true";
    applyConfig();
    setupNavigation();
    setupCarousels();
    setupFloatingCta();
    setupForms();
    setupMotion();
    setupIcons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
