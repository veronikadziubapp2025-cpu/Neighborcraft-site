import { validateSelect, validateDateRange } from "./validation.js";

const toISO = (date) => date.toISOString().slice(0, 10);

export function init(root) {
  const form = root.querySelector("[data-calendar-form]");
  const blocked = root.querySelector("[data-calendar-blocked]");
  const warning = root.querySelector("[data-calendar-warning]");
  const booking = root.querySelector("[data-calendar-booking]");
  if (!(form instanceof HTMLFormElement) || !(blocked instanceof HTMLElement) || !(warning instanceof HTMLElement) || !(booking instanceof HTMLElement)) return;
  const select = form.querySelector("[data-calendar-tool]");
  const from = form.querySelector("[data-calendar-from]");
  const to = form.querySelector("[data-calendar-to]");
  if (!(select instanceof HTMLSelectElement) || !(from instanceof HTMLInputElement) || !(to instanceof HTMLInputElement)) return;

  for (const tool of window.neighborCraftTools ?? []) select.add(new Option(tool.name, tool.id));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const min = toISO(today);
  from.min = min;
  to.min = min;

  function datesForTool() {
    const seed = [...select.value].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const offsets = [2 + (seed % 3), 9 + (seed % 4), 17 + (seed % 5)];
    return offsets.map((offset) => {
      const date = new Date(today);
      date.setDate(date.getDate() + offset);
      return toISO(date);
    });
  }

  function renderBlocked() {
    if (!select.value) {
      blocked.textContent = "Оберіть інструмент, щоб переглянути зайняті дати.";
      return;
    }
    const dates = datesForTool();
    blocked.textContent = `Зайняті дати: ${dates.map((date) => new Date(`${date}T00:00:00`).toLocaleDateString("uk-UA")).join("; ")}.`;
  }

  function update() {
    const toolError = form.querySelector(`[data-validation-error-for="${select.id}"]`);
    const toolValidation = validateSelect(select, toolError, "інструмент");
    const range = validateDateRange(
      from,
      to,
      form.querySelector(`[data-validation-error-for="${from.id}"]`),
      form.querySelector(`[data-validation-error-for="${to.id}"]`),
    );
    booking.hidden = true;
    warning.textContent = "";
    warning.classList.remove("is-visible");

    if (!toolValidation.valid || !range.valid) return;
    const blockedDates = datesForTool();
    let overlap = false;
    const start = new Date(`${range.from}T00:00:00`);
    const end = new Date(`${range.to}T00:00:00`);
    for (const date of blockedDates) {
      const busy = new Date(`${date}T00:00:00`);
      if (busy >= start && busy <= end) overlap = true;
    }
    if (overlap) {
      warning.textContent = "Обраний діапазон перетинається із зайнятими датами. Оберіть інші дати.";
      warning.classList.add("is-visible");
      return;
    }

    const days = Math.round((end - start) / 86400000) + 1;
    if (days < 1) return;
    const tool = (window.neighborCraftTools ?? []).find((item) => item.id === select.value);
    booking.hidden = false;
    booking.innerHTML = `Вільно: <strong>${days} ${days === 1 ? "доба" : "діб"}</strong> з ${start.toLocaleDateString("uk-UA")} до ${end.toLocaleDateString("uk-UA")}.`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hub-primary-button";
    button.textContent = "Розрахувати вартість на ці дати";
    button.addEventListener("click", () => {
      try {
        const state = JSON.parse(localStorage.getItem("neighborCraftState") || "{}");
        state.toolId = tool.id;
        state.toolName = tool.name;
        state.rentDays = days;
        state.rentFrom = range.from;
        state.rentTo = range.to;
        localStorage.setItem("neighborCraftState", JSON.stringify(state));
      } catch (error) { console.error("Не вдалося зберегти дати оренди.", error); }
      window.location.assign(`booking.html?itemId=${encodeURIComponent(tool.id)}&days=${days}&from=${range.from}&to=${range.to}#booking-section`);
    });
    booking.append(document.createElement("br"), button);
  }

  select.addEventListener("change", () => { renderBlocked(); update(); });
  from.addEventListener("change", update);
  to.addEventListener("change", update);
  renderBlocked();
}
