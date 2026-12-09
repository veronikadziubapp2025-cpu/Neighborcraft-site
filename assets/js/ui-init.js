document.addEventListener("DOMContentLoaded", () => {
  const tooltip = document.createElement("div");
  tooltip.className = "neighbor-tooltip";
  tooltip.id = "neighbor-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.setAttribute("aria-hidden", "true");
  document.body.append(tooltip);

  let tooltipTimer = null;
  let activeTooltipTarget = null;

  function hideTooltip() {
    if (tooltipTimer) window.clearTimeout(tooltipTimer);
    tooltipTimer = null;
    if (activeTooltipTarget) {
      activeTooltipTarget.removeAttribute("aria-describedby");
    }
    activeTooltipTarget = null;
    tooltip.classList.remove("is-visible");
    tooltip.setAttribute("aria-hidden", "true");
  }

  function showTooltip(target) {
    const text = target.getAttribute("data-tooltip");
    if (!text) return;
    tooltip.textContent = text;
    target.setAttribute("aria-describedby", tooltip.id);
    tooltip.classList.remove("tooltip-below");
    tooltip.style.left = "0px";
    tooltip.style.top = "0px";
    tooltip.classList.add("is-visible");
    tooltip.setAttribute("aria-hidden", "false");

    const rect = target.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const margin = 8;
    let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tooltipRect.width - margin));
    let top = rect.top - tooltipRect.height - 10;
    if (top < margin) {
      top = rect.bottom + 10;
      tooltip.classList.add("tooltip-below");
    }
    top = Math.max(margin, Math.min(top, window.innerHeight - tooltipRect.height - margin));
    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  function scheduleTooltip(target, delay = 450) {
    hideTooltip();
    activeTooltipTarget = target;
    tooltipTimer = window.setTimeout(() => {
      if (activeTooltipTarget === target) showTooltip(target);
    }, delay);
  }

  for (const target of document.querySelectorAll("header [data-tooltip]")) {
    target.addEventListener("mouseenter", () => scheduleTooltip(target));
    target.addEventListener("mouseleave", hideTooltip);
    target.addEventListener("focus", () => scheduleTooltip(target));
    target.addEventListener("blur", hideTooltip);
    target.addEventListener("click", hideTooltip);

    if (window.matchMedia("(pointer: coarse)").matches) {
      target.addEventListener("touchstart", () => scheduleTooltip(target, 500), { passive: true });
      target.addEventListener("touchend", hideTooltip, { passive: true });
      target.addEventListener("touchcancel", hideTooltip, { passive: true });
    }
  }
  window.addEventListener("scroll", hideTooltip, { passive: true });
  window.addEventListener("resize", hideTooltip);

  for (const image of document.querySelectorAll("img")) {
    if (image.complete && image.naturalWidth === 0) {
      image.src = "assets/images/tool-placeholder.svg";
    }
    image.addEventListener("error", () => {
      if (!image.src.endsWith("tool-placeholder.svg")) {
        image.src = "assets/images/tool-placeholder.svg";
      }
    }, { once: true });
  }
  for (const menu of document.querySelectorAll("header details")) {
    const summary = menu.querySelector("summary");
    if (!(summary instanceof HTMLElement)) continue;

    menu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !menu.open) return;
      event.preventDefault();
      menu.open = false;
      summary.focus();
    });

    menu.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest("nav a")) return;
      menu.open = false;
    });
  }


  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const videoButton = event.target.closest("[data-load-youtube]");
    if (videoButton instanceof HTMLButtonElement) {
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/Xr1AwIcasWs?autoplay=1&rel=0";
      frame.title = "Відео про NeighborCraft";
      frame.className = "h-full w-full border-0";
      frame.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      videoButton.replaceWith(frame);
      return;
    }

    const mapButton = event.target.closest("[data-load-map]");
    if (mapButton instanceof HTMLButtonElement) {
      if (typeof window.L === "undefined") {
        console.error("Leaflet не завантажився.");
        return;
      }

      import("./safe-meetup-spots.js").then(async ({ SAFE_MEETUP_DISTRICTS }) => {
        const card = mapButton.closest("#about-safe-meetup-map-card");
        if (!(card instanceof HTMLElement)) return;
        card.replaceChildren();

        const mapElement = document.createElement("div");
        mapElement.id = "about-safe-meetup-map";
        mapElement.className = "h-full w-full";
        mapElement.setAttribute("aria-label", "Інтерактивна мапа безпечних точок Львова");
        card.append(mapElement);

        const map = window.L.map(mapElement, { scrollWheelZoom: false }).setView([49.8397, 24.0297], 12);
        window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        let tools = [];
        try {
          const response = await fetch("data/tools.json", { cache: "no-cache" });
          if (response.ok) tools = await response.json();
        } catch (error) {
          console.error("Не вдалося завантажити інструменти для мапи.", error);
        }

        for (const [districtId, district] of Object.entries(SAFE_MEETUP_DISTRICTS)) {
          for (const spot of district.spots) {
            const available = tools.filter((tool) =>
              tool.district === districtId && tool.meetupSpotId === spot.id,
            );
            const names = available.slice(0, 4).map((tool) => tool.name);
            const popup = `<strong>${spot.name}</strong><br>${spot.address}<br>${district.label}${names.length ? `<br>Інструменти: ${names.join(", ")}` : ""}`;
            window.L.marker([spot.lat, spot.lng]).bindPopup(popup).addTo(map);
          }
        }
        window.setTimeout(() => map.invalidateSize(), 100);
      }).catch((error) => console.error("Не вдалося завантажити інтерактивну мапу.", error));
    }
  });

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;

        if (entry.target.id === "reviews") {
          if (!window.location.pathname.endsWith("/about.html") && window.location.pathname !== "/about.html") continue;
          if (typeof window.Swiper !== "function") {
            console.error("Swiper не завантажився; слайдер відгуків недоступний.");
          } else {
            const reviewCount = document.querySelectorAll(
              ".reviews-swiper .swiper-slide",
            ).length;
            new window.Swiper(".reviews-swiper", {
              loop: reviewCount > 3,
              spaceBetween: 24,
              grabCursor: true,
              autoplay: {
                delay: 3000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              },
              pagination: {
                el: ".swiper-pagination",
                clickable: true,
              },
              navigation: {
                nextEl: ".swiper-button-next",
                prevEl: ".swiper-button-prev",
              },
              breakpoints: {
                320: { slidesPerView: 1 },
                768: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
              },
            });
          }
        } else if (entry.target.id === "gallery") {
          if (typeof window.Fancybox?.bind !== "function") {
            console.error("Fancybox не завантажився; галерея недоступна.");
          } else {
            window.Fancybox.bind("[data-fancybox='neighbor-gallery']", {
              Carousel: { Transition: "fade" },
              Images: { Panzoom: { maxScale: 3 } },
            });
          }
        }

        currentObserver.unobserve(entry.target);
      }
    },
    { rootMargin: "200px" },
  );

  for (const id of ["reviews", "gallery"]) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }

  const typedText = document.getElementById("typed-text");
  if (!(typedText instanceof HTMLElement)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    typedText.textContent = "перфоратор Bosch за 5 хв пішки.";
    return;
  }
  if (typeof window.Typed !== "function") {
    console.error("Typed.js не завантажився; анімований текст недоступний.");
    return;
  }

  new window.Typed("#typed-text", {
    strings: [
      "перфоратор Bosch за 5 хв пішки.",
      "лазерний нівелір з гарантією Escrow.",
      "мийку Kärcher на вихідні.",
    ],
    typeSpeed: 95,
    backSpeed: 55,
    backDelay: 2200,
    loop: true,
    showCursor: true,
    cursorChar: "|",
  });
});
