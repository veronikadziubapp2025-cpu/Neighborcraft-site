import { bindInputValidation, validatePositiveNumber } from "./validation.js";

export function init(root) {
  const form = root.querySelector("[data-paint-form]");
  const result = root.querySelector("[data-paint-result]");
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;
  const fields = {
    length: form.querySelector("[data-paint-length]"),
    width: form.querySelector("[data-paint-width]"),
    height: form.querySelector("[data-paint-height]"),
    openings: form.querySelector("[data-paint-openings]"),
    coats: form.querySelector("[data-paint-coats]"),
  };
  if (Object.values(fields).some((field) => !(field instanceof HTMLInputElement))) return;
  fields.openings.value = fields.openings.value || "3";

  function update() {
    const specs = [
      [fields.length, "Довжину", false], [fields.width, "Ширину", false],
      [fields.height, "Висоту стелі", false], [fields.openings, "Площу вікон і дверей", true],
      [fields.coats, "Кількість шарів", false],
    ];
    const values = specs.map(([input, label, allowZero]) => {
      const error = form.querySelector(`[data-validation-error-for="${input.id}"]`);
      return validatePositiveNumber(input, error, { allowZero, integer: input === fields.coats, label });
    });

    if (values[4].valid && (values[4].value < 1 || values[4].value > 3)) {
      const error = form.querySelector(`[data-validation-error-for="${fields.coats.id}"]`);
      error.textContent = "Кількість шарів має бути від 1 до 3.";
      error.classList.add("is-visible");
      fields.coats.setAttribute("aria-invalid", "true");
      values[4].valid = false;
    }

    if (!values.every((item) => item.valid)) {
      result.hidden = true;
      return;
    }

    const [length, width, height, openings, coats] = values.map((item) => item.value);
    const wallArea = 2 * (length + width) * height;
    if (openings > wallArea) {
      const error = form.querySelector(`[data-validation-error-for="${fields.openings.id}"]`);
      error.textContent = "Площа вікон і дверей не може перевищувати площу стін.";
      error.classList.add("is-visible");
      fields.openings.setAttribute("aria-invalid", "true");
      result.hidden = true;
      return;
    }

    const cleanArea = Math.max(0, wallArea - openings);
    const paintLitres = cleanArea * coats / 10 * 1.1;
    const rollerSets = Math.max(1, Math.ceil(cleanArea * coats / 30));
    result.hidden = false;
    result.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Розрахунок матеріалів";
    const stats = document.createElement("p");
    stats.innerHTML = `Чиста площа: <strong>${cleanArea.toFixed(1)} м²</strong><br>Фарба: <strong>${paintLitres.toFixed(1)} л</strong> із запасом 10%<br>Валики й лотки: <strong>${rollerSets} комплектів</strong>`;

    const tools = window.neighborCraftTools ?? [];
    const matches = tools.filter((tool) => (tool.tags ?? []).some((tag) => ["painting", "finishing", "demolition"].includes(tag)));
    const spray = matches.find((tool) => /фарбопульт/i.test(tool.name)) ?? matches.find((tool) => /мікс/i.test(tool.name)) ?? matches[0];
    const recommendation = document.createElement("p");
    if (spray) {
      recommendation.textContent = `Рекомендуємо орендувати «${spray.name}» для прискорення роботи.`;
      const link = document.createElement("a");
      link.className = "hub-inline-link";
      link.href = `booking.html?itemId=${encodeURIComponent(spray.id)}&days=1#booking-section`;
      link.textContent = "Розрахувати оренду";
      result.append(heading, stats, recommendation, link);
    } else {
      recommendation.textContent = "Відповідний фарбопульт або міксер тимчасово відсутній у каталозі.";
      result.append(heading, stats, recommendation);
    }
  }

  Object.values(fields).forEach((input) => bindInputValidation(input, update));
  update();
}
