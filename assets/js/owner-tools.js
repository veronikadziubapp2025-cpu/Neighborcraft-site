import { SAFE_MEETUP_DISTRICTS } from "./safe-meetup-spots.js";

const OWNER_NAME_PATTERN = /^[A-Za-zА-Яа-яІіЇїЄєҐґ'’ -]{2,80}$/;
const PHONE_PATTERN = /^\+380 \d{2} \d{3} \d{2} \d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const money = (amount) => `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} ₴`;

function formatPhone(input) {
  let digits = input.value.replace(/\D/g, "");
  if (digits.startsWith("380")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  digits = digits.slice(0, 9);
  const groups = [
    digits.slice(0, 2),
    digits.slice(2, 5),
    digits.slice(5, 7),
    digits.slice(7, 9),
  ];
  input.value = `+380${groups.map((group) => group ? ` ${group}` : "").join("")}`;
}

function init(root) {
  const form = root.querySelector("[data-owner-tool-form]");
  const status = root.querySelector("[data-owner-form-status]");
  const list = root.querySelector("[data-owner-tools-list]");
  const submitButton = root.querySelector("[data-owner-submit]");
  const phone = root.querySelector("#owner-phone");
  const phoneError = root.querySelector("[data-owner-phone-error]");
  const title = root.querySelector("#owner-tool-name");
  const titleError = root.querySelector("[data-owner-tool-name-error]");
  const category = root.querySelector("#owner-tool-category");
  const categoryError = root.querySelector("[data-owner-tool-category-error]");
  const otherCategoryField = root.querySelector("[data-other-category-field]");
  const otherCategory = root.querySelector("#owner-tool-other-category");
  const otherCategoryError = root.querySelector("[data-owner-tool-other-category-error]");
  const price = root.querySelector("#owner-tool-price");
  const priceError = root.querySelector("[data-owner-tool-price-error]");
  const deposit = root.querySelector("#owner-tool-deposit");
  const depositError = root.querySelector("[data-owner-tool-deposit-error]");
  const district = root.querySelector("#owner-tool-district");
  const districtError = root.querySelector("[data-owner-tool-district-error]");
  const meetup = root.querySelector("#owner-tool-meetup");
  const meetupError = root.querySelector("[data-owner-tool-meetup-error]");
  const description = root.querySelector("#owner-tool-description");
  const descriptionError = root.querySelector("[data-owner-tool-description-error]");
  const descriptionCount = root.querySelector("#owner-description-count");
  const ownerName = root.querySelector("#owner-name");
  const ownerNameError = root.querySelector("[data-owner-name-error]");
  const ownerEmail = root.querySelector("#owner-tool-email");
  const ownerEmailError = root.querySelector("[data-owner-tool-email-error]");
  const consent = form instanceof HTMLFormElement
    ? form.querySelector('[name="consent"]')
    : null;
  const consentError = root.querySelector("[data-owner-tool-consent-error]");
  const confirmation = root.querySelector("[data-owner-confirmation]");
  const confirmationStatus = root.querySelector("[data-owner-confirmation-status]");
  const confirmationHeading = root.querySelector("[data-owner-confirmation-heading]");
  const confirmationRecipient = root.querySelector("[data-owner-confirmation-recipient]");
  const confirmationBody = root.querySelector("[data-owner-confirmation-body]");
  const confirmationClose = root.querySelector("[data-owner-confirmation-close]");
  let isSubmitting = false;
  if (
    !(form instanceof HTMLFormElement) ||
    !(status instanceof HTMLElement) ||
    !(list instanceof HTMLElement) ||
    !(submitButton instanceof HTMLButtonElement) ||
    !(phone instanceof HTMLInputElement) ||
    !(phoneError instanceof HTMLElement) ||
    !(title instanceof HTMLInputElement) ||
    !(titleError instanceof HTMLElement) ||
    !(category instanceof HTMLSelectElement) ||
    !(categoryError instanceof HTMLElement) ||
    !(otherCategoryField instanceof HTMLElement) ||
    !(otherCategory instanceof HTMLInputElement) ||
    !(otherCategoryError instanceof HTMLElement) ||
    !(price instanceof HTMLInputElement) ||
    !(priceError instanceof HTMLElement) ||
    !(deposit instanceof HTMLInputElement) ||
    !(depositError instanceof HTMLElement) ||
    !(district instanceof HTMLSelectElement) ||
    !(districtError instanceof HTMLElement) ||
    !(meetup instanceof HTMLSelectElement) ||
    !(meetupError instanceof HTMLElement) ||
    !(description instanceof HTMLTextAreaElement) ||
    !(descriptionError instanceof HTMLElement) ||
    !(descriptionCount instanceof HTMLElement) ||
    !(ownerName instanceof HTMLInputElement) ||
    !(ownerNameError instanceof HTMLElement) ||
    !(ownerEmail instanceof HTMLInputElement) ||
    !(ownerEmailError instanceof HTMLElement) ||
    !(consent instanceof HTMLInputElement) ||
    !(consentError instanceof HTMLElement) ||
    !(confirmation instanceof HTMLDialogElement) ||
    !(confirmationStatus instanceof HTMLElement) ||
    !(confirmationHeading instanceof HTMLElement) ||
    !(confirmationRecipient instanceof HTMLElement) ||
    !(confirmationBody instanceof HTMLElement) ||
    !(confirmationClose instanceof HTMLButtonElement)
  ) return;

  function renderTools(tools) {
    const userTools = tools.filter((tool) => tool.isUserCreated);
    list.replaceChildren();
    if (!userTools.length) {
      list.textContent = "Поки що ви не додали інструментів у цьому браузері.";
      return;
    }

    for (const tool of userTools) {
      const card = document.createElement("article");
      card.className = "owner-tool-card";
      const title = document.createElement("h3");
      title.textContent = tool.name;
      const details = document.createElement("p");
      details.textContent = `${tool.categoryLabel} · ${money(tool.pricePerDay)} / доба · застава ${money(tool.deposit)}`;
      const owner = document.createElement("p");
      owner.textContent = `${tool.ownerName || "Власник"} · ${tool.ownerEmail || ""}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "owner-remove-button";
      remove.textContent = "Видалити оголошення";
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        try {
          if (!window.NeighborCraftStore.removeUserTool(tool.id)) {
            throw new Error("Оголошення вже видалено або не знайдено.");
          }
          renderTools(await window.NeighborCraftStore.getAllTools());
          status.textContent = "Оголошення видалено з цього браузера.";
        } catch (error) {
          console.error("Не вдалося видалити оголошення.", error);
          status.textContent = error.message || "Не вдалося видалити оголошення.";
          remove.disabled = false;
        }
      });
      card.append(title, details, owner, remove);
      list.append(card);
    }
  }

  function showConfirmation(title, notification) {
    const heading = root.querySelector("[data-owner-confirmation-title]");
    if (heading) heading.textContent = title;
    confirmationStatus.textContent = notification.status;
    confirmationHeading.textContent =
      `Прев'ю сповіщення для власника (${notification.recipient})`;
    confirmationRecipient.textContent = `Одержувач: ${notification.recipient}`;
    confirmationBody.textContent =
      `Тема: ${notification.subject}\n\n${notification.body}`;
    confirmation.showModal();
  }

  function showFieldError(input, error, message) {
    input.setCustomValidity(message);
    input.setAttribute("aria-invalid", String(Boolean(message)));
    error.textContent = message;
    error.classList.toggle("is-visible", Boolean(message));
  }

  function validateTitle() {
    const length = title.value.trim().length;
    const message = !length
      ? "Введіть назву інструмента."
      : length < 3
        ? "Назва має містити не менше 3 символів."
        : length > 80
          ? "Назва не може перевищувати 80 символів."
          : "";
    showFieldError(title, titleError, message);
  }

  function validateCategory() {
    const message = category.value ? "" : "Оберіть категорію.";
    showFieldError(category, categoryError, message);
  }

  function validateOtherCategory() {
    if (category.value !== "other") {
      showFieldError(otherCategory, otherCategoryError, "");
      otherCategory.disabled = true;
      return;
    }
    otherCategory.disabled = false;
    const length = otherCategory.value.trim().length;
    const message = !length
      ? "Вкажіть свою категорію."
      : length < 2
        ? "Назва категорії має містити не менше 2 символів."
        : length > 40
          ? "Назва категорії не може перевищувати 40 символів."
          : "";
    showFieldError(otherCategory, otherCategoryError, message);
  }

  function validateNumber(input, error, min, max, label) {
    const raw = input.value.trim();
    const value = Number(raw);
    let message = "";
    if (!raw || !Number.isFinite(value)) message = `Введіть ${label}.`;
    else if (!Number.isInteger(value)) message = "Вводьте лише ціле число.";
    else if (value < min) message = `Значення не може бути менше ${min.toLocaleString("uk-UA")}.`;
    else if (value > max) message = `Значення не може перевищувати ${max.toLocaleString("uk-UA")}.`;
    showFieldError(input, error, message);
  }

  function validateDescription() {
    const length = description.value.trim().length;
    const message = !length
      ? "Введіть опис і комплектацію."
      : length < 10
        ? "Опис має містити не менше 10 символів."
        : length > 500
          ? "Опис не може перевищувати 500 символів."
          : "";
    descriptionCount.textContent = `${description.value.length} / 500`;
    showFieldError(description, descriptionError, message);
  }

  function populateMeetupOptions() {
    meetup.replaceChildren();
    if (!district.value) {
      meetup.add(new Option("Спочатку оберіть район", ""));
      meetup.disabled = true;
      showFieldError(district, districtError, "Оберіть район Львова.");
      showFieldError(meetup, meetupError, "Оберіть район і публічну точку передачі.");
      return;
    }
    const selectedDistrict = SAFE_MEETUP_DISTRICTS[district.value];
    meetup.disabled = false;
    meetup.add(new Option("Оберіть точку передачі", ""));
    selectedDistrict.spots.forEach((spot) => meetup.add(new Option(`${spot.name} — ${spot.address}`, spot.id)));
    meetup.add(new Option("Інше публічне місце в межах району (деталі після бронювання)", "other-public-place"));
    showFieldError(district, districtError, "");
  }

  function validateMeetup() {
    const message = !district.value
      ? "Оберіть район Львова."
      : !meetup.value
        ? "Оберіть безпечну точку передачі."
        : "";
    showFieldError(district, districtError, district.value ? "" : message);
    showFieldError(meetup, meetupError, meetup.value ? "" : message);
  }

  function validateOwnerName() {
    showFieldError(ownerName, ownerNameError, OWNER_NAME_PATTERN.test(ownerName.value.trim())
      ? ""
      : "Вкажіть ім’я літерами, пробілами, дефісом або апострофом.");
  }

  function validateOwnerEmail() {
    showFieldError(ownerEmail, ownerEmailError, EMAIL_PATTERN.test(ownerEmail.value.trim())
      ? ""
      : "Вкажіть коректну адресу електронної пошти.");
  }

  function validateConsent() {
    showFieldError(consent, consentError, consent.checked ? "" : "Потрібна згода на обробку персональних даних.");
  }

  window.NeighborCraftStore.getAllTools()
    .then(renderTools)
    .catch((error) => {
      console.error("Не вдалося завантажити каталог власника.", error);
      list.textContent = "Не вдалося завантажити каталог. Оновіть сторінку та спробуйте ще раз.";
    });

  window.addEventListener("storage", (event) => {
    if (event.key !== "neighborCraftUserTools") return;
    window.NeighborCraftStore.getAllTools()
      .then(renderTools)
      .catch((error) => {
        console.error("Не вдалося оновити список оголошень.", error);
        status.textContent = "Не вдалося оновити список оголошень.";
      });
  });

  phone.addEventListener("input", () => {
    formatPhone(phone);
    const valid = PHONE_PATTERN.test(phone.value);
    showFieldError(phone, phoneError, valid ? "" : "Введіть номер у форматі +380 XX XXX XX XX.");
  });
  phone.addEventListener("blur", () => {
    const valid = PHONE_PATTERN.test(phone.value);
    showFieldError(phone, phoneError, valid ? "" : "Введіть номер у форматі +380 XX XXX XX XX.");
  });
  title.addEventListener("input", validateTitle);
  title.addEventListener("blur", validateTitle);
  category.addEventListener("change", () => {
    validateCategory();
    const isOther = category.value === "other";
    otherCategoryField.hidden = false;
    otherCategoryField.classList.toggle("is-visible", isOther);
    if (!isOther) {
      otherCategoryField.hidden = true;
      otherCategory.value = "";
    }
    validateOtherCategory();
  });
  otherCategory.addEventListener("input", validateOtherCategory);
  otherCategory.addEventListener("blur", validateOtherCategory);
  price.addEventListener("input", () => validateNumber(price, priceError, 50, 5000, "ціну за добу від 50 до 5 000 ₴"));
  price.addEventListener("blur", () => validateNumber(price, priceError, 50, 5000, "ціну за добу від 50 до 5 000 ₴"));
  deposit.addEventListener("input", () => validateNumber(deposit, depositError, 0, 50000, "заставу від 0 до 50 000 ₴"));
  deposit.addEventListener("blur", () => validateNumber(deposit, depositError, 0, 50000, "заставу від 0 до 50 000 ₴"));
  district.addEventListener("change", () => {
    populateMeetupOptions();
    validateMeetup();
  });
  district.addEventListener("blur", validateMeetup);
  meetup.addEventListener("change", validateMeetup);
  meetup.addEventListener("blur", validateMeetup);
  description.addEventListener("input", validateDescription);
  description.addEventListener("blur", validateDescription);
  ownerName.addEventListener("input", validateOwnerName);
  ownerName.addEventListener("blur", validateOwnerName);
  ownerEmail.addEventListener("input", validateOwnerEmail);
  ownerEmail.addEventListener("blur", validateOwnerEmail);
  consent.addEventListener("change", validateConsent);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    status.textContent = "";
    const values = new FormData(form);
    const ownerName = String(values.get("ownerName") || "").trim();
    const ownerEmail = String(values.get("ownerEmail") || "").trim();
    const descriptionText = String(values.get("description") || "").trim();
    const ownerNameInput = form.elements.namedItem("ownerName");
    const emailInput = form.elements.namedItem("ownerEmail");
    if (!(ownerNameInput instanceof HTMLInputElement) || !(emailInput instanceof HTMLInputElement)) return;

    validateTitle();
    validateCategory();
    validateOtherCategory();
    validateNumber(price, priceError, 50, 5000, "ціну за добу від 50 до 5 000 ₴");
    validateNumber(deposit, depositError, 0, 50000, "заставу від 0 до 50 000 ₴");
    validateMeetup();
    validateDescription();
    validateOwnerName();
    validateOwnerEmail();
    validateConsent();
    ownerNameInput.setCustomValidity(
      OWNER_NAME_PATTERN.test(ownerName) ? "" : "Вкажіть ім’я літерами, пробілами, дефісом або апострофом.",
    );
    emailInput.setCustomValidity(
      EMAIL_PATTERN.test(ownerEmail) ? "" : "Вкажіть коректну адресу електронної пошти.",
    );
    showFieldError(
      phone,
      phoneError,
      PHONE_PATTERN.test(phone.value) ? "" : "Введіть номер у форматі +380 XX XXX XX XX.",
    );
    if (descriptionText.length < 10 || descriptionText.length > 500) {
      description.setCustomValidity("Опис має містити від 10 до 500 символів.");
    } else {
      description.setCustomValidity("");
    }
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid instanceof HTMLElement) {
      firstInvalid.focus();
      status.textContent = "Перевірте виділені поля з помилками.";
      return;
    }

    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "Зберігаємо оголошення…";
    try {
      const tool = window.NeighborCraftStore.addUserTool({
        name: values.get("toolTitle"),
        category: values.get("category"),
        categoryLabel: values.get("category") === "other"
          ? String(values.get("customCategory") || "").trim()
          : form.elements.namedItem("category").selectedOptions[0].textContent,
        pricePerDay: Number(values.get("pricePerDay")),
        deposit: Number(values.get("deposit")),
        description: descriptionText,
        howToUse: descriptionText,
        district: values.get("district"),
        meetupSpotId: values.get("meetupSpot"),
        meetupSpotName: (() => {
          const districtId = String(values.get("district") || "");
          const spotId = String(values.get("meetupSpot") || "");
          const districtData = SAFE_MEETUP_DISTRICTS[districtId];
          if (spotId === "other-public-place") return "Інше публічне місце в межах району";
          return districtData?.spots.find((spot) => spot.id === spotId)?.name || "Публічна точка передачі";
        })(),
        lat: (() => {
          const districtId = String(values.get("district") || "");
          const spotId = String(values.get("meetupSpot") || "");
          if (spotId === "other-public-place") return SAFE_MEETUP_DISTRICTS[districtId]?.center.lat;
          return SAFE_MEETUP_DISTRICTS[districtId]?.spots.find((spot) => spot.id === spotId)?.lat;
        })(),
        lng: (() => {
          const districtId = String(values.get("district") || "");
          const spotId = String(values.get("meetupSpot") || "");
          if (spotId === "other-public-place") return SAFE_MEETUP_DISTRICTS[districtId]?.center.lng;
          return SAFE_MEETUP_DISTRICTS[districtId]?.spots.find((spot) => spot.id === spotId)?.lng;
        })(),
        pickupLocation: values.get("district") && values.get("meetupSpot")
          ? `${SAFE_MEETUP_DISTRICTS[String(values.get("district"))]?.label || "Львів"}; ${String(values.get("meetupSpot") || "")}`
          : "Безпечна точка передачі буде узгоджена після бронювання",
        ownerName,
        ownerPhone: phone.value,
        ownerEmail,
      });
      const notification = await window.NeighborCraftMailer?.notifyToolAdded(tool);
      form.reset();
      descriptionCount.textContent = "0 / 500";
      otherCategoryField.hidden = true;
      otherCategoryField.classList.remove("is-visible");
      meetup.disabled = true;
      meetup.replaceChildren(new Option("Спочатку оберіть район", ""));
      [
        [title, titleError], [category, categoryError], [otherCategory, otherCategoryError],
        [price, priceError], [deposit, depositError], [district, districtError], [meetup, meetupError],
        [description, descriptionError], [ownerName, ownerNameError], [phone, phoneError],
        [ownerEmail, ownerEmailError], [consent, consentError],
      ].forEach(([input, error]) => showFieldError(input, error, ""));
      renderTools(await window.NeighborCraftStore.getAllTools());
      status.textContent = "Оголошення збережено. Перевірте прев’ю сповіщення.";
      if (notification) {
        showConfirmation("Інструмент додано в каталог", notification);
      } else {
        showConfirmation("Інструмент додано в каталог", {
          recipient: ownerEmail,
          subject: `Нове оголошення NeighborCraft: ${tool.name}`,
          body: `${tool.name} · ${money(tool.pricePerDay)} / доба`,
          status: "Модуль пошти недоступний. Збережене оголошення не втрачено.",
        });
      }
    } catch (error) {
      console.error("Не вдалося додати оголошення.", error);
      status.textContent = error.message || "Не вдалося додати оголошення.";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Додати інструмент у каталог";
      isSubmitting = false;
    }
  });

  confirmationClose.addEventListener("click", () => confirmation.close());
  confirmation.addEventListener("click", (event) => {
    if (event.target === confirmation) confirmation.close();
  });
}

init(document);

function initIncomeCalculator(root) {
  const calculator = root.querySelector("[data-owner-income-calculator]");
  const form = calculator?.querySelector("[data-owner-income-form]");
  const result = calculator?.querySelector("[data-income-result]");
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;

  const valueInput = form.elements.namedItem("value");
  const rateInput = form.elements.namedItem("rate");
  const daysInput = form.elements.namedItem("days");
  if (
    !(valueInput instanceof HTMLInputElement) ||
    !(rateInput instanceof HTMLInputElement) ||
    !(daysInput instanceof HTMLInputElement)
  ) return;

  const validateInput = (input, min, max, message) => {
    const value = Number(input.value);
    const valid = input.value.trim() !== "" && Number.isInteger(value) && value >= min && value <= max;
    const error = form.querySelector(`[data-income-error="${input.name}"]`);
    input.setAttribute("aria-invalid", String(!valid));
    if (error instanceof HTMLElement) {
      error.textContent = valid ? "" : message;
      error.classList.toggle("is-visible", !valid);
    }
  };

  const incomeRules = [
    [valueInput, 200, 150000, "Введіть вартість від 200 до 150 000 ₴."],
    [rateInput, 50, 5000, "Введіть ставку за добу від 50 до 5 000 ₴."],
    [daysInput, 1, 30, "Введіть кількість днів від 1 до 30."],
  ];
  incomeRules.forEach(([input, min, max, message]) => {
    input.addEventListener("input", () => validateInput(input, min, max, message));
    input.addEventListener("blur", () => validateInput(input, min, max, message));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const inputs = [
      ["value", valueInput, 200, 150000, "Введіть вартість від 200 до 150 000 ₴."],
      ["rate", rateInput, 50, 5000, "Введіть ставку за добу від 50 до 5 000 ₴."],
      ["days", daysInput, 1, 30, "Введіть кількість днів від 1 до 30."],
    ];
    let firstInvalid;
    for (const [name, input, min, max, message] of inputs) {
      const error = form.querySelector(`[data-income-error="${name}"]`);
      const value = Number(input.value);
      const valid = Number.isInteger(value) && value >= min && value <= max;
      input.setAttribute("aria-invalid", String(!valid));
      if (error instanceof HTMLElement) {
        error.textContent = valid ? "" : message;
        error.classList.toggle("is-visible", !valid);
      }
      if (!valid && !firstInvalid) firstInvalid = input;
    }
    if (firstInvalid) {
      result.textContent = "Перевірте введені числа.";
      firstInvalid.focus();
      return;
    }

    const monthly = Number(rateInput.value) * Number(daysInput.value);
    const yearly = monthly * 12;
    const payback = Number(valueInput.value) / monthly;
    result.replaceChildren();
    const items = [
      `Орієнтовний дохід за місяць: ${money(monthly)}`,
      `Орієнтовний дохід за рік: ${money(yearly)}`,
      `Орієнтовна окупність: ${new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 1 }).format(payback)} міс.`,
    ];
    const list = document.createElement("ul");
    for (const text of items) {
      const item = document.createElement("li");
      item.textContent = text;
      list.append(item);
    }
    result.append(list);
  });
}

initIncomeCalculator(document);
