/**
 * Клиентский hash-роутер для единого файла index.html.
 * Поддерживает маршруты: #/, #/lab, #/lessons, #/lesson?id=1..8, #/test, #/profile, #/about.
 * При смене маршрута корректно размонтирует предыдущий экран, обновляет заголовок вкладки,
 * активный пункт навигации и закрывает мобильное меню.
 */

import { closeMobileMenu, updateActiveNav } from "./layout.js";

/**
 * Разбирает текущий hash-адрес в имя маршрута и параметры запроса.
 * @param {string} rawHash
 * @returns {{ route: string, params: URLSearchParams }}
 */
export function parseHash(rawHash = window.location.hash) {
  const cleaned = rawHash.replace(/^#\/?/, "");
  const [pathPart, queryPart = ""] = cleaned.split("?");
  const route = (pathPart || "home").replace(/\/+$/, "").toLowerCase();
  const params = new URLSearchParams(queryPart);

  return {
    route: route || "home",
    params,
  };
}

/**
 * Программно переходит на указанный маршрут.
 * @param {string} hash Например "#/lessons" или "#/lesson?id=1"
 */
export function navigate(hash) {
  const normalized = hash.startsWith("#") ? hash : `#/${hash.replace(/^\/+/, "")}`;
  if (window.location.hash !== normalized) {
    window.location.hash = normalized;
  }
}

/**
 * Создаёт и запускает роутер внутри контейнера `<main>`.
 * @param {HTMLElement} mainContainer
 * @param {Record<string, { title: string, mount: (container: HTMLElement, params: URLSearchParams) => (() => void) | void }>} routes
 */
export function startRouter(mainContainer, routes) {
  /** @type {(() => void) | null} */
  let currentUnmount = null;

  function renderCurrentRoute() {
    const { route, params } = parseHash();
    const resolvedName = routes[route] ? route : "home";
    const handler = routes[resolvedName];

    // Аккуратно очищаем ресурсы предыдущего раздела (таймеры, слушатели, полноэкранный режим)
    if (typeof currentUnmount === "function") {
      currentUnmount();
      currentUnmount = null;
    }

    closeMobileMenu();
    updateActiveNav(resolvedName);
    document.title = handler.title;

    const cleanup = handler.mount(mainContainer, params);
    currentUnmount = typeof cleanup === "function" ? cleanup : null;

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  window.addEventListener("hashchange", renderCurrentRoute);
  renderCurrentRoute();
}
