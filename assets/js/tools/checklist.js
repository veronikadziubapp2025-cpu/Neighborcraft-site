export function init(root) {
  const roleButtons = [...root.querySelectorAll("[data-checklist-role]")];
  const list = root.querySelector("[data-checklist-list]");
  const progressBar = root.querySelector("[data-checklist-progress]");
  const progressText = root.querySelector("[data-checklist-percent]");
  const reset = root.querySelector("[data-checklist-reset]");
  if (!roleButtons.length || !(list instanceof HTMLElement) || !(progressBar instanceof HTMLElement) || !(progressText instanceof HTMLElement) || !(reset instanceof HTMLButtonElement)) return;

  const items = [
    "Огляд корпусу та кабелю на пошкодження",
    "Перевірка комплектації за списком",
    "Тестовий запуск на місці",
    "Фотофіксація стану до передачі",
    "Підтвердження холду в Escrow",
    "Перевірка строку й умови повернення",
    "Підтвердження передачі засобом зв'язку",
  ];
  let role = "renter";

  function storageKey() { return `neighborCraftChecklist:${role}`; }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey()) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (error) { return []; }
  }

  function save() {
    const checked = [...list.querySelectorAll("input:checked")].map((input) => input.dataset.checklistIndex);
    try { localStorage.setItem(storageKey(), JSON.stringify(checked)); } catch (error) { console.error("Не вдалося зберегти чекліст.", error); }
  }

  function updateProgress() {
    const boxes = [...list.querySelectorAll("input[type='checkbox']")];
    const percent = boxes.length ? Math.round(boxes.filter((box) => box.checked).length / boxes.length * 100) : 0;
    progressBar.value = percent;
    progressText.textContent = `${percent}% готовності`;
  }

  function render() {
    const checked = load();
    list.replaceChildren();
    items.forEach((text, index) => {
      const label = document.createElement("label");
      label.className = "hub-checklist-item";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.checklistIndex = String(index);
      input.checked = checked.includes(String(index));
      input.addEventListener("change", () => { save(); updateProgress(); });
      const span = document.createElement("span");
      span.textContent = role === "owner" && index === 3 ? "Фотофіксація стану до передачі власнику/орендарю" : text;
      label.append(input, span);
      list.append(label);
    });
    updateProgress();
  }

  for (const button of roleButtons) {
    button.addEventListener("click", () => {
      role = button.dataset.checklistRole;
      for (const item of roleButtons) item.setAttribute("aria-pressed", String(item === button));
      render();
    });
  }
  reset.addEventListener("click", () => {
    try { localStorage.removeItem(storageKey()); } catch (error) { console.error("Не вдалося скинути чекліст.", error); }
    render();
  });
  roleButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.checklistRole === role)));
  render();
}
