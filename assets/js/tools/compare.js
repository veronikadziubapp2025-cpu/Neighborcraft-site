import { validateSelect } from "./validation.js";

const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;

export function init(root) {
  const form = root.querySelector("[data-compare-form]");
  const result = root.querySelector("[data-compare-result]");
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;
  const selects = [...form.querySelectorAll("[data-compare-select]")];
  if (selects.some((select) => !(select instanceof HTMLSelectElement))) return;

  const tools = window.neighborCraftTools ?? [];
  for (const select of selects) {
    select.replaceChildren(new Option("Оберіть інструмент", ""));
    for (const tool of tools) select.add(new Option(tool.name, tool.id));
  }

  function render() {
    const values = selects.map((select) => select.value).filter(Boolean);
    const unique = [...new Set(values)];
    for (const select of selects.slice(0, 2)) {
      const error = form.querySelector(`[data-validation-error-for="${select.id}"]`);
      if (error) validateSelect(select, error, "інструмент");
    }

    if (unique.length < 2) {
      result.hidden = true;
      return;
    }
    if (unique.length !== values.length) {
      result.hidden = false;
      result.textContent = "Оберіть різні інструменти для порівняння.";
      return;
    }

    const chosen = unique.map((id) => tools.find((tool) => tool.id === id)).filter(Boolean).slice(0, 3);
    const priced = chosen.filter((tool) => Number.isFinite(tool.pricePerDay));
    const lowest = priced.length ? Math.min(...priced.map((tool) => tool.pricePerDay)) : null;

    const table = document.createElement("table");
    table.className = "hub-compare-table";
    table.innerHTML = "<caption class='sr-only'>Порівняльна таблиця інструментів</caption>";
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    headRow.append(document.createElement("th"));
    for (const tool of chosen) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = tool.name;
      headRow.append(th);
    }
    thead.append(headRow);

    const rows = [
      ["Фото", (tool) => `<img src="${tool.image}" alt="${tool.imageAlt}" class="hub-compare-image">`],
      ["Ціна за добу", (tool) => tool.pricePerDay == null ? "Уточнюється" : money(tool.pricePerDay)],
      ["Ціна за тиждень", (tool) => tool.pricePerDay == null ? "Уточнюється" : money(tool.pricePerDay * 7 * 0.9)],
      ["Застава", (tool) => tool.deposit == null ? "Уточнюється" : money(tool.deposit)],
      ["Відстань", (tool) => `${(1 + (tools.indexOf(tool) % 8) * 0.7).toFixed(1)} км`],
      ["Рейтинг", (tool) => `${(4.3 + (tools.indexOf(tool) % 6) * 0.1).toFixed(1)} / 5`],
      ["Теги", (tool) => (tool.tags ?? []).join(", ") || "Не вказано"],
    ];

    const tbody = document.createElement("tbody");
    for (const [label, value] of rows) {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = label;
      tr.append(th);
      for (const tool of chosen) {
        const td = document.createElement("td");
        if (label === "Фото") td.innerHTML = value(tool);
        else td.textContent = value(tool);
        if (label === "Ціна за добу" && tool.pricePerDay === lowest) td.className = "hub-best-price";
        tr.append(td);
      }
      tbody.append(tr);
    }
    table.append(thead, tbody);
    table.querySelectorAll("img").forEach((image) => {
      image.addEventListener("error", () => {
        image.src = "assets/images/tool-placeholder.svg";
      }, { once: true });
    });
    result.replaceChildren(table);
    result.hidden = false;
  }

  for (const select of selects) {
    select.addEventListener("change", render);
  }
}
