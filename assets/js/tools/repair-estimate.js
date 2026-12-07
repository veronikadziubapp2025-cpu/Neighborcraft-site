import { bindInputValidation, validatePositiveNumber, validateSelect } from "./validation.js";

const JOBS = {
  bathroom: { label: "ремонт ванної", tags: ["bathroom", "measuring", "demolition"], areaPerDay: 10 },
  drywall: { label: "монтаж гіпсокартону", tags: ["measuring", "shelf", "demolition"], areaPerDay: 20 },
  painting: { label: "фарбування кімнати", tags: ["painting"], areaPerDay: 25 },
  yard: { label: "прибирання ділянки", tags: ["yard", "cleaning"], areaPerDay: 100 },
};
const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;

export function init(root) {
  const form = root.querySelector("[data-repair-form]");
  if (!(form instanceof HTMLFormElement)) return;
  const type = form.querySelector("[data-repair-type]");
  const area = form.querySelector("[data-repair-area]");
  const results = form.querySelector("[data-repair-results]");
  if (!(type instanceof HTMLSelectElement) || !(area instanceof HTMLInputElement) || !(results instanceof HTMLElement)) return;

  function update() {
    const typeValidation = validateSelect(type, form.querySelector('[data-validation-error-for="repair-type"]'), "тип робіт");
    const areaValidation = validatePositiveNumber(area, form.querySelector('[data-validation-error-for="repair-area"]'), { label: "Площу" });
    if (!typeValidation.valid || !areaValidation.valid) {
      results.hidden = true;
      return;
    }
    const job = JOBS[type.value];
    const days = Math.min(30, Math.max(1, Math.ceil(areaValidation.value / job.areaPerDay)));
    const tools = window.neighborCraftTools ?? [];
    const matches = tools
      .filter((tool) => job.tags.some((tag) => (tool.tags ?? []).includes(tag)))
      .sort((a, b) => {
        if (a.availability === "available" && b.availability !== "available") return -1;
        if (b.availability === "available" && a.availability !== "available") return 1;
        return a.name.localeCompare(b.name, "uk");
      })
      .slice(0, 3);
    const priced = matches.filter((tool) => Number.isFinite(tool.pricePerDay));
    const subtotal = priced.reduce((sum, tool) => sum + tool.pricePerDay * days, 0);
    const discount = days >= 7 ? Math.round(subtotal * 0.1) : 0;
    results.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = `План для роботи: ${job.label}`;
    const duration = document.createElement("p");
    duration.textContent = `Рекомендована тривалість: ${days} ${days === 1 ? "доба" : "діб"} (оцінка за площею; уточни графік із майстром).`;
    const list = document.createElement("ul");
    for (const tool of matches) {
      const item = document.createElement("li");
      const price = tool.pricePerDay === null ? "ціна уточнюється" : `${money(tool.pricePerDay)} / доба`;
      item.textContent = `${tool.name} — ${price}`;
      list.append(item);
    }
    const total = document.createElement("p");
    total.className = "hub-total";
    total.textContent = priced.length
      ? `Орієнтовна оренда: ${money(subtotal - discount)}${discount ? ` (знижка ${money(discount)} від 7 діб)` : ""}. Застави не включені.`
      : "Для підібраних позицій ціна уточнюється у власника.";
    results.append(heading, duration, list, total);
    results.hidden = false;
  }

  type.addEventListener("change", update);
  area.addEventListener("input", update);
  area.addEventListener("blur", update);
}
