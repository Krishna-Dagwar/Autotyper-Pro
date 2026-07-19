(() => {
  "use strict";

  const root = document.documentElement;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const themeButton = document.querySelector("[data-theme-toggle]");

  const readTheme = () => {
    try {
      return localStorage.getItem("autotyper-site-theme") || "system";
    } catch {
      return "system";
    }
  };

  const effectiveTheme = () => {
    const selected = root.dataset.theme || "system";
    return selected === "system" ? (prefersDark.matches ? "dark" : "light") : selected;
  };

  const updateThemeButton = () => {
    if (!themeButton) return;
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    themeButton.setAttribute("aria-label", `Switch to ${next} mode`);
    themeButton.setAttribute("title", `Switch to ${next} mode`);
  };

  root.dataset.theme = readTheme();
  updateThemeButton();

  themeButton?.addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("autotyper-site-theme", next);
    } catch {
      // The theme still works for this page view if storage is unavailable.
    }
    updateThemeButton();
  });

  prefersDark.addEventListener?.("change", () => {
    if ((root.dataset.theme || "system") === "system") updateThemeButton();
  });

  const header = document.querySelector("[data-header]");
  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 12);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const menuButton = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("[data-nav]");
  const setMenuOpen = (open) => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", open);
  };

  menuButton?.addEventListener("click", () => setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true"));
  navigation?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (navigation?.classList.contains("is-open") && !navigation.contains(event.target) && !menuButton?.contains(event.target)) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenuOpen(false);
  });

  const revealItems = [...document.querySelectorAll(".reveal")];
  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5%" });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  const navLinks = [...document.querySelectorAll(".primary-nav a[href^='#']")];
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${visible.target.id}`));
    }, { rootMargin: "-28% 0px -58%", threshold: [0.01, 0.2, 0.5] });
    observedSections.forEach((section) => navObserver.observe(section));
  }

  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const slides = [...carousel.querySelectorAll("[data-slide]")];
    const previousButton = carousel.querySelector("[data-carousel-prev]");
    const nextButton = carousel.querySelector("[data-carousel-next]");
    const dotsContainer = carousel.querySelector("[data-carousel-dots]");
    const count = carousel.querySelector("[data-carousel-count]");
    const title = carousel.querySelector("[data-carousel-title]");
    const description = carousel.querySelector("[data-carousel-description]");
    let current = 0;

    const dots = slides.map((slide, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", `Show screenshot ${index + 1}: ${slide.dataset.title}`);
      dot.addEventListener("click", () => showSlide(index));
      dotsContainer?.append(dot);
      return dot;
    });

    const showSlide = (index) => {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const selected = slideIndex === current;
        slide.classList.toggle("is-active", selected);
        slide.setAttribute("aria-hidden", String(!selected));
      });
      dots.forEach((dot, dotIndex) => {
        const selected = dotIndex === current;
        dot.classList.toggle("is-active", selected);
        dot.setAttribute("aria-selected", String(selected));
        dot.tabIndex = selected ? 0 : -1;
      });
      if (count) count.textContent = `${String(current + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
      if (title) title.textContent = slides[current].dataset.title || "App preview";
      if (description) description.textContent = slides[current].dataset.description || "";
    };

    previousButton?.addEventListener("click", () => showSlide(current - 1));
    nextButton?.addEventListener("click", () => showSlide(current + 1));
    carousel.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showSlide(current - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showSlide(current + 1);
      }
    });
    showSlide(0);
  }

  // The official Store badge remains the primary action. If its remote module
  // cannot load (for example while previewing offline), expose a plain fallback
  // link without replacing or imitating Microsoft's badge.
  window.setTimeout(() => {
    if (window.customElements?.get("ms-store-badge")) return;
    document.querySelectorAll(".store-badge-wrap").forEach((wrapper) => {
      if (wrapper.querySelector(".runtime-store-fallback")) return;
      const link = document.createElement("a");
      link.className = "fallback-store-link runtime-store-fallback";
      link.href = "https://apps.microsoft.com/detail/9pc9zs7v5bb6";
      link.textContent = "View Autotyper Pro in Microsoft Store";
      link.rel = "noopener";
      wrapper.append(link);
    });
  }, 4000);
})();
