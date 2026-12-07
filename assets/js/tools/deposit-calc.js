import { bindInputValidation, validatePositiveNumber, validateSelect } from "./validation.js";

const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;

export function init(root) {
  const form = root.querySelector("[data-deposit-form]");
  const result = root.querySelector("[data-deposit-result]");
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;
  const select = form.querySelector("[data-deposit-tool]");
  const depositInput = form.querySelector("[data-deposit-amount]");
  const overdue = form.querySelector("[data-deposit-overdue]");
  const state = form.querySelector("[data-deposit-state]");
  if (!(select instanceof HTMLSelectElement) || !(depositInput instanceof HTMLInputElement) || !(overdue instanceof HTMLInputElement) || !(state instanceof HTMLSelectElement)) return;

  for (const tool of window.neighborCraftTools ?? []) select.add(new Option(tool.name, tool.id));

  function update() {
    const toolValidation = validateSelect(select, form.querySelector(`[data-validation-error-for="${select.id}"]`), "інструмент");
    const depositValidation = validatePositiveNumber(depositInput, form.querySelector(`[data-validation-error-for="${depositInput.id}"]`), { integer: true, label: "Суму застави" });
    const overdueValidation = validatePositiveNumber(overdue, form.querySelector(`[data-validation-error-for="${overdue.id}"]`), { allowZero: true, integer: true, label: "Кількість днів прострочення" });
    if (overdueValidation.valid && overdueValidation.value > 10) {
      const error = form.querySelector(`[data-validation-error-for="${overdue.id}"]`);
      error.textContent = "Допустимий діапазон прострочення: 0–10 днів.";
      error.classList.add("is-visible");
      overdue.setAttribute("aria-invalid", "true");
      overdueValidation.valid = false;
    }
    const stateValidation = validateSelect(state, form.querySelector(`[data-validation-error-for="${state.id}"]`), "стан повернення");

    if (!toolValidation.valid || !depositValidation.valid || !overdueValidation.valid || !stateValidation.valid) {
      result.hidden = true;
      return;
    }

    const deposit = depositValidation.value;
    const overdueFee = Math.min(Math.round(deposit * 0.02 * overdueValidation.value), Math.round(deposit * 0.2));
    const stateRate = state.value === "cleaning" ? 0.15 : state.value === "damage" ? 0.5 : 0;
    const stateFee = Math.round(deposit * stateRate);
    const totalHeld = Math.min(deposit, overdueFee + stateFee);
    const returned = deposit - totalHeld;

    result.hidden = false;
    result.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "Розрахунок повернення застави";
    const overdueText = document.createElement("p");
    overdueText.textContent = `Прострочення ${overdueValidation.value} дн.: утримано ${money(overdueFee)} (до 20% застави, 2% за день).`;
    const stateText = document.createElement("p");
    const stateLabel = state.options[state.selectedIndex].textContent;
    stateText.textContent = `${stateLabel}: утримано ${money(stateFee)} (${stateRate * 100}% застави).`;
    const total = document.createElement("p");
    total.className = "hub-total";
    total.textContent = `Повернути орендарю: ${money(returned)} із ${money(deposit)}.`;
    const note = document.createElement("p");
    note.className = "hub-help";
    note.textContent = `Разом утримано: ${money(totalHeld)}. Остаточне рішення Escrow має підтвердити власник за фотографіями та актом передачі.`;
    result.append(heading, overdueText, stateText, total, note);
  }

  select.addEventListener("change", () => {
    const tool = (window.neighborCraftTools ?? []).find((item) => item.id === select.value);
    if (tool?.deposit != null) depositInput.value = String(tool.deposit);
    update();
  });
  [depositInput, overdue].forEach((input) => bindInputValidation(input, update));
  state.addEventListener("change", update);
}
