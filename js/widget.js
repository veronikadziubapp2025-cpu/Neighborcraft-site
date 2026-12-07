import { validatePositiveNumber, validateSelect } from "../assets/js/tools/validation.js";

const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;

export function init(root) {
  const form = root.querySelector("[data-calc-form]");
  if (!(form instanceof HTMLFormElement)) return;

  const daysInput = form.querySelector("[data-rent-days]");
  const toolSelect = form.querySelector("[data-tool-select]");
  const kitSelect = form.querySelector("[data-kit-type]");
  const kitField = form.querySelector("[data-kit-field]");
  const extras = form.querySelector("[data-extra-options]");
  const status = form.querySelector("[data-calculator-status]");
  const daysError = form.querySelector("[data-days-error]");
  const toolError = form.querySelector("[data-tool-error]");
  const kitError = form.querySelector("[data-kit-error]");
  const preview = form.querySelector("[data-rent-tool-preview]");
  const checkoutButton = root.querySelector("[data-rent-checkout]");
  const checkoutError = root.querySelector("[data-checkout-error]");
  const totalElement = form.querySelector("[data-total-price]");
  const priceElements = {
    rent: form.querySelector("[data-price-rent]"),
    discount: form.querySelector("[data-price-discount]"),
    options: form.querySelector("[data-price-options]"),
    deposit: form.querySelector("[data-price-deposit]"),
    delivery: form.querySelector("[data-price-delivery]"),
    insurance: form.querySelector("[data-price-insurance]"),
  };
  if (
    !(daysInput instanceof HTMLInputElement) ||
    !(toolSelect instanceof HTMLSelectElement) ||
    !(kitSelect instanceof HTMLSelectElement) ||
    !(kitField instanceof HTMLElement) ||
    !(extras instanceof HTMLElement) ||
    !(checkoutButton instanceof HTMLButtonElement) ||
    !(checkoutError instanceof HTMLElement) ||
    !(totalElement instanceof HTMLElement) ||
    !(status instanceof HTMLElement) ||
    !(daysError instanceof HTMLElement) ||
    !(toolError instanceof HTMLElement) ||
    !(kitError instanceof HTMLElement) ||
    Object.values(priceElements).some((element) => !(element instanceof HTMLElement))
  ) return;

  const search = new URLSearchParams(window.location.search);
  const queryDays = search.get("days");
  if (queryDays && !daysInput.value) daysInput.value = queryDays;
  const queryFrom = search.get("from");
  const queryTo = search.get("to");
  if (queryFrom && queryTo) {
    const statusBefore = status.textContent;
    status.textContent = `${statusBefore} Обрані дати: ${queryFrom} — ${queryTo}.`.trim();
  }
  const requestedItem = search.get("itemId");
  const requestedOption = search.get("option");
  if (requestedItem && !daysInput.value) daysInput.value = "1";

  if (
    requestedItem &&
    [...toolSelect.options].some((option) => option.value === requestedItem)
  ) {
    toolSelect.value = requestedItem;
  }

  function selectedTool() {
    return (window.neighborCraftTools ?? []).find((tool) => tool.id === toolSelect.value);
  }

  function optionsFor(tool) {
    const options = Array.isArray(tool?.rentalOptions)
      ? tool.rentalOptions
      : Array.isArray(tool?.options)
        ? tool.options
        : [];
    return options.length ? options : [{ id: "basic", label: "Стандартна комплектація", pricePerDay: 0 }];
  }

  function renderOptions(tool) {
    const options = optionsFor(tool);
    if (preview instanceof HTMLImageElement) {
      preview.src = tool?.image ?? "assets/images/tool-placeholder.svg";
      preview.alt = tool?.imageAlt ?? "Попередній перегляд інструмента";
      preview.onerror = () => { preview.onerror = null; preview.src = "assets/images/tool-placeholder.svg"; };
    }
    kitSelect.replaceChildren(...options.map((option) => new Option(option.label, option.id)));
    kitField.hidden = options.length < 2;
    extras.replaceChildren();
    extras.hidden = false;
    const deliveryLabel = document.createElement("label");
    const delivery = document.createElement("input");
    delivery.type = "checkbox";
    delivery.dataset.rentDelivery = "";
    deliveryLabel.append(delivery, document.createTextNode(" Доставка — 150 ₴ за замовлення"));
    const insuranceLabel = document.createElement("label");
    const insurance = document.createElement("input");
    insurance.type = "checkbox";
    insurance.dataset.rentInsurance = "";
    insuranceLabel.append(insurance, document.createTextNode(" Страхування — 5% вартості оренди"));
    extras.append(deliveryLabel, insuranceLabel);
    status.textContent = !tool
      ? "Оберіть інструмент із каталогу."
      : tool.pricePerDay === null || tool.deposit === null
        ? "Ціна або застава не вказана в каталозі — уточни умови у власника."
        : `Ціна: ${money(tool.pricePerDay)} / доба · застава: ${money(tool.deposit)}.`;
    if (requestedOption && options.some((option) => option.id === requestedOption)) {
      kitSelect.value = requestedOption;
    }
  }

  function clearPrices() {
    totalElement.textContent = "—";
    priceElements.rent.textContent = "—";
    priceElements.discount.textContent = "—";
    priceElements.options.textContent = "—";
    priceElements.deposit.textContent = "Уточнюється";
    priceElements.delivery.textContent = "—";
    priceElements.insurance.textContent = "—";
    window.neighborCraftRentalCalculation = null;
    window.dispatchEvent(new CustomEvent("neighborcraft:calculation", { detail: null }));
  }

  function validate() {
    const dayValidation = validatePositiveNumber(daysInput, daysError, {
      integer: true,
      label: "Кількість діб",
    });
    const toolValidation = validateSelect(toolSelect, toolError, "інструмент");
    const tool = selectedTool();
    if (dayValidation.valid && dayValidation.value > 30) {
      daysError.textContent = "Термін оренди не може перевищувати 30 діб.";
      daysError.classList.add("is-visible");
      daysInput.setAttribute("aria-invalid", "true");
      dayValidation.valid = false;
    }
    if (!dayValidation.valid || !toolValidation.valid || !tool) {
      clearPrices();
      return null;
    }
    if (!Number.isFinite(tool.pricePerDay) || !Number.isFinite(tool.deposit)) {
      clearPrices();
      status.textContent = "Ціна або застава цього інструмента не підтверджена. Узгодь її з власником.";
      return null;
    }

    const option = optionsFor(tool).find((item) => item.id === kitSelect.value) ?? optionsFor(tool)[0];
    const rent = tool.pricePerDay * dayValidation.value;
    const optionTotal = option.pricePerDay * dayValidation.value;
    const discount = dayValidation.value >= 7 ? Math.round((rent + optionTotal) * 0.1) : 0;
    const delivery = extras.querySelector("[data-rent-delivery]")?.checked ? 150 : 0;
    const insurance = extras.querySelector("[data-rent-insurance]")?.checked
      ? Math.round((rent + optionTotal - discount) * 0.05)
      : 0;
    const total = rent + optionTotal - discount + delivery + insurance;
    const calculation = {
      tool,
      days: dayValidation.value,
      option,
      rent,
      optionTotal,
      discount,
      total,
      deposit: tool.deposit,
      delivery,
      insurance,
    };
    totalElement.textContent = money(total);
    priceElements.rent.textContent = money(rent);
    priceElements.discount.textContent = money(discount);
    priceElements.options.textContent = money(optionTotal);
    priceElements.deposit.textContent = money(tool.deposit);
    priceElements.delivery.textContent = money(delivery);
    priceElements.insurance.textContent = money(insurance);
    status.textContent = "Попередній розрахунок за даними каталогу; доступність підтверди у власника.";
    window.neighborCraftRentalCalculation = calculation;
    window.dispatchEvent(new CustomEvent("neighborcraft:calculation", { detail: calculation }));
    return calculation;
  }

  renderOptions(selectedTool());
  validate();

  toolSelect.addEventListener("change", () => {
    renderOptions(selectedTool());
    validate();
  });
  toolSelect.addEventListener("tools:ready", () => {
    if (requestedItem && [...toolSelect.options].some((option) => option.value === requestedItem)) {
      toolSelect.value = requestedItem;
    }
    renderOptions(selectedTool());
    validate();
  });
  kitSelect.addEventListener("change", () => {
    validateSelect(kitSelect, kitError, "комплектацію");
    validate();
  });
  daysInput.addEventListener("input", validate);
  daysInput.addEventListener("blur", validate);
  extras.addEventListener("change", validate);
  checkoutButton.addEventListener("click", () => {
    const calculation = validate();
    if (!calculation) {
      checkoutError.textContent = "Заповни коректно поля та обери інструмент із ціною, щоб перейти до оформлення.";
      checkoutError.classList.add("is-visible");
      const invalidField = !toolSelect.value
        ? toolSelect
        : daysInput;
      invalidField.setAttribute("aria-invalid", "true");
      invalidField.focus();
      return;
    }
    checkoutError.textContent = "";
    checkoutError.classList.remove("is-visible");

    const handoff = {
      toolId: calculation.tool.id,
      toolName: calculation.tool.name,
      days: calculation.days,
      option: calculation.option.label,
      delivery: calculation.delivery,
      insurance: calculation.insurance,
      total: calculation.total,
      deposit: calculation.deposit,
    };

    try {
      const saved = JSON.parse(localStorage.getItem("neighborCraftState") || "{}");
      localStorage.setItem("neighborCraftState", JSON.stringify({
        ...saved,
        toolId: handoff.toolId,
        toolName: handoff.toolName,
        pricePerDay: calculation.tool.pricePerDay,
        deposit: handoff.deposit,
        rentalOption: handoff.option,
        rentDays: handoff.days,
        totalPrice: handoff.total,
        rentalEstimate: handoff,
      }));
    } catch (error) {
      console.error("Не вдалося передати розрахунок до бронювання.", error);
    }

    window.neighborCraftState = {
      ...(window.neighborCraftState || {}),
      toolId: handoff.toolId,
      toolName: handoff.toolName,
      pricePerDay: calculation.tool.pricePerDay,
      deposit: handoff.deposit,
      rentalOption: handoff.option,
      rentDays: handoff.days,
      totalPrice: handoff.total,
      rentalEstimate: handoff,
    };
    window.dispatchEvent(new CustomEvent("neighborcraft:rental-handoff", { detail: handoff }));

    const bookingSection = document.querySelector("#booking-section");
    bookingSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}#booking-section`);
    const orderForm = document.querySelector("[data-order-form]");
    const nameField = orderForm?.querySelector("[name='name']");
    window.setTimeout(() => nameField?.focus({ preventScroll: true }), 450);
  });

  window.calculateRentalPrice = (days, kitType, hasDelivery, hasInsurance, basePrice, deposit) => {
    if (!Number.isInteger(days) || days < 1 || days > 30 || !Number.isInteger(basePrice) || basePrice <= 0 || !Number.isInteger(deposit) || deposit < 0) return null;
    const option = optionsFor(selectedTool()).find((item) => item.id === kitType);
    if (!option) return null;
    const rent = basePrice * days;
    const optionTotal = option.pricePerDay * days;
    const discount = days >= 7 ? Math.round((rent + optionTotal) * 0.1) : 0;
    const delivery = hasDelivery ? 150 : 0;
    const insurance = hasInsurance ? Math.round((rent + optionTotal - discount) * 0.05) : 0;
    return { rent, discount, delivery, insurance, options: optionTotal, total: rent + optionTotal - discount + delivery + insurance, deposit };
  };
  window.updateRentalCalculator = validate;
  if (window.neighborCraftToolsReady) {
    window.neighborCraftToolsReady.then((tools) => {
      const tool = tools.find((item) => item.id === requestedItem);
      if (tool) toolSelect.value = tool.id;
      renderOptions(selectedTool());
      validate();
    });
  }
}
