(function () {
  // Create an EmailJS account, configure owner/admin templates, and enter the
  // public key, service ID, and template IDs below. Never put a private key here.
  const PUBLIC_KEY = "";
  const SERVICE_ID = "";
  const TEMPLATE_OWNER_NOTIFY = "";
  const TEMPLATE_ADMIN_NOTIFY = "";
  const ADMIN_EMAIL = "support@neighborcraft.ua";
  const EMAILJS_SCRIPT = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";

  let isSubmitting = false;
  let emailJsPromise;

  function getPreview(recipient, subject, body, sent) {
    return {
      recipient,
      subject,
      body,
      sent,
      status: sent
        ? `Сповіщення надіслано на пошту ${recipient}.`
        : "Поштовий сервіс не налаштований або тимчасово недоступний. Нижче наведено готовий текст сповіщення.",
    };
  }

  function loadEmailJs() {
    if (window.emailjs?.send) return Promise.resolve(window.emailjs);
    if (emailJsPromise) return emailJsPromise;

    emailJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = EMAILJS_SCRIPT;
      script.async = true;
      script.onload = () => {
        if (window.emailjs?.send) resolve(window.emailjs);
        else reject(new Error("EmailJS не ініціалізувався."));
      };
      script.onerror = () => {
        reject(new Error("Не вдалося завантажити EmailJS."));
      };
      document.head.append(script);
    }).catch((error) => {
      emailJsPromise = null;
      throw error;
    });
    return emailJsPromise;
  }

  async function sendTemplate(templateId, templateParams) {
    const emailjs = await loadEmailJs();
    if (typeof emailjs.init === "function") emailjs.init({ publicKey: PUBLIC_KEY });
    await emailjs.send(SERVICE_ID, templateId, templateParams);
  }

  async function notify({ recipient, subject, body, templateParams, notifyAdmin = false }) {
    if (isSubmitting) {
      return getPreview(recipient, subject, body, false);
    }

    const ownerPreview = getPreview(recipient, subject, body, false);
    if (
      !PUBLIC_KEY ||
      !SERVICE_ID ||
      !TEMPLATE_OWNER_NOTIFY ||
      !window.fetch
    ) return ownerPreview;

    isSubmitting = true;
    try {
      try {
        await sendTemplate(TEMPLATE_OWNER_NOTIFY, {
          ...templateParams,
          to_email: recipient,
          subject,
          message: body,
        });
        ownerPreview.sent = true;
        ownerPreview.status = `Сповіщення надіслано на пошту ${recipient}.`;
      } catch (error) {
        console.warn("EmailJS не зміг надіслати лист власнику; показано прев’ю.", error);
      }

      if (notifyAdmin && TEMPLATE_ADMIN_NOTIFY) {
        try {
          await sendTemplate(TEMPLATE_ADMIN_NOTIFY, {
            ...templateParams,
            to_email: ADMIN_EMAIL,
            subject,
            message: body,
          });
        } catch (error) {
          console.warn("EmailJS не зміг надіслати копію адміністратору.", error);
        }
      }
    } finally {
      isSubmitting = false;
    }
    return ownerPreview;
  }

  function notifyToolAdded(tool) {
    const subject = `Нове оголошення NeighborCraft: ${tool.name}`;
    const body = [
      `Власник: ${tool.ownerName}`,
      `Телефон власника: ${tool.ownerPhone}`,
      `Інструмент: ${tool.name}`,
      `Категорія: ${tool.categoryLabel}`,
      `Ціна за добу: ${tool.pricePerDay} ₴`,
      `Застава: ${tool.deposit} ₴`,
      `Місце передачі: ${tool.pickupLocation}`,
      `Опис і комплектація: ${tool.description}`,
    ].join("\n");
    return notify({
      recipient: tool.ownerEmail,
      subject,
      body,
      notifyAdmin: true,
      templateParams: {
        owner_email: tool.ownerEmail,
        owner_name: tool.ownerName,
        owner_phone: tool.ownerPhone,
        tool_name: tool.name,
        tool_category: tool.categoryLabel,
        tool_price: String(tool.pricePerDay),
        tool_deposit: String(tool.deposit),
        tool_location: tool.pickupLocation,
        message: body,
      },
    });
  }

  function notifyBooking({ tool, tenant, calculation, dates }) {
    const recipient = tool.ownerEmail || ADMIN_EMAIL;
    const subject = `Запит на бронювання: ${tool.name}`;
    const body = [
      `Інструмент: ${tool.name}`,
      `Орендар: ${tenant.name}`,
      `Телефон орендаря: ${tenant.phone}`,
      `Email орендаря: ${tenant.email}`,
      ...(dates ? [`Дати: ${dates}`] : []),
      `Термін: ${calculation.days} діб`,
      `Сума оренди: ${calculation.total} ₴`,
      `Поворотна застава (гарантія): ${calculation.deposit} ₴`,
    ].join("\n");
    return notify({
      recipient,
      subject,
      body,
      templateParams: {
        owner_email: recipient,
        owner_name: tool.ownerName || "Власник інструмента",
        tenant_name: tenant.name,
        tenant_phone: tenant.phone,
        tenant_email: tenant.email,
        tool_name: tool.name,
        rental_dates: dates || "Дати узгоджуються",
        rental_days: String(calculation.days),
        rental_total: String(calculation.total),
        rental_deposit: String(calculation.deposit),
        message: body,
      },
    });
  }

  window.NeighborCraftMailer = Object.freeze({
    notifyToolAdded,
    notifyBooking,
    get isSubmitting() {
      return isSubmitting;
    },
  });
})();
