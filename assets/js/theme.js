export function init(root) {
  const toggle = root.querySelector("[data-theme-toggle]");
  if (!(toggle instanceof HTMLButtonElement)) return;

  const page = root instanceof Document ? root : root.ownerDocument;
  if (!page?.documentElement) return;

  const icon = root.querySelector("[data-theme-icon]");
  const storageKey = "neighborcraft-theme";

  function applyTheme(theme, persist = false) {
    page.documentElement.classList.toggle("dark", theme === "dark");
    page.documentElement.dataset.theme = theme;
    toggle.setAttribute("aria-pressed", String(theme === "dark"));
    toggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Увімкнути світлу тему" : "Увімкнути темну тему",
    );
    if (icon) icon.textContent = theme === "dark" ? "☀" : "☾";
    if (persist) {
      try {
        window.localStorage.setItem(storageKey, theme);
      } catch (error) {
        console.error("Не вдалося зберегти тему NeighborCraft.", error);
      }
    }
  }

  let savedTheme = null;
  try {
    savedTheme = window.localStorage.getItem(storageKey);
  } catch (error) {
    console.error("Не вдалося прочитати тему NeighborCraft.", error);
  }
  applyTheme(savedTheme === "dark" ? "dark" : "light");

  toggle.addEventListener("click", () => {
    const nextTheme =
      page.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme, true);
  });
}

init(document);
