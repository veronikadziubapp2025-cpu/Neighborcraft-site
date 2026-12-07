(function () {
  const STORAGE_KEY = "neighborCraftUserTools";
  const FALLBACK_IMAGE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%23F4F3EE'/%3E%3Cpath d='M240 245h120v-20h-25l-15-65h-40l-15 65h-25z' fill='%2300C853'/%3E%3Ccircle cx='300' cy='270' r='8' fill='%23121212'/%3E%3Ctext x='300' y='325' text-anchor='middle' font-family='Arial,sans-serif' font-size='22' fill='%23121212'%3ENeighborCraft%3C/text%3E%3C/svg%3E";
  let baseToolsPromise;

  function isValidUserTool(tool) {
    return Boolean(
      tool &&
        typeof tool === "object" &&
        typeof tool.id === "string" &&
        tool.id.startsWith("user-") &&
        tool.isUserCreated === true &&
        typeof tool.name === "string" &&
        tool.name.trim().length >= 3 &&
        typeof tool.category === "string" &&
        tool.category.trim().length > 0 &&
        typeof tool.categoryLabel === "string" &&
        tool.categoryLabel.trim().length > 0 &&
        Number.isInteger(tool.pricePerDay) &&
        tool.pricePerDay >= 50 &&
        tool.pricePerDay <= 5000 &&
        Number.isInteger(tool.deposit) &&
        tool.deposit >= 0 &&
        tool.deposit <= 50000 &&
        typeof tool.description === "string" &&
        tool.description.trim().length > 0 &&
        typeof tool.howToUse === "string" &&
        tool.howToUse.trim().length > 0 &&
        typeof tool.pickupLocation === "string" &&
        tool.pickupLocation.trim().length > 0 &&
        (tool.district === undefined || typeof tool.district === "string") &&
        (tool.meetupSpotName === undefined || typeof tool.meetupSpotName === "string") &&
        (tool.lat === undefined || Number.isFinite(tool.lat)) &&
        (tool.lng === undefined || Number.isFinite(tool.lng)) &&
        (tool.ownerEmail === undefined ||
          (typeof tool.ownerEmail === "string" &&
            (!tool.ownerEmail ||
              /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(tool.ownerEmail)))) &&
        (tool.ownerName === undefined ||
          (typeof tool.ownerName === "string" &&
            /^[A-Za-zА-Яа-яІіЇїЄєҐґ'’ -]{2,80}$/.test(tool.ownerName))) &&
        (tool.ownerPhone === undefined ||
          (typeof tool.ownerPhone === "string" &&
            /^\+380 \d{2} \d{3} \d{2} \d{2}$/.test(tool.ownerPhone))) &&
        Array.isArray(tool.options) &&
        tool.options.length > 0 &&
        tool.options.every(
          (option) =>
            option &&
            typeof option.id === "string" &&
            typeof option.label === "string" &&
            Number.isFinite(option.perDay) &&
            option.perDay >= 0,
        ),
    );
  }

  function readUserTools() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(parsed)) {
        console.error("Список інструментів користувача має бути масивом.");
        return [];
      }
      const valid = parsed.filter(isValidUserTool);
      if (valid.length !== parsed.length) {
        console.error("Пошкоджені оголошення інструментів пропущено.");
      }
      return valid;
    } catch (error) {
      console.error("Не вдалося прочитати інструменти користувача зі сховища.", error);
      return [];
    }
  }

  function getBaseTools() {
    if (!baseToolsPromise) {
      baseToolsPromise = fetch("data/tools.json", { cache: "no-cache" })
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Не вдалося завантажити каталог (${response.status}).`);
          }
          return response.json();
        })
        .catch((error) => {
          baseToolsPromise = null;
          throw error;
        });
    }
    return baseToolsPromise;
  }

  async function getAllTools() {
    const baseTools = await getBaseTools();
    if (!Array.isArray(baseTools)) {
      throw new TypeError("Базовий каталог має некоректний формат.");
    }
    const userTools = readUserTools().map((tool) => ({
      ...tool,
      image: FALLBACK_IMAGE,
      imageAlt: tool.imageAlt || tool.name,
      availability: "available",
      rentalOptions: tool.options.map((option) => ({
        id: option.id,
        label: option.label,
        pricePerDay: option.perDay,
      })),
    }));
    return [...baseTools, ...userTools];
  }

  function addUserTool(toolData) {
    if (!toolData || typeof toolData !== "object" || Array.isArray(toolData)) {
      throw new TypeError("Дані інструмента мають бути об’єктом.");
    }
    const name = String(toolData.name || "").trim();
    const categoryLabel = String(toolData.categoryLabel || "").trim();
    const category = String(toolData.category || "").trim();
    const pricePerDay = Number(toolData.pricePerDay);
    const deposit = Number(toolData.deposit);
    if (
      name.length < 3 ||
      name.length > 80 ||
      !category ||
      category.length > 60 ||
      !categoryLabel ||
      !Number.isInteger(pricePerDay) ||
      pricePerDay < 50 ||
      pricePerDay > 5000 ||
      !Number.isInteger(deposit) ||
      deposit < 0 ||
      deposit > 50000
    ) {
      throw new TypeError("Перевір назву, категорію, ціну та заставу інструмента.");
    }

    const tool = {
      id: `user-${Date.now()}`,
      isUserCreated: true,
      name,
      category,
      categoryLabel,
      image: FALLBACK_IMAGE,
      imageAlt: `Ілюстрація: ${name}`,
      pricePerDay,
      deposit,
      availability: "available",
      tags: [],
      description: String(toolData.description || "").trim(),
      howToUse: String(toolData.howToUse || "").trim(),
      pickupLocation: String(toolData.pickupLocation || "").trim(),
      district: String(toolData.district || "").trim(),
      districtLabel: window.NeighborCraftSafeMeetupSpots?.SAFE_MEETUP_DISTRICTS?.[toolData.district]?.label || "Львів",
      meetupSpotId: String(toolData.meetupSpotId || "").trim(),
      meetupSpotName: String(toolData.meetupSpotName || "").trim(),
      lat: Number(toolData.lat),
      lng: Number(toolData.lng),
      ownerEmail: String(toolData.ownerEmail || "").trim(),
      ownerName: String(toolData.ownerName || "").trim(),
      ownerPhone: String(toolData.ownerPhone || "").trim(),
      options: [
        {
          id: "basic",
          label: "Базова комплектація власника",
          perDay: 0,
        },
      ],
    };
    if (
      tool.description.length < 10 ||
      tool.description.length > 500 ||
      !tool.howToUse ||
      !tool.pickupLocation ||
      !tool.district ||
      !tool.meetupSpotName ||
      !Number.isFinite(tool.lat) ||
      !Number.isFinite(tool.lng)
    ) {
      throw new TypeError("Заповни опис (10–500 символів), комплектацію та місце видачі.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(tool.ownerEmail)) {
      throw new TypeError("Перевір електронну адресу власника.");
    }
    if (!/^[A-Za-zА-Яа-яІіЇїЄєҐґ'’ -]{2,80}$/.test(tool.ownerName)) {
      throw new TypeError("Вкажи коректне ім’я власника.");
    }
    if (!/^\+380 \d{2} \d{3} \d{2} \d{2}$/.test(tool.ownerPhone)) {
      throw new TypeError("Вкажи телефон у форматі +380 XX XXX XX XX.");
    }

    const userTools = readUserTools();
    while (userTools.some((existing) => existing.id === tool.id)) {
      tool.id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    userTools.push(tool);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userTools));
    } catch (error) {
      console.error("Не вдалося зберегти інструмент у браузері.", error);
      throw new Error("Сховище браузера недоступне або переповнене.");
    }
    window.dispatchEvent(new Event("neighborcraft:store-updated"));
    return { ...tool };
  }

  function removeUserTool(id) {
    if (typeof id !== "string" || !id.startsWith("user-")) return false;
    const tools = readUserTools();
    const remaining = tools.filter((tool) => tool.id !== id);
    if (remaining.length === tools.length) return false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    } catch (error) {
      console.error("Не вдалося видалити інструмент зі сховища браузера.", error);
      throw new Error("Не вдалося оновити локальний каталог.");
    }
    window.dispatchEvent(new Event("neighborcraft:store-updated"));
    return true;
  }

  window.NeighborCraftStore = Object.freeze({
    getAllTools,
    addUserTool,
    removeUserTool,
  });
})();
