import { SAFE_MEETUP_DISTRICTS } from "./safe-meetup-spots.js";

export function init(root) {
  const errorMessages = root.querySelectorAll("[data-tools-error]");
  const status = root.querySelector("[data-catalog-status]");
  const grid = root.querySelector("[data-tools-grid]");
  const searchInput = root.querySelector("[data-catalog-search]");
  const categoryFilter = root.querySelector("[data-filter-category]");
  const sortSelect = root.querySelector("[data-catalog-sort]");
  const districtFilter = root.querySelector("[data-filter-district]");
  const mapElement = root.querySelector("[data-safe-meetup-map]");
  const galleryError = root.querySelector("[data-gallery-error]");
  const featuredGrid = root.querySelector("[data-featured-tools]");
  const categoryTags = root.querySelector("[data-category-tags]");
  const toolSelects = root.querySelectorAll("[data-tool-select]");
  const bookingForms = root.querySelectorAll("[data-booking-form]");
  const quickBookingForms = root.querySelectorAll("[data-quick-booking-form]");

  let meetupMap = null;
  let meetupMarkers = null;

  function getEnrichedTools(tools) {
    const districtIds = Object.keys(SAFE_MEETUP_DISTRICTS);
    return tools.map((tool, index) => {
      if (tool.district && tool.meetupSpotName && Number.isFinite(tool.lat) && Number.isFinite(tool.lng)) return tool;
      const districtId = districtIds[index % districtIds.length];
      const district = SAFE_MEETUP_DISTRICTS[districtId];
      const spotIndex = Math.floor(index / districtIds.length) % district.spots.length;
      const spot = district.spots[spotIndex];
      const duplicateOffset = (index % 3) - 1;
      return {
        ...tool,
        district: districtId,
        districtLabel: district.label,
        meetupSpotId: spot.id,
        meetupSpotName: spot.name,
        lat: spot.lat + (duplicateOffset * 0.00023),
        lng: spot.lng + (duplicateOffset * 0.00018),
        pickupLocation: `${district.label}; ${spot.name}`,
      };
    });
  }

  const ready = window.NeighborCraftStore.getAllTools()
    .then((tools) => getEnrichedTools(tools))
    .then((tools) => {
      if (
        !Array.isArray(tools) ||
        tools.some(
          (tool) =>
            !tool ||
            typeof tool.id !== "string" ||
            typeof tool.name !== "string" ||
            typeof tool.category !== "string" ||
            typeof tool.categoryLabel !== "string" ||
            typeof tool.image !== "string" ||
            typeof tool.imageAlt !== "string" ||
            typeof tool.description !== "string" ||
            typeof tool.howToUse !== "string" ||
            typeof tool.pickupLocation !== "string" ||
            !(
              tool.pricePerDay === null ||
              (Number.isInteger(tool.pricePerDay) && tool.pricePerDay > 0)
            ) ||
            !(
              tool.deposit === null ||
              (Number.isInteger(tool.deposit) && tool.deposit >= 0)
            ) ||
            (tool.tags !== undefined &&
              (!Array.isArray(tool.tags) ||
                tool.tags.some((tag) => typeof tag !== "string"))) ||
            ((tool.rentalOptions !== undefined || tool.options !== undefined) &&
              (!Array.isArray(tool.rentalOptions ?? tool.options) ||
                (tool.rentalOptions ?? tool.options).some(
                  (option) =>
                    !option ||
                    typeof option.id !== "string" ||
                    typeof option.label !== "string" ||
                    !Number.isInteger(option.pricePerDay) ||
                    option.pricePerDay < 0,
                ))) ||
            (tool.buyPrice !== undefined &&
              tool.buyPrice !== null &&
              (!Number.isInteger(tool.buyPrice) || tool.buyPrice <= 0)) ||
            !["available", "unavailable", "unknown"].includes(
              tool.availability,
            ),
        )
      ) {
        throw new TypeError("Файл каталогу має некоректний формат.");
      }
      return tools;
    })
    .then((tools) => {
      window.neighborCraftTools = tools;
      errorMessages.forEach((element) => {
        element.classList.add("hidden");
        element.textContent = "";
      });
      populateCategoryTags(tools);
      populateToolSelects(tools);
      initializeMeetupMap(tools);
      bookingForms.forEach((form) => updateBookingSummary(form, tools));
      if (grid) renderCatalog(tools);
      if (featuredGrid) renderFeatured(tools);
      window.dispatchEvent(
        new CustomEvent("neighborcraft:tools-ready", { detail: { tools } }),
      );
      return tools;
    })
    .catch((error) => {
      errorMessages.forEach((element) => {
        element.textContent =
          "Не вдалося завантажити перелік інструментів. Оновіть сторінку або перевірте підключення.";
        element.classList.remove("hidden");
      });
      if (status) {
        status.textContent =
          "Каталог тимчасово недоступний. Спробуйте оновити сторінку.";
      }
      console.error("Не вдалося завантажити каталог NeighborCraft.", error);
      return [];
    });

  window.neighborCraftToolsReady = ready;

  const refreshTools = async () => {
    try {
      const tools = getEnrichedTools(await window.NeighborCraftStore.getAllTools());
      window.neighborCraftTools = tools;
      initializeMeetupMap(tools);
      populateCategoryTags(tools);
      populateToolSelects(tools);
      bookingForms.forEach((form) => updateBookingSummary(form, tools));
      if (grid) renderCatalog(tools);
      if (featuredGrid) renderFeatured(tools);
      window.dispatchEvent(
        new CustomEvent("neighborcraft:tools-ready", { detail: { tools } }),
      );
    } catch (error) {
      console.error("Не вдалося оновити каталог NeighborCraft.", error);
    }
  };
  window.addEventListener("neighborcraft:store-updated", refreshTools);
  window.addEventListener("storage", (event) => {
    if (event.key === "neighborCraftUserTools") refreshTools();
  });

  for (const form of bookingForms) {
    form.addEventListener("input", () => updateBookingSummary(form, window.neighborCraftTools ?? []));
    form.addEventListener("change", () => updateBookingSummary(form, window.neighborCraftTools ?? []));
    form.addEventListener("tools:ready", () => updateBookingSummary(form, window.neighborCraftTools ?? []));
  }

  for (const form of quickBookingForms) {
    const select = form.querySelector("[data-tool-select]");
    const error = form.querySelector("[data-quick-booking-error]");
    if (
      !(select instanceof HTMLSelectElement) ||
      !(error instanceof HTMLParagraphElement)
    ) {
      continue;
    }

    select.addEventListener("change", () => {
      error.textContent = "";
      error.classList.add("hidden");
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const selectedTool = (window.neighborCraftTools ?? []).find(
        (tool) => tool.id === select.value,
      );
      if (!selectedTool) {
        error.textContent = "Оберіть інструмент із каталогу.";
        error.classList.remove("hidden");
        select.focus();
        return;
      }

      try {
        const current = JSON.parse(localStorage.getItem("neighborCraftState") || "{}");
        current.toolId = selectedTool.id;
        current.toolName = selectedTool.name;
        current.pricePerDay = selectedTool.pricePerDay;
        current.deposit = selectedTool.deposit;
        localStorage.setItem("neighborCraftState", JSON.stringify(current));
      } catch (error) {
        console.error("Не вдалося зберегти вибір інструмента.", error);
      }
      window.location.assign(
        `booking.html?itemId=${encodeURIComponent(selectedTool.id)}`,
      );
    });
  }

  for (const control of [
    searchInput,
    categoryFilter,
    districtFilter,
    sortSelect,
  ]) {
    control?.addEventListener("input", updateCatalog);
    control?.addEventListener("change", updateCatalog);
  }

  function populateCategoryTags(tools) {
    if (!categoryTags) return;
    const categories = [
      { label: "Перфоратори", query: "перфоратор" },
      { label: "Лазерні нівеліри", query: "нівелір" },
      { label: "Мийки високого тиску", query: "мийка" },
      { label: "Дрилі", query: "дриль" },
    ].filter(({ query }) =>
      tools.some((tool) =>
        `${tool.name} ${tool.categoryLabel}`
          .toLocaleLowerCase("uk")
          .includes(query),
      ),
    );
    categoryTags.replaceChildren(
      ...categories.map(({ label, query }) => {
        const link = document.createElement("a");
        link.href = `catalog.html?q=${encodeURIComponent(query)}`;
        link.className =
          "inline-flex min-h-[44px] items-center rounded-full border border-[#D1D5DB] px-4 py-2 text-sm font-semibold transition-colors hover:border-[#00E676] hover:bg-[#D9FBE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121212]";
        link.textContent = label;
        return link;
      }),
    );
  }

  function populateToolSelects(tools) {
    for (const select of toolSelects) {
      if (!(select instanceof HTMLSelectElement)) continue;
      const params = new URLSearchParams(window.location.search);
      const requestedId =
        params.get("itemId") ||
        (params.get("tool") !== "rent-calc" &&
        params.get("tool") !== "quiz" &&
        params.get("tool") !== "buy-vs-rent" &&
        params.get("tool") !== "repair-estimate" &&
        params.get("tool") !== "owner-income"
          ? params.get("tool")
          : null);
      const currentValue = select.value || requestedId || "";
      select.replaceChildren(new Option("Оберіть інструмент", ""));
      for (const tool of tools) {
        const option = new Option(tool.name, tool.id);
        select.add(option);
      }
      if (tools.some((tool) => tool.id === currentValue)) {
        select.value = currentValue;
      }
      select.dispatchEvent(new Event("tools:ready", { bubbles: true }));
    }
  }

  function updateBookingSummary(form, tools) {
    const summary = form.querySelector("[data-booking-price-summary]");
    const selectedTool = form.querySelector("[data-tool-select]");
    const fromInput = form.querySelector("[data-date-from]");
    const toInput = form.querySelector("[data-date-to]");
    if (
      !(summary instanceof HTMLElement) ||
      !(selectedTool instanceof HTMLSelectElement) ||
      !(fromInput instanceof HTMLInputElement) ||
      !(toInput instanceof HTMLInputElement)
    ) {
      return;
    }

    const tool = tools.find((item) => item.id === selectedTool.value);
    if (!tool || !fromInput.value || !toInput.value) {
      summary.textContent = "Оберіть інструмент і дати для попереднього підсумку.";
      return;
    }
    const start = Date.parse(`${fromInput.value}T00:00:00Z`);
    const end = Date.parse(`${toInput.value}T00:00:00Z`);
    const days = Math.round((end - start) / 86400000);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      summary.textContent = "Оберіть коректний термін від 1 до 30 діб.";
      return;
    }
    if (tool.pricePerDay === null) {
      summary.textContent = `Ціна інструмента «${tool.name}» уточнюється власником.`;
      return;
    }
    const total = tool.pricePerDay * days;
    summary.textContent = `Попередньо: ${new Intl.NumberFormat("uk-UA").format(total)} ₴ за ${days} діб.`;
  }

  function renderFeatured(tools) {
    featuredGrid.replaceChildren(
      ...tools.slice(0, 6).map((tool) => createToolCard(tool, true)),
    );
  }

  function renderCatalog(tools) {
    if (categoryFilter instanceof HTMLSelectElement) {
      const currentCategory = categoryFilter.value;
      categoryFilter.replaceChildren(new Option("Усі категорії", ""));
      const categories = [...new Map(
        tools.map((tool) => [tool.category, tool.categoryLabel]),
      )];
      for (const [value, label] of categories) {
        categoryFilter.add(new Option(label, value));
      }
      if (categories.some(([value]) => value === currentCategory)) {
        categoryFilter.value = currentCategory;
      }
    }

    const params = new URLSearchParams(window.location.search);
    if (searchInput instanceof HTMLInputElement && !searchInput.value) {
      searchInput.value = params.get("q") || "";
    }
    const requestedCategory = params.get("category");
    if (
      requestedCategory &&
      categoryFilter instanceof HTMLSelectElement &&
      [...categoryFilter.options].some(
        (option) => option.value === requestedCategory,
      )
    ) {
      categoryFilter.value = requestedCategory;
    }
    updateCatalog();
  }

  function escapeMapText(value) {
    return String(value ?? "").replace(/[&<>"]/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
    })[character]);
  }

  function initializeMeetupMap(tools) {
    if (!(mapElement instanceof HTMLElement) || typeof window.L === "undefined") return;
    if (!meetupMap) {
      meetupMap = window.L.map(mapElement, { scrollWheelZoom: false }).setView([49.8397, 24.0297], 12);
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(meetupMap);
      meetupMarkers = window.L.layerGroup().addTo(meetupMap);
    }

    meetupMarkers.clearLayers();
    const districtId = districtFilter instanceof HTMLSelectElement ? districtFilter.value : "";
    const visibleTools = districtId
      ? tools.filter((tool) => tool.district === districtId)
      : tools;

    if (districtId && SAFE_MEETUP_DISTRICTS[districtId]) {
      const district = SAFE_MEETUP_DISTRICTS[districtId];
      meetupMap.flyTo([district.center.lat, district.center.lng], 13, { duration: 0.7 });
      district.spots.forEach((spot) => {
        window.L.circleMarker([spot.lat, spot.lng], {
          radius: 6,
          color: "#176B3A",
          fillColor: "#00E676",
          fillOpacity: 0.9,
          weight: 2,
        }).bindTooltip(`🛡️ ${escapeMapText(spot.name)}`).addTo(meetupMarkers);
      });
    } else {
      meetupMap.flyTo([49.8397, 24.0297], 12, { duration: 0.7 });
    }

    visibleTools.forEach((tool) => {
      if (!Number.isFinite(tool.lat) || !Number.isFinite(tool.lng)) return;
      const districtLabel = tool.districtLabel || SAFE_MEETUP_DISTRICTS[tool.district]?.label || "Львів";
      const popup = `<strong>${escapeMapText(tool.name)}</strong><br>${escapeMapText(tool.pricePerDay)} ₴ / доба<br>${escapeMapText(districtLabel)}<br>🛡️ Безпечна точка: ${escapeMapText(tool.meetupSpotName)}`;
      window.L.marker([tool.lat, tool.lng]).bindPopup(popup).addTo(meetupMarkers);
    });
  }

  function updateCatalog() {
    if (!grid) return;
    const tools = window.neighborCraftTools ?? [];
    if (!tools.length) return;
    const query =
      searchInput instanceof HTMLInputElement
        ? searchInput.value.trim().toLocaleLowerCase("uk")
        : "";
    const category =
      categoryFilter instanceof HTMLSelectElement
        ? categoryFilter.value
        : "";
    const sort =
      sortSelect instanceof HTMLSelectElement ? sortSelect.value : "popular";
    const popularIds = new Set([
      "bosch-gbh-2-26",
      "dewalt-laser-level",
      "karcher-k5-pressure-washer",
      "makita-cordless-drill",
      "angle-grinder",
      "orbital-sander",
    ]);
    const district =
      districtFilter instanceof HTMLSelectElement ? districtFilter.value : "";

    const filtered = tools
      .filter((tool) => {
        const matchesQuery =
          !query ||
          `${tool.name} ${tool.categoryLabel}`
            .toLocaleLowerCase("uk")
            .includes(query);
        return matchesQuery && (!category || tool.category === category) && (!district || tool.district === district);
      })
      .sort((left, right) => {
        if (sort === "popular") {
          const rankDifference = Number(popularIds.has(right.id)) - Number(popularIds.has(left.id));
          if (rankDifference) return rankDifference;
        }
        if (sort === "price-asc" || sort === "price-desc") {
          const priceDifference = left.pricePerDay - right.pricePerDay;
          return (sort === "price-asc" ? priceDifference : -priceDifference) ||
            left.name.localeCompare(right.name, "uk");
        }
        return left.name.localeCompare(right.name, "uk");
      });

    grid.replaceChildren(...filtered.map((tool) => createToolCard(tool)));
    if (status) {
      status.textContent = filtered.length
        ? `Знайдено інструментів: ${filtered.length}.`
        : "За цими умовами інструментів не знайдено.";
    }
    bindGallery();
    initializeMeetupMap(filtered);
  }

  function createToolCard(tool, isFeatured = false) {
    const card = document.createElement("article");
    card.className =
      "overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm";

    const link = document.createElement("a");
    link.href = `#tool-${encodeURIComponent(tool.id)}`;
    link.dataset.toolDetails = tool.id;
    link.className =
      "product-image-stage block h-56 overflow-hidden border-b border-[#E5E7EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121212]";
    link.setAttribute("aria-label", `Детальніше про ${tool.name}`);

    const image = document.createElement("img");
    image.src = tool.image;
    image.alt = tool.imageAlt;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      image.src = "assets/images/tool-placeholder.svg";
    }, { once: true });
    image.width = 600;
    image.height = 400;
    image.className = "h-full w-full object-contain p-5";
    link.append(image);

    const content = document.createElement("div");
    content.className = "p-5";
    const category = document.createElement("p");
    category.className = "text-sm font-semibold text-[#176B3A]";
    category.textContent = tool.categoryLabel;
    const title = document.createElement(isFeatured ? "h3" : "h2");
    title.className = "mt-2 text-xl font-bold";
    title.textContent = tool.name;
    const popularIds = new Set([
      "bosch-gbh-2-26",
      "dewalt-laser-level",
      "karcher-k5-pressure-washer",
      "makita-cordless-drill",
      "angle-grinder",
      "orbital-sander",
    ]);
    if (popularIds.has(tool.id)) {
      const popularBadge = document.createElement("span");
      popularBadge.className = "ml-2 inline-flex align-middle rounded-full bg-[#D9FBE8] px-2 py-1 text-xs font-bold text-[#176B3A]";
      popularBadge.textContent = "Популярне";
      title.append(document.createTextNode(" "), popularBadge);
    }
    const price = document.createElement("p");
    price.className = "mt-3 font-semibold";
    price.textContent =
      tool.pricePerDay === null
        ? "Ціна уточнюється"
        : `${tool.pricePerDay} ₴ / доба`;
    if (tool.isUserCreated) {
      const badge = document.createElement("span");
      badge.className = "ml-2 inline-flex rounded-full bg-[#D9FBE8] px-2 py-1 text-xs font-bold text-[#176B3A]";
      badge.textContent = "Нове від сусіда";
      title.append(document.createTextNode(" "), badge);
    }
    const safeSpot = document.createElement("p");
    safeSpot.className = "mt-2 rounded-lg bg-[#ECFDF3] px-3 py-2 text-sm font-semibold text-[#176B3A]";
    safeSpot.textContent = `🛡️ Безпечна точка: ${tool.meetupSpotName || "Публічна точка передачі"}`;
    const districtLabel = tool.districtLabel || SAFE_MEETUP_DISTRICTS[tool.district]?.label || "Львів";
    const district = document.createElement("p");
    district.className = "mt-2 text-sm text-[#595959]";
    district.textContent = districtLabel;
    const stock = document.createElement("p");
    stock.className = "mt-1 text-sm text-[#595959]";
    stock.textContent =
      tool.availability === "available"
        ? "Доступний"
        : tool.availability === "unavailable"
          ? "Тимчасово зайнятий"
          : "Наявність уточнюється";
    const booking = document.createElement("a");
    booking.href = `booking.html?itemId=${encodeURIComponent(tool.id)}`;
    booking.className =
      "mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#00E676] px-4 font-bold text-[#121212] hover:bg-[#33EB91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121212]";
    booking.textContent = "Забронювати";

    const rentLink = document.createElement("a");
    rentLink.href = `booking.html?itemId=${encodeURIComponent(tool.id)}`;
    rentLink.className = "mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#176B3A] px-4 font-bold text-[#176B3A] hover:bg-[#D9FBE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121212]";
    rentLink.textContent = "Розрахувати оренду";

    const details = document.createElement("button");
    details.type = "button";
    details.className = "mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#D1D5DB] px-4 font-bold text-[#121212] hover:bg-[#F4F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121212]";
    details.textContent = "Детальніше";
    details.addEventListener("click", () => openToolDetails(tool));
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openToolDetails(tool);
    });
    card.addEventListener("click", (event) => {
      if (!(event.target instanceof Element) || !event.target.closest("a, button")) {
        openToolDetails(tool);
      }
    });

    const saveSelection = (event) => {
      try {
        const current = JSON.parse(localStorage.getItem("neighborCraftState") || "{}");
        current.toolId = tool.id;
        current.toolName = tool.name;
        current.pricePerDay = tool.pricePerDay;
        current.deposit = tool.deposit;
        current.rentalOption = "Стандартна комплектація";
        localStorage.setItem("neighborCraftState", JSON.stringify(current));
      } catch (error) {
        console.error("Не вдалося зберегти вибір інструмента.", error);
      }
    };
    link.addEventListener("click", saveSelection);
    booking.addEventListener("click", saveSelection);
    rentLink.addEventListener("click", saveSelection);

    content.append(category, title, district, safeSpot, price, stock, details, rentLink, booking);
    card.append(link, content);
    return card;
  }

  function openToolDetails(tool) {
    let dialog = document.querySelector("[data-tool-detail-modal]");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.dataset.toolDetailModal = "";
      dialog.className = "tool-detail-modal";
      dialog.setAttribute("aria-labelledby", "tool-detail-title");
      document.body.append(dialog);
    }

    const image = document.createElement("img");
    image.src = tool.image;
    image.alt = tool.imageAlt;
    image.className = "tool-detail-image";
    image.width = 600;
    image.height = 400;
    const body = document.createElement("div");
    body.className = "tool-detail-body";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "tool-detail-close";
    close.textContent = "Закрити";
    close.setAttribute("aria-label", "Закрити картку інструмента");
    close.addEventListener("click", () => dialog.close());
    const heading = document.createElement("h2");
    heading.id = "tool-detail-title";
    heading.textContent = tool.name;
    const price = document.createElement("p");
    price.className = "tool-detail-price";
    price.textContent = `${tool.pricePerDay} ₴ / доба · застава ${tool.deposit} ₴`;
    const description = document.createElement("section");
    description.innerHTML = `<h3>Для чого підходить</h3><p></p>`;
    description.querySelector("p").textContent = tool.description;
    const howToUse = document.createElement("section");
    howToUse.innerHTML = `<h3>Як користуватися</h3><p></p>`;
    howToUse.querySelector("p").textContent = tool.howToUse;
    const pickupLocation = document.createElement("section");
    pickupLocation.innerHTML = `<h3>Де забрати</h3><p></p>`;
    pickupLocation.querySelector("p").textContent = `🛡️ Безпечна точка: ${tool.meetupSpotName || tool.pickupLocation}`;
    const districtText = document.createElement("p");
    districtText.className = "tool-detail-district";
    districtText.textContent = tool.districtLabel || SAFE_MEETUP_DISTRICTS[tool.district]?.label || "Львів";
    pickupLocation.append(districtText);
    const booking = document.createElement("a");
    booking.href = `booking.html?itemId=${encodeURIComponent(tool.id)}`;
    booking.className = "tool-detail-booking";
    booking.textContent = "Перейти до розрахунку та бронювання";
    body.append(close, heading, price, description, howToUse, pickupLocation, booking);
    dialog.replaceChildren(image, body);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    }, { once: true });
    if (!dialog.open) dialog.showModal();
  }

  function bindGallery() {
    galleryError?.classList.add("hidden");
    if (galleryError) galleryError.textContent = "";
  }

  if (grid) {
    searchInput?.addEventListener("input", updateCatalog);
  }

  return ready;
}

init(document);
