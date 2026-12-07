import { SAFE_MEETUP_DISTRICTS } from "./safe-meetup-spots.js";

function init() {
  const chips = document.querySelector("[data-safe-district-chips]");
  const spotsList = document.querySelector("[data-safe-spots-list]");
  if (!(chips instanceof HTMLElement) || !(spotsList instanceof HTMLElement)) return;

  function render(districtId = "") {
    spotsList.replaceChildren();
    const entries = Object.entries(SAFE_MEETUP_DISTRICTS)
      .filter(([id]) => !districtId || id === districtId);

    for (const [id, district] of entries) {
      for (const spot of district.spots) {
        const item = document.createElement("p");
        item.className = "rounded-lg border border-[#E5E7EB] bg-white px-3 py-2";
        item.textContent = `🛡️ ${spot.name} — ${spot.address} · ${district.label}`;
        spotsList.append(item);
      }
    }
  }

  const allChip = document.createElement("button");
  allChip.type = "button";
  allChip.dataset.district = "";
  allChip.className = "safe-district-chip is-active";
  allChip.textContent = "Усі райони";
  chips.append(allChip);

  for (const [id, district] of Object.entries(SAFE_MEETUP_DISTRICTS)) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.dataset.district = id;
    chip.className = "safe-district-chip";
    chip.textContent = district.label;
    chips.append(chip);
  }

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-district]");
    if (!(chip instanceof HTMLButtonElement)) return;
    chips.querySelectorAll("[data-district]").forEach((item) => item.classList.remove("is-active"));
    chip.classList.add("is-active");
    render(chip.dataset.district);
  });

  render();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
