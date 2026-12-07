import { bindInputValidation, validatePositiveNumber } from "./validation.js";

const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;

export function init(root) {
  const form = root.querySelector("[data-buy-rent-form]");
  if (!(form instanceof HTMLFormElement)) return;
  const toolSelect = form.querySelector("[data-buy-tool]");
  const buyPrice = form.querySelector("[data-buy-price]");
  const rentPrice = form.querySelector("[data-buy-rent-price]");
  const uses = form.querySelector("[data-buy-uses]");
  const days = form.querySelector("[data-buy-days]");
  const results = form.querySelector("[data-buy-results]");
  const costs = form.querySelector("[data-buy-costs]");
  const breakEven = form.querySelector("[data-buy-break-even]");
  const chart = form.querySelector("[data-buy-chart]");
  if (!(toolSelect instanceof HTMLSelectElement) || !(results instanceof HTMLElement) || !(costs instanceof HTMLElement) || !(breakEven instanceof HTMLElement) || !(chart instanceof HTMLElement)) return;

  for (const tool of window.neighborCraftTools ?? []) {
    toolSelect.add(new Option(tool.name, tool.id));
  }
  const requestedItem = new URLSearchParams(window.location.search).get("itemId");

  const fields = [
    [buyPrice, "Ціну купівлі"],
    [rentPrice, "Ціну оренди за добу"],
    [uses, "Кількість використань"],
    [days, "Тривалість"],
  ];
  if (fields.some(([input]) => !(input instanceof HTMLInputElement))) return;

  function validateAndRender() {
    const values = fields.map(([input, label]) => {
      const error = form.querySelector(`[data-validation-error-for="${input.id}"]`);
      return validatePositiveNumber(input, error, { integer: true, label });
    });
    const valid = values.every((item) => item.valid);
    results.hidden = !valid;
    if (!valid) return;

    const [purchaseCost, dailyRent, annualUses, averageDays] = values.map((item) => item.value);
    const annualRental = dailyRent * annualUses * averageDays;
    const years = [1, 3, 5];
    costs.replaceChildren();
    for (const year of years) {
      const card = document.createElement("div");
      card.className = "hub-cost-card";
      card.textContent = `${year} ${year === 1 ? "рік" : "роки"}: оренда ${money(annualRental * year)} · купівля ${money(purchaseCost)}`;
      costs.append(card);
    }
    const breakEvenCount = Math.ceil(purchaseCost / (dailyRent * averageDays));
    const breakEvenYear = breakEvenCount / annualUses;
    breakEven.textContent = `Точка беззбитковості: приблизно ${breakEvenCount} оренд (${breakEvenYear.toLocaleString("uk-UA", { maximumFractionDigits: 1 })} року за заданої частоти використання). Розрахунок не враховує обслуговування та залишкову вартість.`;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 640 230");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Порівняння витрат на купівлю й оренду за один, три та п'ять років");
    const maxCost = Math.max(purchaseCost, annualRental * 5, 1);
    const colors = ["#176B3A", "#00A85A", "#00E676"];

    const legendPurchase = document.createElementNS(svgNS, "text");
    legendPurchase.setAttribute("x", "110");
    legendPurchase.setAttribute("y", "18");
    legendPurchase.setAttribute("fill", "#176B3A");
    legendPurchase.textContent = "Купівля";
    const legendRent = document.createElementNS(svgNS, "text");
    legendRent.setAttribute("x", "360");
    legendRent.setAttribute("y", "18");
    legendRent.setAttribute("fill", "#00A85A");
    legendRent.textContent = "Оренда";
    svg.append(legendPurchase, legendRent);

    years.forEach((year, index) => {
      const baseY = 35 + index * 64;
      const values = [purchaseCost, annualRental * year];
      values.forEach((value, series) => {
        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", String(110 + series * 250));
        rect.setAttribute("y", String(baseY + series * 22));
        rect.setAttribute("width", String(Math.max(2, (value / maxCost) * 220)));
        rect.setAttribute("height", "16");
        rect.setAttribute("rx", "6");
        rect.setAttribute("fill", series === 0 ? "#176B3A" : colors[index]);
        svg.append(rect);
      });
      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", "0");
      label.setAttribute("y", String(baseY + 28));
      label.setAttribute("fill", "currentColor");
      label.textContent = `${year} р.`;
      svg.append(label);
    });
    chart.replaceChildren(svg);
  }

  toolSelect.addEventListener("change", () => {
    const tool = (window.neighborCraftTools ?? []).find((item) => item.id === toolSelect.value);
    if (!tool) {
      validateAndRender();
      return;
    }
    buyPrice.value = tool.buyPrice ? String(tool.buyPrice) : "";
    rentPrice.value = tool.pricePerDay ? String(tool.pricePerDay) : "";
    validateAndRender();
  });
  fields.forEach(([input]) => bindInputValidation(input, validateAndRender));
  if (requestedItem && [...toolSelect.options].some((option) => option.value === requestedItem)) {
    toolSelect.value = requestedItem;
    const tool = (window.neighborCraftTools ?? []).find((item) => item.id === requestedItem);
    if (tool?.pricePerDay) rentPrice.value = String(tool.pricePerDay);
    if (tool?.buyPrice) buyPrice.value = String(tool.buyPrice);
  }
  validateAndRender();
}
