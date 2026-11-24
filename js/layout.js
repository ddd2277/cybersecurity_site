/**
 * Модуль общей раскладки страниц SafeCheck Academy (единый index.html + hash-роутинг).
 * Отвечает за:
 * - применение выбранной темы (светлая / тёмная) из storage.js;
 * - рендер ссылки «Перейти к содержимому», верхней панели и подвала;
 * - обновление активного раздела навигации (aria-current="page") при смене маршрута;
 * - доступное мобильное меню-бургер с управлением с клавиатуры.
 */

import { getUI } from "../data/ui.js";
import { createIcon } from "./icons.js";
import { load, save } from "./storage.js";

const THEME_COLORS = {
  light: "#F4F7FE",
  dark: "#0A0E1A",
};

/** @type {((open: boolean, restoreFocus?: boolean) => void) | null} */
let setMobileMenuState = null;

/**
 * Применяет тему к элементу <html> и обновляет мета-тег theme-color.
 * @param {"light" | "dark"} theme
 */
export function applyTheme(theme) {
  const safeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = safeTheme;

  let metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!metaTheme) {
    metaTheme = document.createElement("meta");
    metaTheme.setAttribute("name", "theme-color");
    document.head.appendChild(metaTheme);
  }
  metaTheme.setAttribute("content", THEME_COLORS[safeTheme]);
}

/**
 * Переключает и сохраняет тему пользователя через storage.js.
 * @param {"light" | "dark"} theme
 */
export function setTheme(theme) {
  const safeTheme = theme === "dark" ? "dark" : "light";
  save({ settings: { theme: safeTheme } });
  applyTheme(safeTheme);
  window.dispatchEvent(new CustomEvent("safecheck:theme-change", { detail: { theme: safeTheme } }));
}

/**
 * Закрывает мобильное меню, если оно открыто (вызывается при смене маршрута).
 */
export function closeMobileMenu() {
  if (setMobileMenuState) {
    setMobileMenuState(false, false);
  }
}

/**
 * Обновляет подсветку активного раздела (`aria-current="page"`) в шапке и мобильном меню.
 * @param {string} routeName
 */
export function updateActiveNav(routeName) {
  const activeSection = routeName === "lesson" ? "lessons" : routeName;

  const brand = document.querySelector(".brand-link");
  if (brand) {
    if (activeSection === "home") {
      brand.setAttribute("aria-current", "page");
    } else {
      brand.removeAttribute("aria-current");
    }
  }

  for (const link of document.querySelectorAll(".site-nav__link, .mobile-nav__link")) {
    if (link.dataset.navId === activeSection) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  const aboutLink = document.querySelector(".site-footer__link");
  if (aboutLink) {
    if (activeSection === "about") {
      aboutLink.setAttribute("aria-current", "page");
    } else {
      aboutLink.removeAttribute("aria-current");
    }
  }
}

/**
 * Создаёт ссылку «Перейти к содержимому» для навигации с клавиатуры.
 * @param {ReturnType<typeof getUI>} t
 */
function ensureSkipLink(t) {
  if (document.querySelector(".skip-link")) {
    return;
  }
  const skipLink = document.createElement("a");
  skipLink.className = "skip-link";
  skipLink.href = "#main-content";
  skipLink.textContent = t.a11y.skipToContent;
  document.body.prepend(skipLink);
}

/**
 * Собирает шапку сайта и мобильное меню.
 * @param {HTMLElement} headerMount
 * @param {ReturnType<typeof getUI>} t
 */
function buildHeader(headerMount, t) {
  headerMount.className = "site-header";
  headerMount.replaceChildren();

  const inner = document.createElement("div");
  inner.className = "container site-header__inner";

  // Логотип (ссылка на главную)
  const brand = document.createElement("a");
  brand.className = "brand-link";
  brand.href = "#/";
  brand.setAttribute("aria-label", t.a11y.homeLink);

  const brandMark = document.createElement("span");
  brandMark.className = "brand-link__mark";
  brandMark.appendChild(createIcon("shieldCheck", { size: 18, strokeWidth: 2 }));

  const brandName = document.createElement("span");
  brandName.setAttribute("translate", "no");
  brandName.textContent = t.brand.name;

  brand.append(brandMark, brandName);

  // Десктопное меню (строго 4 пункта)
  const desktopNav = document.createElement("nav");
  desktopNav.className = "site-nav";
  desktopNav.setAttribute("aria-label", t.a11y.mainNav);

  const navList = document.createElement("ul");
  navList.className = "site-nav__list";

  for (const item of t.nav) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "site-nav__link";
    link.href = item.href;
    link.dataset.navId = item.id;
    link.textContent = item.label;
    li.appendChild(link);
    navList.appendChild(li);
  }
  desktopNav.appendChild(navList);

  // Кнопка-бургер для телефонов
  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "menu-toggle";
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-controls", "mobile-nav-panel");
  menuButton.setAttribute("aria-label", t.a11y.openMenu);
  menuButton.appendChild(createIcon("menu", { size: 22 }));

  inner.append(brand, desktopNav, menuButton);
  headerMount.appendChild(inner);

  // Подложка и выпадающая панель мобильного меню
  const backdrop = document.createElement("div");
  backdrop.className = "mobile-nav-backdrop";
  backdrop.hidden = true;

  const mobileNav = document.createElement("nav");
  mobileNav.id = "mobile-nav-panel";
  mobileNav.className = "mobile-nav";
  mobileNav.setAttribute("aria-label", t.a11y.mobileNav);
  mobileNav.hidden = true;

  const mobileList = document.createElement("ul");
  mobileList.className = "mobile-nav__list";

  for (const item of t.nav) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "mobile-nav__link";
    link.href = item.href;
    link.dataset.navId = item.id;

    const labelSpan = document.createElement("span");
    labelSpan.textContent = item.label;
    link.append(labelSpan, createIcon("chevronRight", { size: 18 }));

    li.appendChild(link);
    mobileList.appendChild(li);
  }
  mobileNav.appendChild(mobileList);

  headerMount.after(backdrop, mobileNav);

  // Логика открытия и закрытия мобильного меню
  let isOpen = false;

  function setMenuOpen(open, restoreFocus = false) {
    isOpen = open;
    mobileNav.hidden = !open;
    backdrop.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? t.a11y.closeMenu : t.a11y.openMenu);
    menuButton.replaceChildren(createIcon(open ? "x" : "menu", { size: 22 }));

    if (!open && restoreFocus) {
      menuButton.focus();
    }
  }

  setMobileMenuState = setMenuOpen;

  menuButton.addEventListener("click", () => {
    setMenuOpen(!isOpen);
  });

  backdrop.addEventListener("click", () => {
    setMenuOpen(false, true);
  });

  mobileNav.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      setMenuOpen(false, false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen) {
      setMenuOpen(false, true);
    }
  });

  window.addEventListener("resize", () => {
    if (isOpen && window.innerWidth >= 768) {
      setMenuOpen(false);
    }
  });
}

/**
 * Обновляет иконку и текст кнопки переключения темы в подвале.
 * @param {HTMLButtonElement} button
 * @param {"light" | "dark"} theme
 * @param {ReturnType<typeof getUI>} t
 */
function updateThemeButton(button, theme, t) {
  const isDark = theme === "dark";
  button.replaceChildren(
    createIcon(isDark ? "sun" : "moon", { size: 16 }),
    document.createTextNode(isDark ? t.footer.themeLight : t.footer.themeDark)
  );
  button.setAttribute(
    "aria-label",
    isDark ? t.a11y.themeSwitchToLight : t.a11y.themeSwitchToDark
  );
  button.setAttribute("aria-pressed", String(isDark));
}

/**
 * Собирает подвал сайта (спокойная строка о приватности, ссылка «О проекте» и тема).
 * @param {HTMLElement} footerMount
 * @param {ReturnType<typeof getUI>} t
 * @param {"light" | "dark"} currentTheme
 */
function buildFooter(footerMount, t, currentTheme) {
  footerMount.className = "site-footer";
  footerMount.replaceChildren();

  const inner = document.createElement("div");
  inner.className = "container site-footer__inner";

  const note = document.createElement("p");
  note.className = "site-footer__note";
  note.textContent = t.footer.privacyNote;

  const actions = document.createElement("div");
  actions.className = "site-footer__actions";

  const aboutLink = document.createElement("a");
  aboutLink.className = "site-footer__link";
  aboutLink.href = t.footer.aboutHref;
  aboutLink.textContent = t.footer.aboutLink;

  const themeButton = document.createElement("button");
  themeButton.type = "button";
  themeButton.className = "theme-toggle";
  updateThemeButton(themeButton, currentTheme, t);

  themeButton.addEventListener("click", () => {
    const active = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setTheme(active === "dark" ? "light" : "dark");
  });

  window.addEventListener("safecheck:theme-change", (event) => {
    const nextTheme = event.detail?.theme === "dark" ? "dark" : "light";
    updateThemeButton(themeButton, nextTheme, t);
  });

  actions.append(aboutLink, themeButton);
  inner.append(note, actions);
  footerMount.appendChild(inner);
}

/**
 * Инициализирует общую оболочку сайта (вызывается один раз из js/app.js).
 */
export function initLayout() {
  const state = load();
  const t = getUI();

  applyTheme(state.settings.theme);
  ensureSkipLink(t);

  const headerMount = document.getElementById("site-header");
  if (headerMount) {
    buildHeader(headerMount, t);
  }

  const footerMount = document.getElementById("site-footer");
  if (footerMount) {
    buildFooter(footerMount, t, state.settings.theme);
  }
}
