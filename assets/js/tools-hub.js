import { init as initRentCalculator } from "../../js/widget.js?v=2";
import { init as initQuiz } from "./tools/quiz.js";
import { init as initBuyVsRent } from "./tools/buy-vs-rent.js";
import { init as initRepairEstimate } from "./tools/repair-estimate.js";
import { init as initOwnerIncome } from "./tools/owner-income.js";
import { init as initCompare } from "./tools/compare.js";
import { init as initPaintCalc } from "./tools/paint-calc.js";
import { init as initCalendar } from "./tools/calendar.js";
import { init as initChecklist } from "./tools/checklist.js";
import { init as initDepositCalc } from "./tools/deposit-calc.js";

const CATEGORIES = {
  choose: {
    label: "Вибрати",
    tools: [
      { id: "compare", label: "Порівняти інструменти" },
    ],
  },
  calculate: {
    label: "Порахувати",
    tools: [
      { id: "buy-vs-rent", label: "Купити чи орендувати" },
      { id: "repair-estimate", label: "Кошторис ремонту" },
      { id: "paint-calc", label: "Фарба та матеріали" },
    ],
  },
  plan: {
    label: "Спланувати",
    tools: [
      { id: "calendar", label: "Календар доступності" },
      { id: "checklist", label: "Чекліст перед орендою" },
      { id: "repair-estimate", label: "План ремонту" },
    ],
  },
  owners: {
    label: "Власникам і безпека",
    tools: [
      { id: "owner-income", label: "Дохід від оренди" },
      { id: "deposit-calc", label: "Застава та Escrow" },
    ],
  },
};

const WIDGETS = {
  "buy-vs-rent": initBuyVsRent,
  "repair-estimate": initRepairEstimate,
  "owner-income": initOwnerIncome,
  compare: initCompare,
  "paint-calc": initPaintCalc,
  calendar: initCalendar,
  checklist: initChecklist,
  "deposit-calc": initDepositCalc,
};

async function init(root) {
  const hub = root.querySelector("[data-tools-hub]");
  const tabList = hub?.querySelector("[data-hub-tabs]");
  const categoryButtons = [...root.querySelectorAll("[data-hub-category]")];
  const copyButton = hub?.querySelector("[data-copy-tool-link]");
  const copyStatus = hub?.querySelector("[data-copy-status]");
  if (!hub || !tabList || !categoryButtons.length || !copyButton || !copyStatus) return;

  const panels = new Map(
    [...hub.querySelectorAll("[data-widget]")]
      .filter((panel) => !["quiz", "rent-calc"].includes(panel.dataset.widget))
      .map((panel) => [panel.dataset.widget, panel]),
  );
  const initialized = new Set();
  let activeCategory = "choose";
  let activeTool = "quiz";

  function getToolForCategory(category, preferredTool) {
    return CATEGORIES[category].tools.find((item) => item.id === preferredTool)?.id
      ?? CATEGORIES[category].tools[0].id;
  }

  function updateUrl(toolId, replace = false) {
    const url = new URL(window.location.href);
    url.searchParams.set("tool", toolId);
    const activePanel = panels.get(toolId);
    const selectedItem =
      activePanel?.querySelector("[data-tool-select], [data-buy-tool], [data-owner-tool]")
        ?.value;
    if (selectedItem) url.searchParams.set("itemId", selectedItem);
    else url.searchParams.delete("itemId");

    url.searchParams.delete("days");
    url.searchParams.delete("option");
    const method = replace ? "replaceState" : "pushState";
    window.history[method]({ tool: toolId }, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function renderTabs(category, selectedTool) {
    tabList.replaceChildren();
    CATEGORIES[category].tools.forEach((tool) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "hub-tool-tab";
      tab.id = `tab-${category}-${tool.id}`;
      tab.dataset.hubTool = tool.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", `widget-${tool.id}`);
      tab.setAttribute("aria-selected", String(tool.id === selectedTool));
      tab.tabIndex = tool.id === selectedTool ? 0 : -1;
      tab.textContent = tool.label;
      tab.addEventListener("click", () => selectTool(tool.id, category));
      tab.addEventListener("keydown", handleTabKeydown);
      tabList.append(tab);
    });
  }

  function selectTool(toolId, category, { updateHistory = true } = {}) {
    const tool = getToolForCategory(category, toolId);
    activeTool = tool;
    activeCategory = category;
    categoryButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.hubCategory === category));
    });
    renderTabs(category, tool);
    for (const [id, panel] of panels) {
      panel.hidden = id !== tool;
      if (id === tool) {
        panel.setAttribute("aria-labelledby", `tab-${category}-${tool}`);
        if (!initialized.has(id)) {
          WIDGETS[id]?.(panel);
          initialized.add(id);
        }
      }
    }
    if (updateHistory) updateUrl(tool);
  }

  function selectCategory(category) {
    if (!CATEGORIES[category]) return;
    selectTool(getToolForCategory(category, activeTool), category);
  }

  function handleTabKeydown(event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = [...tabList.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(event.currentTarget);
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? tabs.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    selectTool(nextTab.dataset.hubTool, activeCategory);
    tabList.querySelector(`[data-hub-tool="${nextTab.dataset.hubTool}"]`)?.focus();
  }

  for (const button of categoryButtons) {
    button.addEventListener("click", () => selectCategory(button.dataset.hubCategory));
  }

  for (const panel of panels.values()) {
    panel.addEventListener("change", () => updateUrl(activeTool));
    panel.addEventListener("input", () => {
      if (activeTool === "rent-calc") updateUrl(activeTool, true);
    });
  }

  copyButton.addEventListener("click", async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("tool", activeTool);
    const activePanel = panels.get(activeTool);
    const selectedItem =
      activePanel?.querySelector("[data-tool-select], [data-buy-tool], [data-owner-tool]")
        ?.value;
    if (selectedItem) url.searchParams.set("itemId", selectedItem);
    else url.searchParams.delete("itemId");
    url.searchParams.delete("days");
    url.searchParams.delete("option");
    try {
      await navigator.clipboard.writeText(url.href);
      copyStatus.textContent = "Посилання скопійовано.";
    } catch (error) {
      console.error("Не вдалося скопіювати посилання на віджет.", error);
      copyStatus.textContent = "Не вдалося скопіювати посилання. Скопіюй адресу сторінки з рядка браузера.";
    }
  });

  window.addEventListener("popstate", () => {
    const requestedTool = new URLSearchParams(window.location.search).get("tool");
    const requestedCategory = Object.entries(CATEGORIES)
      .find(([, category]) => category.tools.some((tool) => tool.id === requestedTool))?.[0]
      ?? "choose";
    selectTool(requestedTool, requestedCategory, { updateHistory: false });
  });

  if (window.neighborCraftToolsReady) await window.neighborCraftToolsReady;
  else await new Promise((resolve) => {
    window.addEventListener("neighborcraft:tools-ready", resolve, { once: true });
  });
  const quizSection = root.querySelector("#quiz-section");
  if (quizSection) initQuiz(quizSection);
  const rentCalculator = root.querySelector("#widget-rent-calc");
  if (rentCalculator) initRentCalculator(rentCalculator);
  const params = new URLSearchParams(window.location.search);
  const requestedTool = params.get("tool") || "";
  const additionalCalculators = root.querySelector("#additional-calculators");
  if (
    requestedTool &&
    requestedTool !== "rent-calc" &&
    !["quiz"].includes(requestedTool) &&
    additionalCalculators instanceof HTMLDetailsElement
  ) {
    additionalCalculators.open = true;
  }
  if (requestedTool === "rent-calc") {
    const url = new URL(window.location.href);
    url.searchParams.delete("tool");
    window.history.replaceState({}, "", `${url.pathname}${url.search}#booking-section`);
    root.querySelector("#booking-section")?.scrollIntoView({ block: "start" });
  }
  if (params.get("step") === "quiz") {
    root.querySelector("#quiz-section")?.scrollIntoView({ block: "start" });
  }
  const requestedCategory = Object.entries(CATEGORIES)
    .find(([, category]) => category.tools.some((tool) => tool.id === requestedTool))?.[0]
    ?? "choose";
  selectTool(requestedTool, requestedCategory, { updateHistory: false });
}

init(document);
