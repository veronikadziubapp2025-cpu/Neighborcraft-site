import { validateSelect } from "./validation.js";

const MATERIAL_TAGS = {
  concrete: ["concrete"],
  brick: ["brick"],
  wood: ["wood"],
  other: [],
};

const WORK_LABELS = {
  shelf: "повісити полицю",
  demolition: "демонтаж",
  painting: "фарбування",
  cleaning: "прибирання",
  measuring: "вимірювання",
};

export function init(root) {
  const form = root.querySelector("[data-quiz-form]");
  const results = root.querySelector("[data-quiz-results]");
  const next = root.querySelector("[data-quiz-next]");
  const back = root.querySelector("[data-quiz-back]");
  const progress = root.querySelector("[data-quiz-progress]");
  if (!(form instanceof HTMLFormElement) || !results || !next || !back || !progress) return;

  const fields = [
    form.querySelector("[data-quiz-work]"),
    form.querySelector("[data-quiz-material]"),
    form.querySelector("[data-quiz-duration]"),
  ];
  const steps = [...form.querySelectorAll("[data-quiz-step]")];
  if (fields.some((field) => !(field instanceof HTMLSelectElement))) return;
  const [work, material, duration] = fields;
  let currentStep = 0;

  function renderStep() {
    steps.forEach((step, index) => {
      step.hidden = index + 1 > currentStep;
    });
    back.hidden = currentStep === 0;
    next.textContent = currentStep === fields.length - 1 ? "Підібрати інструменти" : "Далі";
    progress.textContent = `Крок ${currentStep + 1} із ${fields.length}`;
    results.hidden = true;
  }

  function showRecommendations() {
    const tools = window.neighborCraftTools ?? [];
    const materialTags = MATERIAL_TAGS[material.value] ?? [];
    const matches = tools
      .filter((tool) => (tool.tags ?? []).includes(work.value))
      .sort((a, b) => {
        const score = (tool) =>
          materialTags.length && materialTags.some((tag) => (tool.tags ?? []).includes(tag))
            ? 0
            : 1;
        if (score(a) !== score(b)) return score(a) - score(b);
      if (a.availability === "available" && b.availability !== "available") return -1;
      if (b.availability === "available" && a.availability !== "available") return 1;
      return a.name.localeCompare(b.name, "uk");
      });
    const recommendations = matches.slice(0, 2);
    results.replaceChildren();
    const heading = document.createElement("h3");
    heading.className = "hub-panel-title";
    heading.textContent = recommendations.length
      ? `Рекомендації для роботи: ${WORK_LABELS[work.value]}`
      : "У каталозі поки немає відповідного інструмента";
    results.append(heading);

    for (const tool of recommendations) {
      const card = document.createElement("article");
      card.className = "hub-recommendation";
      const title = document.createElement("h4");
      title.textContent = tool.name;
      const why = document.createElement("p");
      const materialLabel = material.options[material.selectedIndex].textContent;
      const materialMatch =
        material.value === "other" ||
        materialTags.some((tag) => (tool.tags ?? []).includes(tag));
      why.textContent = `Чому саме цей інструмент: підходить для «${WORK_LABELS[work.value]}»${material.value === "other" ? "" : materialMatch ? ` і матеріалу «${materialLabel}»` : `; сумісність із матеріалом «${materialLabel}» уточни перед роботою`}. Термін оренди: ${duration.options[duration.selectedIndex].textContent.toLocaleLowerCase("uk")}.`;
      const link = document.createElement("a");
      link.className = "hub-inline-link";
      link.href = `booking.html?itemId=${encodeURIComponent(tool.id)}&days=${encodeURIComponent(duration.value)}#booking-section`;
      link.textContent = "Обрати та порахувати вартість";
      card.append(title, why, link);
      results.append(card);
    }
    results.hidden = false;
  }

  next.addEventListener("click", () => {
    const field = fields[currentStep];
    const error = form.querySelector(`[data-validation-error-for="${field.id}"]`);
    const validation = validateSelect(field, error, "варіант");
    if (!validation.valid) {
      field.focus();
      return;
    }
    if (currentStep < fields.length - 1) {
      currentStep += 1;
      renderStep();
      fields[currentStep].focus();
      return;
    }
    showRecommendations();
  });
  back.addEventListener("click", () => {
    if (currentStep > 0) currentStep -= 1;
    renderStep();
    fields[currentStep].focus();
  });
  fields.forEach((field) => {
    field.addEventListener("change", () => {
      const error = form.querySelector(`[data-validation-error-for="${field.id}"]`);
      validateSelect(field, error, "варіант");
    });
  });
  renderStep();
}
