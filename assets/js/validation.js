const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+380\d{9}$/;
const NAME_PATTERN = /^[A-Za-zА-Яа-яІіЇїЄєҐґ ]+$/u;

const VALIDATORS = {
  name: (value) => {
    const letters = value.replace(/[^A-Za-zА-Яа-яІіЇїЄєҐґ]/gu, "");
    return letters.length >= 2 && NAME_PATTERN.test(value)
      ? ""
      : "Введіть щонайменше дві літери українською або латиницею без цифр і символів.";
  },
  email: (value) => EMAIL_PATTERN.test(value)
    ? ""
    : "Введіть коректну адресу email, наприклад name@example.com.",
  phone: (value) => PHONE_PATTERN.test(value)
    ? ""
    : "Введіть номер у форматі +380XXXXXXXXX (9 цифр після +380).",
  message: (value) => value.length >= 10
    ? ""
    : "Повідомлення має містити щонайменше 10 символів.",
};

function setFieldState(input, message) {
  const error = input.form.querySelector(`[data-error-for="${input.name}"]`);
  input.classList.toggle("border-red-500", Boolean(message));
  input.classList.toggle("border-emerald-500", !message);
  input.setAttribute("aria-invalid", String(Boolean(message)));
  if (error) {
    error.textContent = message;
    error.classList.toggle("hidden", !message);
  }
  return !message;
}

function init(root = document) {
  const form = root.querySelector("[data-feedback-form]");
  if (!(form instanceof HTMLFormElement)) return;

  const fields = Object.keys(VALIDATORS).map((name) =>
    form.elements.namedItem(name),
  );
  const consent = form.elements.namedItem("consent");
  const successModal = root.querySelector("[data-success-modal]");
  const closeButton = successModal?.querySelector("[data-modal-close]");
  if (fields.some((field) => !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement))) return;
  if (!(consent instanceof HTMLInputElement) || !(successModal instanceof HTMLElement)) return;

  fields.forEach((field) => {
    const validate = () => setFieldState(field, VALIDATORS[field.name](field.value.trim()));
    field.addEventListener("input", validate);
    field.addEventListener("blur", validate);
  });

  consent.addEventListener("change", () => {
    const error = form.querySelector('[data-error-for="consent"]');
    if (error) {
      error.textContent = consent.checked ? "" : "Підтвердьте згоду на обробку персональних даних.";
      error.classList.toggle("hidden", consent.checked);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const fieldsValid = fields.map((field) =>
      setFieldState(field, VALIDATORS[field.name](field.value.trim())),
    ).every(Boolean);
    const consentError = form.querySelector('[data-error-for="consent"]');
    if (consentError) {
      consentError.textContent = consent.checked ? "" : "Підтвердьте згоду на обробку персональних даних.";
      consentError.classList.toggle("hidden", consent.checked);
    }
    if (!fieldsValid || !consent.checked) {
      const firstInvalid = fields.find((field) => field.getAttribute("aria-invalid") === "true");
      (firstInvalid || consent).focus();
      return;
    }

    successModal.classList.remove("hidden");
    successModal.classList.add("flex");
    closeButton?.focus();
    form.reset();
    const phone = form.elements.namedItem("phone");
    if (phone instanceof HTMLInputElement) phone.value = "+380";
    fields.forEach((field) => {
      field.classList.remove("border-red-500", "border-emerald-500");
      field.removeAttribute("aria-invalid");
    });
  });

  closeButton?.addEventListener("click", () => {
    successModal.classList.remove("flex");
    successModal.classList.add("hidden");
  });
}

init();

export { init };