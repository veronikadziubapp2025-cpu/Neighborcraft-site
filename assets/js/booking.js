const money = (amount) =>
  `${new Intl.NumberFormat("uk-UA").format(amount)} ₴`;

const dayLabel = (days) => {
  const mod100 = days % 100;
  const mod10 = days % 10;
  if (mod100 >= 11 && mod100 <= 14) return "діб";
  if (mod10 === 1) return "доба";
  return mod10 >= 2 && mod10 <= 4 ? "доби" : "діб";
};

const toolSelect = document.querySelector("[data-booking-tool]");
const preview = document.querySelector("[data-booking-preview]");
const dateInput = document.querySelector("[data-booking-date]");
const daysInput = document.querySelector("[data-booking-days]");
const optionList = document.querySelector("[data-option-list]");
const delivery = document.querySelector("[data-delivery]");
const protection = document.querySelector("[data-protection]");
const summary = document.querySelector("[data-order-summary]");
const form = document.querySelector("[data-booking-form]");
const errorBox = document.querySelector("[data-booking-error]");
let tools = [];
let selected = null;
let calculation = null;

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatBookingDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return "";
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), 12);
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return "";
  }
  return `${day}.${month}.${year}`;
}

function getEndDate(isoDate, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return "";
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), 12);
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return "";
  }
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
dateInput.value = toISODate(tomorrow);
dateInput.min = dateInput.value;

async function init() {
  try {
    tools = await window.NeighborCraftStore.getAllTools();
  } catch (error) {
    errorBox.textContent = "Не вдалося завантажити каталог.";
    errorBox.classList.remove("hidden");
    console.error(error);
    return;
  }

  toolSelect.replaceChildren(new Option("Оберіть інструмент", ""));
  tools.forEach((tool) => toolSelect.add(new Option(tool.name, tool.id)));

  const params = new URLSearchParams(location.search);
  let id = params.get("itemId");
  if (!id) {
    try {
      id = JSON.parse(localStorage.getItem("neighborCraftState") || "{}").toolId || "";
    } catch (error) {
      console.error("Не вдалося прочитати обраний інструмент.", error);
    }
  }
  if (id && tools.some((tool) => tool.id === id)) toolSelect.value = id;

  renderOptions();
  render();
}

function getOptions(tool) {
  const raw = tool.rentalOptions || tool.options || [];
  return raw.map((option) => ({
    id: option.id,
    label: option.label || "Комплектація",
    description: option.description || option.details || "",
    perDay: option.pricePerDay ?? option.perDay ?? 0,
  }));
}

function getOptionDescription(option) {
  if (option.description) return option.description;
  if (option.id === "basic") {
    return "Сам інструмент у перевіреному робочому стані, фірмовий захисний кейс, ключ або зарядний пристрій та базовий інструктаж при передачі.";
  }
  if (option.id === "drills" || option.id === "consumables") {
    return "Базовий набір і підібрані під ваш матеріал змінні витратники: бури, диски, пилки, наждачні круги або насадки — не доведеться купувати їх окремо.";
  }
  if (option.id === "full") {
    return "Максимальна комплектація: розширений набір професійних насадок, додатковий акумулятор або подовжувач, захисні окуляри й рукавички.";
  }
  return "Перевірте склад цієї комплектації з власником під час передачі інструмента.";
}

function getOptionTitle(option) {
  return option.label.replace(/\s*\(\s*\+?\s*\d[\d\s]*\s*₴[^)]*\)\s*$/u, "").trim();
}

function renderOptions() {
  selected = tools.find((tool) => tool.id === toolSelect.value) || null;
  if (!selected) {
    optionList.replaceChildren();
    return;
  }

  const options = getOptions(selected);
  optionList.replaceChildren();
  options.forEach((option, index) => {
    const label = document.createElement("label");
    label.className = "option-card flex h-full items-start gap-3 p-4";

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "rental-option";
    input.value = option.id;
    input.checked = index === 0;
    input.className = "mt-1 shrink-0 accent-[#00C853]";

    const content = document.createElement("span");
    content.className = "grid gap-2";
    const title = document.createElement("strong");
    title.textContent = getOptionTitle(option);
    const price = document.createElement("span");
    price.className = "text-sm font-semibold";
    price.textContent = `+${money(option.perDay)} / доба`;
    const description = document.createElement("span");
    description.className = "text-sm leading-relaxed text-[#595959]";
    description.textContent = getOptionDescription(option);

    content.append(title, price, description);
    label.append(input, content);
    optionList.append(label);
  });

  optionList.querySelectorAll("input").forEach((input) =>
    input.addEventListener("change", render),
  );
}

function appendPriceRow(list, label, amount, options = {}) {
  const row = document.createElement("div");
  row.className = options.total
    ? "mt-2 flex justify-between gap-4 border-t border-[#E5E7EB] pt-3 text-base font-extrabold"
    : "flex justify-between gap-4";
  if (options.discount) row.classList.add("text-[#176B3A]");
  if (options.muted) row.classList.add("text-[#595959]");

  const term = document.createElement("dt");
  term.textContent = label;
  const value = document.createElement("dd");
  value.className = "shrink-0 text-right";
  value.textContent = `${options.discount ? "−" : ""}${money(amount)}`;
  row.append(term, value);
  list.append(row);
}

function renderSummary() {
  selected = tools.find((tool) => tool.id === toolSelect.value) || null;
  if (!selected) {
    preview.innerHTML = '<p class="text-sm text-[#595959]">Оберіть інструмент із каталогу.</p>';
    summary.textContent = "Оберіть інструмент і термін.";
    calculation = null;
    return;
  }

  preview.replaceChildren();
  const image = document.createElement("img");
  image.src = selected.image || "assets/images/tool-placeholder.svg";
  image.alt = selected.imageAlt || selected.name;
  image.className = "h-44 w-full rounded-xl object-contain sm:h-40";
  const details = document.createElement("div");
  const category = document.createElement("p");
  category.className = "text-sm font-bold text-[#176B3A]";
  category.textContent = selected.categoryLabel || "Інструмент";
  const title = document.createElement("h2");
  title.className = "mt-1 text-xl font-bold";
  title.textContent = selected.name;
  const description = document.createElement("p");
  description.className = "mt-2 text-sm text-[#595959]";
  description.textContent = selected.description || "";
  const location = document.createElement("p");
  location.className = "mt-3 text-sm font-semibold";
  location.textContent = `📍 ${selected.pickupLocation || selected.meetupSpotName || "Публічна точка передачі у Львові"}`;
  details.append(category, title, description, location);
  preview.append(image, details);

  const days = Math.max(1, Math.min(30, Number.parseInt(daysInput.value, 10) || 1));
  daysInput.value = days;
  const optionInput = optionList.querySelector('input[name="rental-option"]:checked');
  const optionId = optionInput?.value || "";
  const options = getOptions(selected);
  const option = options.find((item) => item.id === optionId) ||
    options[0] || { id: "basic", label: "Базова комплектація", perDay: 0 };
  const basePrice = Number.isFinite(selected.pricePerDay) ? selected.pricePerDay : 0;
  const rent = basePrice * days;
  const optionTotal = option.perDay * days;
  const subtotal = rent + optionTotal;
  const discount = days >= 7 ? Math.round(subtotal * 0.1) : 0;
  const protectionFee = protection.checked
    ? Math.round((subtotal - discount) * 0.1)
    : 0;
  const deliveryFee = delivery.checked ? 150 : 0;
  const total = subtotal - discount + protectionFee + deliveryFee;
  const deposit = Number.isFinite(selected.deposit) ? selected.deposit : 0;
  calculation = {
    tool: selected,
    days,
    option,
    baseRent: rent,
    rent,
    optionTotal,
    subtotal,
    discount,
    protectionFee,
    deliveryFee,
    total,
    deposit,
  };

  const start = formatBookingDate(dateInput.value);
  const end = formatBookingDate(getEndDate(dateInput.value, days));
  const heading = document.createElement("p");
  heading.className = "font-bold";
  heading.textContent = selected.name;
  const dateRange = document.createElement("p");
  dateRange.className = "mt-1 text-[#595959]";
  dateRange.textContent = start && end
    ? `${start} — ${end} (${days} ${dayLabel(days)})`
    : `Дата оренди: уточнюється · ${days} ${dayLabel(days)}`;
  const list = document.createElement("dl");
  list.className = "mt-5 grid gap-2 border-t border-[#E5E7EB] pt-4 text-sm";
  appendPriceRow(list, `Оренда інструмента (${days} × ${money(basePrice)}/доба)`, rent);
  appendPriceRow(list, `Обрана комплектація (${getOptionTitle(option)})`, optionTotal);
  if (deliveryFee) {
    appendPriceRow(list, "Доставка Львовом (привезення + забір)", deliveryFee);
  }
  if (protectionFee) {
    appendPriceRow(list, "Розширений захист (10% від оренди)", protectionFee);
  }
  if (discount) {
    appendPriceRow(list, "Знижка за тривалість (−10% від 7 діб)", discount, {
      discount: true,
    });
  }
  appendPriceRow(list, "До сплати за оренду", total, { total: true });
  appendPriceRow(list, "Поворотна застава (гарантія)", deposit, { muted: true });

  const depositNote = document.createElement("p");
  depositNote.className = "booking-deposit-note mt-3 rounded-xl border border-[#D5E8DC] bg-[#F4FBF7] p-3 text-sm leading-relaxed text-[#176B3A]";
  depositNote.textContent = "Це не плата за послугу, а гарантія збереження інструмента. Сума заморожується на час оренди і на 100% повертається вам після повернення справного інструмента.";
  summary.replaceChildren(heading, dateRange, list, depositNote);

  try {
    const state = JSON.parse(localStorage.getItem("neighborCraftState") || "{}");
    state.toolId = selected.id;
    state.toolName = selected.name;
    state.pricePerDay = selected.pricePerDay;
    state.deposit = selected.deposit;
    localStorage.setItem("neighborCraftState", JSON.stringify(state));
  } catch (error) {
    console.error("Не вдалося зберегти обраний інструмент.", error);
  }
}

function render() {
  renderSummary();
}

toolSelect.addEventListener("change", () => {
  renderOptions();
  render();
});
daysInput.addEventListener("input", render);
dateInput.addEventListener("change", render);
delivery.addEventListener("change", render);
protection.addEventListener("change", render);

const phone = document.querySelector('[name="phone"]');
phone.addEventListener("input", () => {
  let digits = phone.value.replace(/\D/g, "");
  if (digits.startsWith("380")) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  phone.value =
    `+380${digits.slice(0, 2) ? ` ${digits.slice(0, 2)}` : ""}` +
    `${digits.slice(2, 5) ? ` ${digits.slice(2, 5)}` : ""}` +
    `${digits.slice(5, 7) ? ` ${digits.slice(5, 7)}` : ""}` +
    `${digits.slice(7, 9) ? ` ${digits.slice(7, 9)}` : ""}`;
});

function setError(name, message) {
  const input = form.elements.namedItem(name);
  const element = form.querySelector(`[data-error="${name}"]`);
  if (input instanceof HTMLElement) {
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }
  if (element) {
    element.textContent = message;
    element.classList.toggle("hidden", !message);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!calculation) {
    errorBox.textContent = "Оберіть інструмент і перевірте період оренди.";
    errorBox.classList.remove("hidden");
    toolSelect.focus();
    return;
  }

  const name = form.elements.namedItem("name");
  const phoneValue = form.elements.namedItem("phone");
  const email = form.elements.namedItem("email");
  const consent = form.elements.namedItem("consent");
  const comment = form.elements.namedItem("comment");
  const errors = {
    name: /^[A-Za-zА-Яа-яІіЇїЄєҐґ'’ -]{2,80}$/.test(name.value.trim())
      ? ""
      : "Вкажіть коректне ім’я (2–80 символів).",
    phone: /^\+380 \d{2} \d{3} \d{2} \d{2}$/.test(phoneValue.value)
      ? ""
      : "Вкажіть номер у форматі +380 XX XXX XX XX.",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())
      ? ""
      : "Вкажіть коректну адресу email.",
    consent: consent.checked ? "" : "Потрібна згода на обробку персональних даних.",
  };
  Object.entries(errors).forEach(([key, message]) => setError(key, message));
  const invalid = Object.keys(errors).find((key) => errors[key]);
  if (invalid) {
    form.elements.namedItem(invalid)?.focus();
    return;
  }

  const orderNumber = `NC-${new Date().getFullYear()}-${String(Date.now()).slice(-7)}`;
  const order = {
    id: orderNumber,
    toolId: selected.id,
    toolName: selected.name,
    days: calculation.days,
    date: dateInput.value,
    name: name.value.trim(),
    phone: phoneValue.value,
    email: email.value.trim(),
    comment: comment.value.trim(),
    calculation,
  };
  try {
    const saved = JSON.parse(localStorage.getItem("neighborCraftBookings") || "[]");
    saved.push(order);
    localStorage.setItem("neighborCraftBookings", JSON.stringify(saved));
  } catch (error) {
    console.error("Не вдалося зберегти бронювання.", error);
  }

  const tenant = {
    name: name.value.trim(),
    phone: phoneValue.value,
    email: email.value.trim(),
  };
  const start = formatBookingDate(dateInput.value);
  const end = formatBookingDate(getEndDate(dateInput.value, calculation.days));
  const dates = start && end ? `${start} — ${end}` : "";
  const notification = await window.NeighborCraftMailer?.notifyBooking({
    tool: selected,
    tenant,
    calculation,
    dates,
  });

  document.querySelector("[data-order-number]").textContent = orderNumber;
  const modalPreview = document.querySelector("[data-modal-order-preview]");
  modalPreview.textContent = [
    selected.name,
    dates ? `${dates} (${calculation.days} ${dayLabel(calculation.days)})` : "",
    `До сплати за оренду: ${money(calculation.total)}`,
    `Поворотна застава (гарантія): ${money(calculation.deposit)}`,
  ].filter(Boolean).join("\n");
  modalPreview.classList.add("whitespace-pre-line");
  document.querySelector("[data-owner-mail-preview]").textContent =
    notification?.body ||
    [
      `Інструмент: ${selected.name}`,
      `Орендар: ${tenant.name}`,
      `Телефон: ${tenant.phone}`,
      `Email: ${tenant.email}`,
      ...(dates ? [`Дати: ${dates}`] : []),
      `Термін: ${calculation.days} ${dayLabel(calculation.days)}`,
      `Сума: ${money(calculation.total)}`,
      `Застава: ${money(calculation.deposit)}`,
    ].join("\n");

  const dialog = document.querySelector("[data-booking-modal]");
  if (!dialog.open) dialog.showModal();
});

document.querySelector("[data-modal-close]").addEventListener("click", () =>
  document.querySelector("[data-booking-modal]").close(),
);

init();
