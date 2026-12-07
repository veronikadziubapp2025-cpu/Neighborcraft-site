export function validatePositiveNumber(input, error, { allowZero = false, integer = false, label = "Значення", min = null, max = null, rangeMessage = "" } = {}) {
  const raw = input.value.trim();
  let message = "";
  const value = raw === "" ? Number.NaN : Number(raw.replace(",", "."));

  if (input.validity?.badInput) {
    message = "Введіть числове значення.";
  } else if (raw === "") {
    message = `Заповніть поле «${label}».`;
  } else if (!Number.isFinite(value)) {
    message = "Введіть числове значення.";
  } else if (allowZero ? value < 0 : value <= 0) {
    message = allowZero ? "Значення не може бути від’ємним." : "Значення має бути більшим за нуль.";
  } else if (integer && !Number.isInteger(value)) {
    message = "Введіть ціле число.";
  } else if ((min !== null && value < min) || (max !== null && value > max)) {
    message = rangeMessage;
  }

  input.setAttribute("aria-invalid", String(Boolean(message)));
  error.textContent = message;
  error.classList.toggle("is-visible", Boolean(message));
  return { valid: !message, value };
}

export function validateSelect(select, error, label = "значення") {
  const valid = Boolean(select.value);
  const message = valid ? "" : `Оберіть ${label}.`;
  select.setAttribute("aria-invalid", String(!valid));
  error.textContent = message;
  error.classList.toggle("is-visible", !valid);
  return { valid, value: select.value };
}

export function validateDate(input, error, label = "Дату") {
  const raw = input.value.trim();
  const valid = Boolean(raw) && !Number.isNaN(Date.parse(`${raw}T00:00:00`));
  const message = valid ? "" : `Оберіть ${label.toLocaleLowerCase("uk")}.`;
  input.setAttribute("aria-invalid", String(!valid));
  error.textContent = message;
  error.classList.toggle("is-visible", !valid);
  return { valid, value: raw };
}

export function validateDateRange(fromInput, toInput, fromError, toError) {
  const from = validateDate(fromInput, fromError, "дату отримання");
  const to = validateDate(toInput, toError, "дату повернення");
  if (!from.valid || !to.valid) return { valid: false };
  const valid = to.value >= from.value;
  if (!valid) {
    toError.textContent = "Дата повернення не може бути раніше дати отримання.";
    toError.classList.add("is-visible");
    toInput.setAttribute("aria-invalid", "true");
  }
  return { valid, from: from.value, to: to.value };
}

export function bindInputValidation(input, validate) {
  input.addEventListener("input", validate);
  input.addEventListener("blur", validate);
  input.addEventListener("change", validate);
}
