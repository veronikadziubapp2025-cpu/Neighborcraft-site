import { bindInputValidation, validatePositiveNumber } from "./validation.js";

const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;
const COMMISSION_RATE = 0.1;

export function init(root) {
  const form = root.querySelector("[data-owner-form]");
  if (!(form instanceof HTMLFormElement)) return;
  const select = form.querySelector("[data-owner-tool]");
  const buyPrice = form.querySelector("[data-owner-buy-price]");
  const rentPrice = form.querySelector("[data-owner-rent-price]");
  const availableDays = form.querySelector("[data-owner-days]");
  const results = form.querySelector("[data-owner-results]");
  if (!(select instanceof HTMLSelectElement) || !(buyPrice instanceof HTMLInputElement) || !(rentPrice instanceof HTMLInputElement) || !(availableDays instanceof HTMLInputElement) || !(results instanceof HTMLElement)) return;

  for (const tool of window.neighborCraftTools ?? []) {
    select.add(new Option(tool.name, tool.id));
  }
  const requestedItem = new URLSearchParams(window.location.search).get("itemId");

  function update() {
    const fields = [
      [buyPrice, "Вартість інструмента"],
      [rentPrice, "Ціну оренди за добу"],
      [availableDays, "Кількість діб"],
    ];
    const validations = fields.map(([input, label]) => {
      const rangeOptions = input === buyPrice
        ? { min: 200, max: 150000, rangeMessage: "Введіть вартість від 200 до 150 000 ₴." }
        : input === rentPrice
          ? { min: 50, max: 5000, rangeMessage: "Введіть ставку за добу від 50 до 5 000 ₴." }
          : { min: 1, max: 30, rangeMessage: "Введіть кількість днів від 1 до 30." };
      return validatePositiveNumber(input, form.querySelector(`[data-validation-error-for="${input.id}"]`), {
        integer: true,
        label,
        ...rangeOptions,
      });
    });
    const daysValid = validations[2].valid;
    const valid = validations.slice(0, 2).every((item) => item.valid) && daysValid;
    results.hidden = !valid;
    if (!valid) return;

    const grossMonthly = validations[1].value * validations[2].value;
    const netMonthly = grossMonthly * (1 - COMMISSION_RATE);
    const years = netMonthly * 12;
    const paybackMonths = netMonthly > 0 ? validations[0].value / netMonthly : Number.POSITIVE_INFINITY;
    results.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "Орієнтовний дохід";
    const detail = document.createElement("p");
    detail.textContent = `Після умовної комісії платформи 10%: ${money(netMonthly)} / місяць і ${money(years)} / рік. Комісію можна скоригувати, якщо відома фактична ставка.`;
    const payback = document.createElement("p");
    payback.textContent = Number.isFinite(paybackMonths)
      ? `Орієнтовна окупність за ціною купівлі: ${paybackMonths.toLocaleString("uk-UA", { maximumFractionDigits: 1 })} міс.`
      : "Не вдалося визначити термін окупності.";
    results.append(heading, detail, payback);
    results.hidden = false;
  }

  select.addEventListener("change", () => {
    const tool = (window.neighborCraftTools ?? []).find((item) => item.id === select.value);
    if (!tool) {
      update();
      return;
    }
    rentPrice.value = tool.pricePerDay !== null ? String(tool.pricePerDay) : "";
    buyPrice.value = tool.buyPrice ? String(tool.buyPrice) : "";
    update();
  });
  [buyPrice, rentPrice, availableDays].forEach((input) => bindInputValidation(input, update));
  if (requestedItem && [...select.options].some((option) => option.value === requestedItem)) {
    select.value = requestedItem;
    const tool = (window.neighborCraftTools ?? []).find((item) => item.id === requestedItem);
    if (tool?.pricePerDay !== null && tool?.pricePerDay !== undefined) {
      rentPrice.value = String(tool.pricePerDay);
    }
    if (tool?.buyPrice) buyPrice.value = String(tool.buyPrice);
  }
}
