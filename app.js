(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // First-visit preloader with a simple progress counter.
  const preloader = document.querySelector("[data-preloader]");
  if (preloader) {
    let alreadyEntered = false;
    try {
      alreadyEntered = sessionStorage.getItem("mahee-entered") === "yes";
    } catch (_) {}

    const enterButton = preloader.querySelector("[data-enter]");
    const bar = preloader.querySelector("[data-loader-bar]");
    const number = preloader.querySelector("[data-loader-number]");
    const label = preloader.querySelector("[data-loader-label]");

    if (alreadyEntered) {
      preloader.classList.add("is-exiting");
      window.setTimeout(() => preloader.classList.add("is-hidden"), 900);
    } else {
      document.body.classList.add("is-locked");
      const duration = reducedMotion ? 250 : 1650;
      const start = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const percent = Math.round(progress * 100);
        if (bar) bar.style.width = `${percent}%`;
        if (number) number.textContent = `${String(percent).padStart(2, "0")}%`;
        if (label && percent >= 70) label.textContent = "THE HEARTH IS WARM";

        if (progress < 1) {
          requestAnimationFrame(tick);
        } else if (enterButton) {
          enterButton.disabled = false;
          enterButton.classList.add("is-ready");
        }
      };

      requestAnimationFrame(tick);
      enterButton?.addEventListener("click", () => {
        if (enterButton.disabled) return;
        try {
          sessionStorage.setItem("mahee-entered", "yes");
        } catch (_) {}
        document.body.classList.remove("is-locked");
        preloader.classList.add("is-exiting");
        window.setTimeout(() => preloader.classList.add("is-hidden"), 950);
      });
    }
  }

  // Wipe between local pages, then reveal the new page from the top.
  const curtain = document.querySelector("[data-curtain]");
  if (curtain) {
    let arriving = false;
    try {
      arriving = sessionStorage.getItem("mahee-transition") === "arriving";
      sessionStorage.removeItem("mahee-transition");
    } catch (_) {}

    if (arriving && !reducedMotion) {
      curtain.classList.add("is-entering");
      requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.add("is-clear")));
      window.setTimeout(() => curtain.classList.remove("is-entering", "is-clear"), 900);
    }

    document.querySelectorAll("a[data-transition]").forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const destination = new URL(link.href, window.location.href);
        if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
        event.preventDefault();
        try {
          sessionStorage.setItem("mahee-transition", "arriving");
        } catch (_) {}
        curtain.classList.remove("is-clear", "is-entering");
        curtain.classList.add("is-leaving");
        window.setTimeout(() => { window.location.href = destination.href; }, reducedMotion ? 0 : 560);
      });
    });
  }

  // Full-screen navigation, preview swaps, and gentle page tilt.
  const menuOverlay = document.querySelector("[data-menu-overlay]");
  const menuOpen = document.querySelector("[data-menu-open]");
  const menuClose = document.querySelector("[data-menu-close]");
  const shell = document.querySelector("[data-shell]");
  const preview = document.querySelector("[data-menu-preview]");
  const siteHeader = document.querySelector(".site-header");
  const syncHeader = () => siteHeader?.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  const closeMenu = () => {
    const wasOpen = menuOverlay?.classList.contains("is-open");
    menuOverlay?.classList.remove("is-open");
    menuOverlay?.setAttribute("aria-hidden", "true");
    if (menuOverlay) menuOverlay.inert = true;
    menuOpen?.setAttribute("aria-expanded", "false");
    if (shell) shell.inert = false;
    shell?.classList.remove("is-menu-open");
    document.body.classList.remove("is-locked");
    if (wasOpen) menuOpen?.focus({ preventScroll: true });
  };

  menuOpen?.addEventListener("click", () => {
    const isOpen = menuOverlay?.classList.contains("is-open");
    if (isOpen) return closeMenu();
    menuOverlay?.classList.add("is-open");
    menuOverlay?.setAttribute("aria-hidden", "false");
    if (menuOverlay) menuOverlay.inert = false;
    if (shell) shell.inert = true;
    menuOpen.setAttribute("aria-expanded", "true");
    shell?.classList.add("is-menu-open");
    document.body.classList.add("is-locked");
    menuClose?.focus({ preventScroll: true });
  });

  menuClose?.addEventListener("click", closeMenu);
  menuOverlay?.addEventListener("click", (event) => {
    if (event.target === menuOverlay) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
    if (event.key !== "Tab" || !menuOverlay?.classList.contains("is-open")) return;
    const focusable = [...menuOverlay.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((element) => !element.hasAttribute("hidden"));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.querySelectorAll("[data-menu-link]").forEach((link) => {
    const showPreview = () => {
      const nextImage = link.dataset.preview;
      if (!preview || !nextImage || preview.getAttribute("src") === nextImage) return;
      preview.classList.add("is-changing");
      window.setTimeout(() => {
        preview.src = nextImage;
        preview.onload = preview.onerror = () => preview.classList.remove("is-changing");
      }, 140);
    };
    link.addEventListener("mouseenter", showPreview);
    link.addEventListener("focus", showPreview);
    link.addEventListener("click", closeMenu);
  });

  // Reveal text and image blocks as they enter view.
  const revealTargets = document.querySelectorAll(".reveal, .reveal-zoom");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -4% 0px" });
    revealTargets.forEach((element, index) => {
      element.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
      revealObserver.observe(element);
    });
  } else {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
  }

  // Low-amplitude image parallax, disabled for reduced-motion users.
  const parallaxImages = [...document.querySelectorAll("[data-parallax]")];
  if (parallaxImages.length && !reducedMotion) {
    let frame = 0;
    const updateParallax = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        parallaxImages.forEach((image) => {
          const section = image.closest("section");
          if (!section) return;
          const bounds = section.getBoundingClientRect();
          const progress = (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height);
          image.style.transform = `scale(1.08) translateY(${(progress - 0.5) * -34}px)`;
        });
      });
    };
    window.addEventListener("scroll", updateParallax, { passive: true });
    updateParallax();
  }

  // Menu data and category filtering.
  const menuRoot = document.querySelector("[data-menu-items]");
  if (menuRoot) {
    const menu = [
      { key: "small-plates", title: "Small plates", note: "A little something to start", items: [
        ["Cast-iron cornbread", "Whipped honey butter · smoked salt", "$11"],
        ["Marinated olives", "Orange peel · rosemary · warm sourdough", "$9"],
        ["Whipped ricotta", "Roasted grapes · fennel pollen · grilled bread", "$15"],
        ["Charred carrots", "Whipped chèvre · hazelnut · herb oil", "$17"],
        ["Wild mushroom toast", "Hen of the woods · soft egg · thyme", "$19"],
      ]},
      { key: "mains", title: "From the fire", note: "The heart of the evening", items: [
        ["Brown butter gnocchi", "Roasted squash · crispy sage · parmesan", "$28"],
        ["Wood-roasted chicken", "Charred lemon · market greens · pan jus", "$34"],
        ["Cedar-plank steelhead", "Apple mostarda · braised greens · dill", "$36"],
        ["Coffee-rubbed hanger steak", "Smoked potato · chicory · green peppercorn", "$42"],
      ]},
      { key: "sweets", title: "A little sweet", note: "Leave room if you can", items: [
        ["Olive oil cake", "Macerated berries · crème fraîche", "$13"],
        ["Malted chocolate tart", "Buckwheat praline · sea salt", "$14"],
        ["Buttermilk panna cotta", "Stone fruit · lemon verbena", "$12"],
      ]},
      { key: "drinks", title: "From the bar", note: "Thoughtful pours, spirited or not", items: [
        ["Juniper old fashioned", "Rye · maple · orange · house bitters", "$18"],
        ["Blackberry sage spritz", "Gin · blackberry · bubbles · sage", "$16"],
        ["Greenhouse tonic", "Cucumber · lime · rosemary · sparkling water", "$10"],
      ]},
    ];

    menu.forEach((category, categoryIndex) => {
      const section = document.createElement("section");
      section.className = "menu-category reveal";
      section.dataset.category = category.key;
      section.innerHTML = `<div class="menu-category-head"><h2>${category.title}</h2><span>${category.note}</span></div>`;
      category.items.forEach(([name, description, price], itemIndex) => {
        const item = document.createElement("article");
        item.className = "menu-item";
        item.style.animationDelay = `${itemIndex * 60}ms`;
        item.innerHTML = `<h3>${name}</h3><p>${description}</p><b>${price}</b>`;
        section.appendChild(item);
      });
      menuRoot.appendChild(section);
      if (reducedMotion) section.classList.add("is-visible");
      void categoryIndex;
    });

    if ("IntersectionObserver" in window && !reducedMotion) {
      const categoryObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12 });
      menuRoot.querySelectorAll(".menu-category").forEach((section) => categoryObserver.observe(section));
    } else {
      menuRoot.querySelectorAll(".menu-category").forEach((section) => section.classList.add("is-visible"));
    }

    document.querySelectorAll("[data-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-filter]").forEach((filter) => {
          const active = filter === button;
          filter.classList.toggle("is-active", active);
          filter.setAttribute("aria-pressed", String(active));
        });
        const filterKey = button.dataset.filter;
        document.querySelectorAll(".menu-category").forEach((category) => {
          const show = filterKey === "all" || category.dataset.category === filterKey;
          category.classList.toggle("is-filtered", !show);
          if (show) category.classList.add("is-visible");
        });
        const shown = [...document.querySelectorAll(".menu-category")].filter((category) => !category.classList.contains("is-filtered")).length;
        const announcement = document.querySelector("[data-menu-announcement]");
        if (announcement) announcement.textContent = filterKey === "all" ? `Showing all ${shown} menu categories.` : `Showing ${button.textContent.trim()} menu category.`;
      });
    });
  }

  // Small testimonial carousel.
  const quotes = [...document.querySelectorAll("[data-quotes] .quote")];
  if (quotes.length) {
    let activeQuote = 0;
    const counter = document.querySelector("[data-quote-count]");
    const showQuote = (index) => {
      activeQuote = (index + quotes.length) % quotes.length;
      quotes.forEach((quote, i) => quote.classList.toggle("is-active", i === activeQuote));
      if (counter) counter.textContent = `${String(activeQuote + 1).padStart(2, "0")} / ${String(quotes.length).padStart(2, "0")}`;
    };
    document.querySelector("[data-quote-next]")?.addEventListener("click", () => showQuote(activeQuote + 1));
    document.querySelector("[data-quote-prev]")?.addEventListener("click", () => showQuote(activeQuote - 1));
  }

  // Reservation request demo. No data leaves the browser.
  const reservationForm = document.querySelector("[data-reservation-form]");
  if (reservationForm) {
    const dateInput = reservationForm.querySelector('input[type="date"]');
    const formFeedback = reservationForm.querySelector("[data-form-feedback]");
    const successPanel = reservationForm.querySelector("[data-form-success]");
    if (dateInput) {
      const today = new Date();
      const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      dateInput.min = localToday;
    }

    reservationForm.addEventListener("submit", (event) => {
      event.preventDefault();
      formFeedback.hidden = true;
      formFeedback.textContent = "";
      if (!reservationForm.reportValidity()) return;
      const selectedDate = new Date(`${dateInput.value}T12:00:00`);
      if ([0, 1, 2].includes(selectedDate.getDay())) {
        formFeedback.textContent = "The restaurant is closed Monday through Tuesday. Please choose Wednesday through Sunday.";
        formFeedback.hidden = false;
        dateInput.focus();
        return;
      }
      if (!reservationForm.querySelector('[name="name"]').value.trim()) {
        formFeedback.textContent = "Enter your name to continue.";
        formFeedback.hidden = false;
        reservationForm.querySelector('[name="name"]').focus();
        return;
      }
      successPanel?.classList.add("is-visible");
      successPanel?.setAttribute("aria-hidden", "false");
      successPanel?.focus({ preventScroll: true });
    });
    reservationForm.querySelector("[data-form-reset]")?.addEventListener("click", () => {
      reservationForm.reset();
      successPanel?.classList.remove("is-visible");
      successPanel?.setAttribute("aria-hidden", "true");
      formFeedback.hidden = true;
      reservationForm.querySelector('[name="name"]')?.focus({ preventScroll: true });
    });
  }

  document.querySelectorAll("[data-back-top]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    });
  });
})();
