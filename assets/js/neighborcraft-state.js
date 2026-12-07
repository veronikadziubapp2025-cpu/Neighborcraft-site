export async function init(root) {
  const bookingForm = root.querySelector(
    '[data-booking-form][data-booking-destination="feedback"]',
  );
  const feedbackForm = root.querySelector("[data-feedback-form]");
  if (
    !(bookingForm instanceof HTMLFormElement) ||
    !(feedbackForm instanceof HTMLFormElement)
  ) {
    return;
  }

  const fromInput = bookingForm.querySelector("[data-date-from]");
  const toInput = bookingForm.querySelector("[data-date-to]");
  const toolSelect = bookingForm.querySelector("[data-tool-select]");
  const bookingSummary = root.querySelector("[data-booking-summary]");
  const summaryPrompt = root.querySelector("[data-booking-prompt]");
  const promptReturn = root.querySelector("[data-booking-return]");
  const bookingTab = root.querySelector('[data-mode-tab="booking"]');
  const questionTab = root.querySelector('[data-mode-tab="question"]');
  const messageInput = feedbackForm.querySelector('[name="message"]');
  const nameInput = feedbackForm.querySelector('[name="name"]');
  const phoneInput = feedbackForm.querySelector('[name="phone"]');
  const emailInput = feedbackForm.querySelector('[name="email"]');
  const consentInput = feedbackForm.querySelector('[name="consent"]');
  const submitButton = feedbackForm.querySelector('button[type="submit"]');
  const bookingPreview = root.querySelector("[data-booking-tool-preview]");
  const summaryFields = {
    dates: root.querySelector("[data-summary-dates]"),
    days: root.querySelector("[data-summary-days]"),
    tool: root.querySelector("[data-summary-tool]"),
    delivery: root.querySelector("[data-summary-delivery]"),
    insurance: root.querySelector("[data-summary-insurance]"),
    total: root.querySelector("[data-summary-total]"),
    price: root.querySelector("[data-booking-price-summary]"),
  };

  if (
    !(fromInput instanceof HTMLInputElement) ||
    !(toInput instanceof HTMLInputElement) ||
    !(toolSelect instanceof HTMLSelectElement) ||
    !(bookingSummary instanceof HTMLElement) ||
    !(summaryPrompt instanceof HTMLElement) ||
    !(promptReturn instanceof HTMLButtonElement) ||
    !(bookingTab instanceof HTMLButtonElement) ||
    !(questionTab instanceof HTMLButtonElement) ||
    !(messageInput instanceof HTMLTextAreaElement) ||
    !(nameInput instanceof HTMLInputElement) ||
    !(phoneInput instanceof HTMLInputElement) ||
    !(emailInput instanceof HTMLInputElement) ||
    !(consentInput instanceof HTMLInputElement) ||
    !(submitButton instanceof HTMLButtonElement) ||
    Object.values(summaryFields).some(
      (field) => !(field instanceof HTMLElement),
    )
  ) {
    return;
  }

  const storageKey = "neighborCraftState";
  const utils = window.NeighborCraftUtils;
  if (!utils) return;

  const state = {
    dateFrom: "",
    dateTo: "",
    toolId: "",
    toolName: "",
    pricePerDay: null,
    deposit: null,
    rentalOption: "",
    rentDays: null,
    rentFrom: "",
    rentTo: "",
    totalPrice: null,
    rentalEstimate: null,
    name: "",
    phone: "+380 ",
    email: "",
    comment: "",
    consent: false,
    mode: "booking",
  };

  function readStoredState() {
    let storedValue;
    try {
      storedValue = window.localStorage.getItem(storageKey);
    } catch (error) {
      console.error("Не вдалося прочитати стан NeighborCraft із localStorage.", error);
      return;
    }
    if (!storedValue) return;

    try {
      const saved = JSON.parse(storedValue);
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
        throw new TypeError("Збережений стан має бути об'єктом.");
      }

      state.dateFrom = typeof saved.dateFrom === "string" ? saved.dateFrom : "";
      state.dateTo = typeof saved.dateTo === "string" ? saved.dateTo : "";
      state.toolId = typeof saved.toolId === "string" ? saved.toolId : "";
      state.toolName = typeof saved.toolName === "string" ? saved.toolName : "";
      state.pricePerDay = Number.isFinite(saved.pricePerDay) ? saved.pricePerDay : null;
      state.deposit = Number.isFinite(saved.deposit) ? saved.deposit : null;
      state.rentalOption = typeof saved.rentalOption === "string" ? saved.rentalOption : "";
      state.rentDays = Number.isInteger(saved.rentDays) ? saved.rentDays : null;
      state.rentFrom = typeof saved.rentFrom === "string" ? saved.rentFrom : "";
      state.rentTo = typeof saved.rentTo === "string" ? saved.rentTo : "";
      state.rentalEstimate =
        saved.rentalEstimate &&
        typeof saved.rentalEstimate === "object" &&
        typeof saved.rentalEstimate.toolId === "string" &&
        Number.isFinite(saved.rentalEstimate.total)
          ? saved.rentalEstimate
          : null;
      state.name = typeof saved.name === "string" ? saved.name : "";
      state.phone =
        typeof saved.phone === "string" && saved.phone
          ? saved.phone
          : "+380 ";
      state.email = typeof saved.email === "string" ? saved.email : "";
      state.comment = typeof saved.comment === "string" ? saved.comment : "";
      state.consent = saved.consent === true;
      state.mode = saved.mode === "question" ? "question" : "booking";
    } catch (error) {
      console.error("Збережений стан NeighborCraft пошкоджений.", error);
      try {
        window.localStorage.removeItem(storageKey);
      } catch (removeError) {
        console.error(
          "Не вдалося видалити пошкоджений стан NeighborCraft.",
          removeError,
        );
      }
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      console.error("Не вдалося зберегти стан NeighborCraft у localStorage.", error);
    }
  }

  function dateDifference(from, to) {
    if (!from || !to) return null;
    const start = Date.parse(`${from}T00:00:00Z`);
    const end = Date.parse(`${to}T00:00:00Z`);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    return Math.round((end - start) / 86400000);
  }

  function readFormState() {
    state.dateFrom = fromInput.value;
    state.dateTo = toInput.value;
    state.toolId = toolSelect.value;
    const chosenTool = (window.neighborCraftTools ?? []).find((tool) => tool.id === state.toolId);
    state.toolName = chosenTool?.name ?? state.toolName;
    state.pricePerDay = chosenTool?.pricePerDay ?? null;
    state.deposit = chosenTool?.deposit ?? null;
    state.name = nameInput.value;
    state.phone = phoneInput.value;
    state.email = emailInput.value;
    state.comment = messageInput.value;
    state.consent = consentInput.checked;
    state.mode = bookingTab.getAttribute("aria-selected") === "true"
      ? "booking"
      : "question";
  }

  function renderSummary() {
    const days = dateDifference(state.dateFrom, state.dateTo);
    const validDateRange =
      days !== null &&
      days >= 1 &&
      days <= 30 &&
      state.dateFrom >= utils.getTodayValue() &&
      state.dateTo >= state.dateFrom;
    const selectedTool = (window.neighborCraftTools ?? []).find(
      (tool) => tool.id === state.toolId,
    );
    state.toolName = state.rentalEstimate?.toolName || selectedTool?.name || state.toolName;
    if (bookingPreview instanceof HTMLImageElement) {
      bookingPreview.src = selectedTool?.image ?? "assets/images/tool-placeholder.svg";
      bookingPreview.alt = selectedTool?.imageAlt ?? "Попередній перегляд обраного інструмента";
      bookingPreview.onerror = () => { bookingPreview.onerror = null; bookingPreview.src = "assets/images/tool-placeholder.svg"; };
    }
    state.pricePerDay = selectedTool?.pricePerDay ?? state.pricePerDay;
    state.deposit = state.rentalEstimate?.deposit ?? selectedTool?.deposit ?? state.deposit;
    state.rentalOption = state.rentalEstimate?.option ?? state.rentalOption;
    state.rentDays = state.rentalEstimate?.days ?? state.rentDays;
    state.totalPrice = state.rentalEstimate?.total ?? (
      selectedTool?.pricePerDay !== null &&
      selectedTool?.pricePerDay !== undefined &&
      validDateRange
        ? selectedTool.pricePerDay * days
        : null
    );

    summaryFields.dates.textContent = validDateRange
      ? `${utils.formatDate(state.dateFrom)} — ${utils.formatDate(state.dateTo)}`
      : "Не обрано";
    summaryFields.days.textContent = validDateRange
      ? `${days} ${getDayWord(days)}`
      : "Не обрано";
    summaryFields.tool.textContent = state.toolName || "Не обрано";
    summaryFields.delivery.textContent = state.rentalEstimate
      ? (state.rentalEstimate.delivery ? "Доставка: 150 ₴" : "Самопередача")
      : "Потрібно узгодити";
    summaryFields.insurance.textContent = state.rentalEstimate
      ? (state.rentalEstimate.insurance
          ? `Страхування: ${utils.formatPrice(state.rentalEstimate.insurance)}`
          : "Без страхування")
      : "Не розраховується";
    summaryFields.total.textContent =
      state.totalPrice === null ? "Уточнюється" : utils.formatPrice(state.totalPrice);

    const hasBookingDetails = validDateRange && Boolean(selectedTool);
    const validBooking = hasBookingDetails && state.mode === "booking";
    bookingSummary.classList.toggle("hidden", !validBooking);
    summaryPrompt.classList.toggle(
      "hidden",
      state.mode !== "booking" || hasBookingDetails,
    );
    summaryFields.price.textContent =
      state.mode !== "booking"
        ? "Оберіть інструмент і коректний термін оренди."
        : !selectedTool
          ? "Оберіть інструмент для перегляду ціни."
          : selectedTool.pricePerDay === null
            ? "Ціна цього інструмента не підтверджена. Узгодьте її з власником."
            : !validDateRange
              ? `Ціна: ${utils.formatPrice(selectedTool.pricePerDay)} / доба. Оберіть дати для підсумку.`
              : state.totalPrice === null
                ? "Ціна цього інструмента не підтверджена. Узгодьте її з власником."
                : `Попередньо: ${utils.formatPrice(state.totalPrice)} за ${days} ${getDayWord(days)}.`;
  }

  function getDayWord(days) {
    const lastTwoDigits = days % 100;
    const lastDigit = days % 10;
    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return "діб";
    if (lastDigit === 1) return "добу";
    if (lastDigit >= 2 && lastDigit <= 4) return "доби";
    return "діб";
  }

  function setMode(mode, persist = true) {
    state.mode = mode;
    const isBooking = mode === "booking";
    bookingTab.setAttribute("aria-selected", String(isBooking));
    bookingTab.tabIndex = isBooking ? 0 : -1;
    questionTab.setAttribute("aria-selected", String(!isBooking));
    questionTab.tabIndex = isBooking ? -1 : 0;
    bookingTab.classList.toggle("bg-white", isBooking);
    bookingTab.classList.toggle("shadow-sm", isBooking);
    bookingTab.classList.toggle("text-[#121212]", isBooking);
    bookingTab.classList.toggle("text-[#595959]", !isBooking);
    questionTab.classList.toggle("bg-white", !isBooking);
    questionTab.classList.toggle("shadow-sm", !isBooking);
    questionTab.classList.toggle("text-[#121212]", !isBooking);
    questionTab.classList.toggle("text-[#595959]", isBooking);
    messageInput.required = !isBooking;
    const requiredMark = root.querySelector("[data-message-required]");
    const optionalMark = root.querySelector("[data-message-optional]");
    requiredMark?.classList.toggle("hidden", isBooking);
    optionalMark?.classList.toggle("hidden", !isBooking);
    submitButton.textContent = isBooking
      ? "Підтвердити бронювання"
      : "Надіслати повідомлення";
    if (messageInput.getAttribute("aria-invalid") === "true") {
      window.validateFeedbackMessage?.();
    }
    renderSummary();
    if (persist) saveState();
  }

  function restoreFormValues() {
    const params = new URLSearchParams(window.location.search);
    state.dateFrom = params.get("dateFrom") || params.get("from") || state.rentFrom || state.dateFrom;
    state.dateTo = params.get("dateTo") || params.get("to") || state.rentTo || state.dateTo;
    state.toolId = params.get("tool") || state.toolId;
    const rentalDays = Number(params.get("days"));
    if (Number.isInteger(rentalDays) && rentalDays > 0) state.rentDays = rentalDays;
    fromInput.value = state.dateFrom;
    toInput.value = state.dateTo;
    toolSelect.value = state.toolId;
    nameInput.value = state.name;
    phoneInput.value = state.phone;
    emailInput.value = state.email;
    messageInput.value = state.comment;
    consentInput.checked = state.consent;
    toInput.min = fromInput.value ? utils.addDays(fromInput.value, 1) : "";
    setMode(state.mode, false);
    readFormState();
    renderSummary();
  }

  function handleChange() {
    readFormState();
    renderSummary();
    saveState();
  }

  for (const input of bookingForm.querySelectorAll("input, select")) {
    input.addEventListener("change", handleChange);
    input.addEventListener("input", handleChange);
  }

  window.addEventListener("neighborcraft:rental-handoff", (event) => {
    const estimate = event.detail;
    if (!estimate || typeof estimate !== "object") return;
    state.rentalEstimate = estimate;
    state.toolId = estimate.toolId || state.toolId;
    state.toolName = estimate.toolName || state.toolName;
    state.pricePerDay = Number.isFinite(estimate.pricePerDay) ? estimate.pricePerDay : state.pricePerDay;
    state.deposit = Number.isFinite(estimate.deposit) ? estimate.deposit : state.deposit;
    state.rentalOption = estimate.option || state.rentalOption;
    state.rentDays = Number.isInteger(estimate.days) ? estimate.days : state.rentDays;
    state.totalPrice = Number.isFinite(estimate.total) ? estimate.total : state.totalPrice;
    toolSelect.value = state.toolId;
    saveState();
    renderSummary();
  });
  for (const input of feedbackForm.querySelectorAll("input, textarea")) {
    input.addEventListener("input", () => {
      readFormState();
      saveState();
    });
    input.addEventListener("change", handleChange);
  }

  bookingTab.addEventListener("click", () => setMode("booking"));
  questionTab.addEventListener("click", () => setMode("question"));
  for (const [tab, mode] of [
    [bookingTab, "booking"],
    [questionTab, "question"],
  ]) {
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const nextMode =
        event.key === "Home"
          ? "booking"
          : event.key === "End"
            ? "question"
            : mode === "booking"
              ? "question"
              : "booking";
      setMode(nextMode);
      (nextMode === "booking" ? bookingTab : questionTab).focus();
    });
  }

  promptReturn.addEventListener("click", () => {
    bookingForm.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    fromInput.focus({ preventScroll: true });
  });

  window.neighborCraftState = state;
  window.resetNeighborCraftState = () => {
    bookingForm.reset();
    feedbackForm.reset();
    Object.assign(state, {
      dateFrom: "",
      dateTo: "",
      toolId: "",
      toolName: "",
      totalPrice: null,
      pricePerDay: null,
      deposit: null,
      rentalOption: "",
      rentDays: null,
      rentFrom: "",
      rentTo: "",
      rentalEstimate: null,
      name: "",
      phone: "+380 ",
      email: "",
      comment: "",
      consent: false,
      mode: "booking",
    });
    try {
      window.localStorage.removeItem(storageKey);
    } catch (error) {
      console.error("Не вдалося видалити стан NeighborCraft із localStorage.", error);
    }
    fromInput.value = "";
    toInput.value = "";
    toolSelect.value = "";
    toInput.min = "";
    phoneInput.value = "+380 ";
    setMode("booking", false);
    root.dispatchEvent(new Event("neighborcraft:reset"));
    renderSummary();
  };

  readStoredState();
  if (window.neighborCraftToolsReady) {
    await window.neighborCraftToolsReady;
  }
  restoreFormValues();
  const handoff = root.querySelector("[data-rental-handoff]");
  if (handoff instanceof HTMLElement && state.rentalEstimate) {
    const title = document.createElement("h2");
    title.className = "font-bold text-[#176B3A]";
    title.textContent = "Розрахунок передано до оформлення";
    const detail = document.createElement("p");
    detail.className = "mt-2 text-sm";
    const optionText = state.rentalEstimate.option ? ` · ${state.rentalEstimate.option}` : "";
    detail.textContent = `${state.rentalEstimate.toolName}${optionText} · ${state.rentalEstimate.days} діб · орієнтовно ${utils.formatPrice(state.rentalEstimate.total)}. Застава ${utils.formatPrice(state.rentalEstimate.deposit)} повертається за погодженими умовами.`;
    handoff.replaceChildren(title, detail);
    handoff.classList.remove("hidden");
  }
}

init(document);
