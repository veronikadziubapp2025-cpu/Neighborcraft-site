export function init(root) {
  const form = root.querySelector("[data-booking-form]");
  if (!(form instanceof HTMLFormElement)) return;

  const fromInput = form.querySelector("[data-date-from]");
  const toInput = form.querySelector("[data-date-to]");
  const toolSelect = form.querySelector("[data-tool-select]");
  const toolError = form.querySelector("[data-tool-error]");
  const fromError = form.querySelector("[data-date-from-error]");
  const toError = form.querySelector("[data-date-to-error]");

  if (
    !(fromInput instanceof HTMLInputElement) ||
    !(toInput instanceof HTMLInputElement) ||
    !(toolSelect instanceof HTMLSelectElement) ||
    !(toolError instanceof HTMLParagraphElement) ||
    !(fromError instanceof HTMLParagraphElement) ||
    !(toError instanceof HTMLParagraphElement)
  ) {
    return;
  }

  const utils = window.NeighborCraftUtils;
  if (!utils) return;
  const { getTodayValue, addDays } = utils;

  function setFieldState(input, error, message) {
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (message) {
      input.removeAttribute("data-valid");
      error.textContent = message;
      error.classList.remove("hidden");
      return;
    }

    input.setAttribute("data-valid", "true");
    error.textContent = "";
    error.classList.add("hidden");
  }

  function validateDates() {
    const today = getTodayValue();
    fromInput.min = today;
    toInput.min = fromInput.value ? addDays(fromInput.value, 1) : "";

    let fromMessage = "";
    let toMessage = "";
    if (!fromInput.value) {
      fromMessage = "Оберіть дату отримання.";
    } else if (fromInput.value < today) {
      fromMessage = "Дата отримання не може бути раніше за сьогодні.";
    }

    if (!toInput.value) {
      toMessage = "Оберіть дату повернення.";
    } else if (!fromInput.value) {
      toMessage = "Спочатку оберіть дату отримання.";
    } else if (toInput.value <= fromInput.value) {
      toMessage = "Повернення має бути щонайменше через 1 добу.";
    } else {
      const start = Date.parse(`${fromInput.value}T00:00:00Z`);
      const end = Date.parse(`${toInput.value}T00:00:00Z`);
      const days = Math.round((end - start) / 86400000);
      if (days > 30) {
        toMessage = "Термін оренди не може перевищувати 30 діб.";
      }
    }

    setFieldState(fromInput, fromError, fromMessage);
    setFieldState(toInput, toError, toMessage);
    return {
      valid: !fromMessage && !toMessage,
      firstInvalidField: fromMessage ? fromInput : toMessage ? toInput : null,
    };
  }

  function validateSelection() {
    const valid = toolSelect.value !== "";
    toolSelect.setAttribute("aria-invalid", String(!valid));
    toolError.textContent = valid ? "" : "Оберіть інструмент.";
    toolError.classList.toggle("hidden", valid);
    return { valid, firstInvalidField: valid ? null : toolSelect };
  }

  function updateMinimumDates() {
    fromInput.min = getTodayValue();
    toInput.min = fromInput.value ? addDays(fromInput.value, 1) : "";
  }

  function handleDateChange() {
    updateMinimumDates();
    if (
      fromInput.getAttribute("aria-invalid") === "true" ||
      toInput.getAttribute("aria-invalid") === "true" ||
      fromInput.hasAttribute("data-valid") ||
      toInput.hasAttribute("data-valid")
    ) {
      validateDates();
    }
  }

  fromInput.addEventListener("change", handleDateChange);
  toInput.addEventListener("change", handleDateChange);
  toolSelect.addEventListener("change", () => validateSelection());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const dates = validateDates();
    const selection = validateSelection();
    if (!dates.valid) {
      dates.firstInvalidField?.focus();
      return;
    }
    if (!selection.valid) {
      selection.firstInvalidField?.focus();
      return;
    }

    if (form.dataset.bookingDestination === "contacts") {
      const start = Date.parse(`${fromInput.value}T00:00:00`);
      const end = Date.parse(`${toInput.value}T00:00:00`);
      const days = Math.round((end - start) / 86400000);
      const params = new URLSearchParams({
        itemId: toolSelect.value,
        days: String(days),
        from: fromInput.value,
        to: toInput.value,
      });
      window.location.assign(`booking.html?${params.toString()}`);
      return;
    }

    const feedback = root.querySelector("#feedback");
    feedback?.scrollIntoView({ behavior: "smooth", block: "start" });
    root.querySelector("#booking-mode-tab")?.focus({ preventScroll: true });
  });

  root.addEventListener("neighborcraft:reset", () => {
    for (const [input, error] of [
      [fromInput, fromError],
      [toInput, toError],
    ]) {
      input.setAttribute("aria-invalid", "false");
      input.removeAttribute("data-valid");
      error.textContent = "";
      error.classList.add("hidden");
    }
    toolSelect.setAttribute("aria-invalid", "false");
    toolError.textContent = "";
    toolError.classList.add("hidden");
    updateMinimumDates();
  });

  updateMinimumDates();
  window.validateBookingDates = validateDates;
  window.validateBookingSelection = validateSelection;
}

init(document);
