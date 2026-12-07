const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(amount)} ₴`;
const dayLabel = (days) => {
  const mod100 = days % 100;
  const mod10 = days % 10;
  if (mod100 >= 11 && mod100 <= 14) return "діб";
  if (mod10 === 1) return "доба";
  return mod10 >= 2 && mod10 <= 4 ? "доби" : "діб";
};

function init(root) {
  const form = root.querySelector("[data-order-form]");
  const summary = root.querySelector("[data-order-summary]");
  const calculationError = root.querySelector("[data-order-calculation-error]");
  const dialog = root.querySelector("[data-order-modal]");
  const modalContent = root.querySelector("[data-order-modal-content]");
  const closeButton = root.querySelector("[data-order-modal-close]");
  const notificationStatus = root.querySelector("[data-owner-notification-status]");
  const notificationRecipient = root.querySelector("[data-owner-notification-recipient]");
  const notificationBody = root.querySelector("[data-owner-notification-body]");
  if (
    !(form instanceof HTMLFormElement) ||
    !(summary instanceof HTMLElement) ||
    !(calculationError instanceof HTMLElement) ||
    !(dialog instanceof HTMLDialogElement) ||
    !(modalContent instanceof HTMLElement) ||
    !(closeButton instanceof HTMLButtonElement) ||
    !(notificationStatus instanceof HTMLElement) ||
    !(notificationRecipient instanceof HTMLElement) ||
    !(notificationBody instanceof HTMLElement)
  ) return;

  const fields = {
    name: form.elements.namedItem("name"),
    phone: form.elements.namedItem("phone"),
    email: form.elements.namedItem("email"),
    consent: form.elements.namedItem("consent"),
  };
  if (
    !(fields.name instanceof HTMLInputElement) ||
    !(fields.phone instanceof HTMLInputElement) ||
    !(fields.email instanceof HTMLInputElement) ||
    !(fields.consent instanceof HTMLInputElement)
  ) return;

  const submitButton = form.querySelector('button[type="submit"]');
  if (!(submitButton instanceof HTMLButtonElement)) return;
  let calculation = window.neighborCraftRentalCalculation ?? null;
  let isSubmitting = false;

  function renderSummary(value) {
    calculation = value;
    summary.replaceChildren();
    if (!value) {
      summary.textContent = "Оберіть інструмент і термін, щоб побачити підсумок.";
      calculationError.textContent = "";
      return;
    }

    const image = document.createElement("img");
    image.src = value.tool.image;
    image.alt = value.tool.imageAlt || value.tool.name;
    image.className = "order-summary-image";
    image.width = 120;
    image.height = 90;
    const details = document.createElement("div");
    details.className = "order-summary-details";
    const title = document.createElement("strong");
    title.textContent = value.tool.name;
    const lines = [
      `${value.days} ${dayLabel(value.days)} · ${value.option.label}`,
      `Оренда: ${money(value.rent + value.optionTotal)}`,
      `Знижка: −${money(value.discount)}`,
      `Доставка: ${money(value.delivery)}`,
      `Страхування: ${money(value.insurance)}`,
      `До сплати за оренду: ${money(value.total)}`,
      `Повернена поворотна застава (гарантія): ${money(value.deposit)}`,
    ];
    const { from, to } = getBookingDates();
    if (from && to) lines.splice(1, 0, `Дати: ${from} — ${to}`);
    const list = document.createElement("ul");
    for (const line of lines) {
      const item = document.createElement("li");
      item.textContent = line;
      list.append(item);
    }
    details.append(title, list);
    summary.append(image, details);
    calculationError.textContent = "";
  }

  function getBookingDates() {
    const params = new URLSearchParams(window.location.search);
    return {
      from: params.get("from") || "",
      to: params.get("to") || "",
    };
  }

  function setError(name, message) {
    const input = fields[name];
    const error = form.querySelector(`[data-order-error="${name}"]`);
    if (!(input instanceof HTMLElement) || !(error instanceof HTMLElement)) return;
    error.textContent = message;
    error.classList.toggle("hidden", !message);
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }

  function formatPhone(input) {
    let digits = input.value.replace(/\D/g, "");
    if (digits.startsWith("380")) digits = digits.slice(3);
    if (digits.startsWith("0")) digits = digits.slice(1);
    digits = digits.slice(0, 9);
    const groups = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)];
    input.value = `+380${groups.map((group) => group ? ` ${group}` : "").join("")}`;
  }

  fields.phone.addEventListener("input", () => {
    formatPhone(fields.phone);
    setError("phone", "");
  });
  fields.name.addEventListener("input", () => setError("name", ""));
  fields.email.addEventListener("input", () => setError("email", ""));
  fields.consent.addEventListener("change", () => setError("consent", ""));
  window.addEventListener("neighborcraft:calculation", (event) => {
    renderSummary(event.detail);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!calculation) {
      calculationError.textContent = "Спочатку оберіть інструмент і порахуйте вартість.";
      root.querySelector("[data-tool-select]")?.focus();
      return;
    }

    const errors = {
      name: /^[A-Za-zА-Яа-яІіЇїЄєҐґ'’ -]{2,80}$/.test(fields.name.value.trim())
        ? ""
        : "Вкажіть ім’я (від 2 до 80 літер).",
      phone: /^\+380 \d{2} \d{3} \d{2} \d{2}$/.test(fields.phone.value)
        ? ""
        : "Введіть номер у форматі +380 XX XXX XX XX.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fields.email.value.trim())
        ? ""
        : "Вкажіть коректну адресу електронної пошти.",
      consent: fields.consent.checked ? "" : "Потрібна згода на обробку персональних даних.",
    };
    Object.entries(errors).forEach(([name, message]) => setError(name, message));
    const firstInvalid = Object.keys(errors).find((name) => errors[name]);
    if (firstInvalid) {
      fields[firstInvalid].focus();
      return;
    }

    const from = getBookingDates().from;
    const to = getBookingDates().to;
    modalContent.textContent = [
      `Замовник: ${fields.name.value.trim()}`,
      `Телефон: ${fields.phone.value}`,
      `Email: ${fields.email.value.trim()}`,
      `Інструмент: ${calculation.tool.name}`,
      ...(from && to ? [`Дати: ${from} — ${to}`] : []),
      `Термін: ${calculation.days} ${dayLabel(calculation.days)}`,
      `Оренда з опціями: ${money(calculation.total)}`,
      `Поворотна застава (гарантія, повертається): ${money(calculation.deposit)}`,
      "",
      "Демо-підсумок: заявка не надсилається на сервер.",
    ].join("\n");

    const tenant = {
      name: fields.name.value.trim(),
      phone: fields.phone.value,
      email: fields.email.value.trim(),
    };
    const dateRange = from && to ? `${from} — ${to}` : "";
    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "Готуємо підтвердження…";
    notificationStatus.textContent = "Готуємо сповіщення власнику…";
    notificationRecipient.textContent = "";
    notificationBody.textContent = "";
    try {
      const notification = await window.NeighborCraftMailer?.notifyBooking({
        tool: calculation.tool,
        tenant,
        calculation,
        dates: dateRange,
      });
      const preview = notification || {
        recipient: calculation.tool.ownerEmail || "support@neighborcraft.ua",
        subject: `Запит на бронювання: ${calculation.tool.name}`,
        body: [
          `Інструмент: ${calculation.tool.name}`,
          `Орендар: ${tenant.name}`,
          `Телефон орендаря: ${tenant.phone}`,
          `Email орендаря: ${tenant.email}`,
          ...(dateRange ? [`Дати: ${dateRange}`] : []),
          `Термін: ${calculation.days} діб`,
          `Сума оренди: ${calculation.total} ₴`,
          `Поворотна застава (гарантія): ${calculation.deposit} ₴`,
        ].join("\n"),
        status: "Поштовий модуль недоступний. Нижче наведено готове прев’ю сповіщення.",
      };
      notificationStatus.textContent = preview.status;
      notificationRecipient.textContent =
        `Прев'ю сповіщення, надісланого власнику на пошту (${preview.recipient})`;
      notificationBody.textContent = `Тема: ${preview.subject}\n\n${preview.body}`;
    } catch (error) {
      console.error("Не вдалося підготувати сповіщення власнику.", error);
      notificationStatus.textContent = "Не вдалося надіслати сповіщення. Заявка збережена у підсумку нижче.";
      notificationRecipient.textContent =
        `Прев'ю сповіщення для власника (${calculation.tool.ownerEmail || "support@neighborcraft.ua"})`;
      notificationBody.textContent = modalContent.textContent;
    } finally {
      dialog.showModal();
      submitButton.disabled = false;
      submitButton.textContent = "Підтвердити замовлення";
      isSubmitting = false;
    }
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  renderSummary(calculation);
}

init(document);
