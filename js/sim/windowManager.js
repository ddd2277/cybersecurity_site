/**
 * Оконный менеджер симуляции Windows 11 (собственный код на Pointer Events, без библиотек).
 * Поддерживает:
 * - перетаскивание окна за заголовок (включая открепление развёрнутого окна);
 * - изменение размера за все 4 стороны и 4 угла;
 * - сворачивание, разворачивание/восстановление, закрытие;
 * - фокус и управление z-index, каскадное размещение и защиту от выхода за экран.
 */

import { createIcon } from "../icons.js";
import { createWinIcon } from "./winIcons.js";

const DEFAULT_MIN_WIDTH = 340;
const DEFAULT_MIN_HEIGHT = 240;
const CASCADE_STEP = 28;
const RESIZE_DIRECTIONS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

/**
 * Создаёт экземпляр оконного менеджера внутри рабочей области рабочего стола.
 * @param {HTMLElement} workspaceEl Контейнер, в пределах которого живут окна
 * @param {{ minimize: string, maximize: string, restore: string, close: string }} labels Подписи кнопок окна
 */
export function createWindowManager(workspaceEl, labels) {
  /** @type {Map<string, any>} */
  const windows = new Map();
  /** @type {Set<() => void>} */
  const listeners = new Set();

  let zCounter = 10;
  let focusedId = null;
  let cascadeIndex = 0;

  function emitChange() {
    for (const cb of listeners) {
      cb();
    }
  }

  /**
   * Возвращает текущие размеры рабочей области.
   */
  function getBounds() {
    return {
      width: Math.max(320, workspaceEl.clientWidth),
      height: Math.max(240, workspaceEl.clientHeight),
    };
  }

  /**
   * Применяет координаты и размеры к DOM-элементу окна.
   * @param {any} win
   */
  function applyGeometry(win) {
    if (win.isMaximized) {
      win.el.style.left = "0px";
      win.el.style.top = "0px";
      win.el.style.width = "100%";
      win.el.style.height = "100%";
      return;
    }

    win.el.style.left = `${Math.round(win.rect.left)}px`;
    win.el.style.top = `${Math.round(win.rect.top)}px`;
    win.el.style.width = `${Math.round(win.rect.width)}px`;
    win.el.style.height = `${Math.round(win.rect.height)}px`;
  }

  /**
   * Удерживает окно в пределах видимой рабочей области (например, при ресайзе экрана или на планшете).
   * @param {any} win
   */
  function clampWindow(win) {
    if (win.isMaximized) return;

    const bounds = getBounds();
    const minW = Math.min(win.minWidth, Math.max(260, bounds.width - 16));
    const minH = Math.min(win.minHeight, Math.max(200, bounds.height - 16));

    win.rect.width = Math.max(minW, Math.min(win.rect.width, bounds.width - 8));
    win.rect.height = Math.max(minH, Math.min(win.rect.height, bounds.height - 8));

    const minVisibleX = Math.min(120, win.rect.width);
    const maxLeft = Math.max(0, bounds.width - minVisibleX);
    const minLeft = Math.min(0, -(win.rect.width - minVisibleX));
    const maxTop = Math.max(0, bounds.height - 44);

    win.rect.left = Math.max(minLeft, Math.min(win.rect.left, maxLeft));
    win.rect.top = Math.max(0, Math.min(win.rect.top, maxTop));

    applyGeometry(win);
  }

  /**
   * Переводит фокус на указанное окно и поднимает его поверх остальных.
   * @param {string | null} id
   */
  function focusWindow(id) {
    focusedId = null;

    for (const [winId, win] of windows.entries()) {
      const isTarget = winId === id && !win.isMinimized;
      win.el.classList.toggle("is-focused", isTarget);
      if (isTarget) {
        zCounter += 1;
        win.zIndex = zCounter;
        win.el.style.zIndex = String(win.zIndex);
        focusedId = winId;
      }
    }

    emitChange();
  }

  /**
   * Находит верхнее видимое (несвёрнутое) окно для передачи фокуса после сворачивания/закрытия.
   */
  function focusTopVisible() {
    let topWin = null;
    for (const win of windows.values()) {
      if (!win.isMinimized && (!topWin || win.zIndex > topWin.zIndex)) {
        topWin = win;
      }
    }
    focusWindow(topWin ? topWin.id : null);
  }

  /**
   * Сворачивает окно на панель задач.
   * @param {string} id
   */
  function minimizeWindow(id) {
    const win = windows.get(id);
    if (!win || win.isMinimized) return;

    win.isMinimized = true;
    win.el.hidden = true;
    win.el.classList.remove("is-focused");

    if (focusedId === id) {
      focusTopVisible();
    } else {
      emitChange();
    }
  }

  /**
   * Восстанавливает свёрнутое окно и делает его активным.
   * @param {string} id
   */
  function restoreWindow(id) {
    const win = windows.get(id);
    if (!win) return;

    win.isMinimized = false;
    win.el.hidden = false;
    clampWindow(win);
    focusWindow(id);
  }

  /**
   * Переключает окно с панели задач: свёрнутое — открывает, активное — сворачивает, фоновое — поднимает.
   * @param {string} id
   */
  function toggleFromTaskbar(id) {
    const win = windows.get(id);
    if (!win) return;

    if (win.isMinimized) {
      restoreWindow(id);
    } else if (focusedId === id) {
      minimizeWindow(id);
    } else {
      focusWindow(id);
    }
  }

  /**
   * Разворачивает окно на всю рабочую область или возвращает прежний размер.
   * @param {string} id
   */
  function toggleMaximize(id) {
    const win = windows.get(id);
    if (!win) return;

    win.isMaximized = !win.isMaximized;
    win.el.classList.toggle("is-maximized", win.isMaximized);

    win.maxBtn.setAttribute("aria-label", win.isMaximized ? labels.restore : labels.maximize);
    win.maxBtn.replaceChildren(createIcon(win.isMaximized ? "copy" : "square", { size: 13 }));

    if (!win.isMaximized) {
      clampWindow(win);
    } else {
      applyGeometry(win);
    }

    focusWindow(id);
  }

  /**
   * Закрывает окно и освобождает его DOM.
   * @param {string} id
   */
  function closeWindow(id) {
    const win = windows.get(id);
    if (!win) return;

    windows.delete(id);
    win.el.remove();

    if (typeof win.onClose === "function") {
      win.onClose(id);
    }

    if (focusedId === id) {
      focusTopVisible();
    } else {
      emitChange();
    }
  }

  /**
   * Подключает перетаскивание окна за заголовок через Pointer Events.
   * @param {any} win
   * @param {HTMLElement} headerEl
   */
  function bindDragging(win, headerEl) {
    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;

    headerEl.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest(".sim-win__controls")) {
        return;
      }

      focusWindow(win.id);

      // Если пользователь начинает тянуть развёрнутое окно — аккуратно открепляем его под курсор
      if (win.isMaximized) {
        const bounds = getBounds();
        const wsRect = workspaceEl.getBoundingClientRect();
        const ratio = Math.max(0.15, Math.min(0.85, (event.clientX - wsRect.left) / bounds.width));
        win.isMaximized = false;
        win.el.classList.remove("is-maximized");
        win.maxBtn.setAttribute("aria-label", labels.maximize);
        win.maxBtn.replaceChildren(createIcon("square", { size: 13 }));
        win.rect.left = Math.round(event.clientX - wsRect.left - win.rect.width * ratio);
        win.rect.top = 0;
        clampWindow(win);
      }

      dragging = true;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      originLeft = win.rect.left;
      originTop = win.rect.top;

      win.el.classList.add("is-interacting");
      workspaceEl.classList.add("is-window-dragging");
      headerEl.setPointerCapture(pointerId);
    });

    headerEl.addEventListener("pointermove", (event) => {
      if (!dragging || event.pointerId !== pointerId) return;

      const bounds = getBounds();
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      const minVisibleX = Math.min(120, win.rect.width);
      const minLeft = -(win.rect.width - minVisibleX);
      const maxLeft = bounds.width - minVisibleX;
      const maxTop = Math.max(0, bounds.height - 44);

      win.rect.left = Math.max(minLeft, Math.min(originLeft + dx, maxLeft));
      win.rect.top = Math.max(0, Math.min(originTop + dy, maxTop));

      applyGeometry(win);
    });

    function stopDrag(event) {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      win.el.classList.remove("is-interacting");
      workspaceEl.classList.remove("is-window-dragging");
      if (headerEl.hasPointerCapture(pointerId)) {
        headerEl.releasePointerCapture(pointerId);
      }
      pointerId = null;
    }

    headerEl.addEventListener("pointerup", stopDrag);
    headerEl.addEventListener("pointercancel", stopDrag);

    headerEl.addEventListener("dblclick", (event) => {
      if (event.target instanceof Element && event.target.closest(".sim-win__controls")) {
        return;
      }
      toggleMaximize(win.id);
    });
  }

  /**
   * Подключает изменение размера окна за любую сторону или угол через Pointer Events.
   * @param {any} win
   */
  function bindResizing(win) {
    for (const dir of RESIZE_DIRECTIONS) {
      const handle = document.createElement("div");
      handle.className = `sim-win__resize sim-win__resize--${dir}`;
      handle.dataset.resizeDir = dir;
      handle.setAttribute("role", "presentation");

      let resizing = false;
      let pointerId = null;
      let startX = 0;
      let startY = 0;
      let startRect = null;

      handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || win.isMaximized) return;
        event.stopPropagation();

        focusWindow(win.id);
        resizing = true;
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        startRect = { ...win.rect };

        win.el.classList.add("is-interacting");
        workspaceEl.classList.add("is-window-dragging");
        handle.setPointerCapture(pointerId);
      });

      handle.addEventListener("pointermove", (event) => {
        if (!resizing || event.pointerId !== pointerId || !startRect) return;

        const bounds = getBounds();
        const minW = Math.min(win.minWidth, bounds.width - 16);
        const minH = Math.min(win.minHeight, bounds.height - 16);
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;

        let { left, top, width, height } = startRect;

        if (dir.includes("e")) {
          width = Math.max(minW, Math.min(startRect.width + dx, bounds.width - left));
        }
        if (dir.includes("s")) {
          height = Math.max(minH, Math.min(startRect.height + dy, bounds.height - top));
        }
        if (dir.includes("w")) {
          const rightEdge = startRect.left + startRect.width;
          const nextLeft = Math.max(0, Math.min(startRect.left + dx, rightEdge - minW));
          width = rightEdge - nextLeft;
          left = nextLeft;
        }
        if (dir.includes("n")) {
          const bottomEdge = startRect.top + startRect.height;
          const nextTop = Math.max(0, Math.min(startRect.top + dy, bottomEdge - minH));
          height = bottomEdge - nextTop;
          top = nextTop;
        }

        win.rect = { left, top, width, height };
        applyGeometry(win);
      });

      function stopResize(event) {
        if (!resizing || event.pointerId !== pointerId) return;
        resizing = false;
        startRect = null;
        win.el.classList.remove("is-interacting");
        workspaceEl.classList.remove("is-window-dragging");
        if (handle.hasPointerCapture(pointerId)) {
          handle.releasePointerCapture(pointerId);
        }
        pointerId = null;
      }

      handle.addEventListener("pointerup", stopResize);
      handle.addEventListener("pointercancel", stopResize);

      win.el.appendChild(handle);
    }
  }

  /**
   * Открывает новое окно или поднимает уже открытое с таким же id.
   * @param {{
   *   id: string,
   *   appId: string,
   *   title: string,
   *   icon?: string,
   *   iconColor?: string,
   *   width?: number,
   *   height?: number,
   *   minWidth?: number,
   *   minHeight?: number,
   *   content: HTMLElement,
   *   onClose?: (id: string) => void
   * }} config
   */
  function openWindow(config) {
    const existing = windows.get(config.id);
    if (existing) {
      if (existing.isMinimized) {
        restoreWindow(existing.id);
      } else {
        focusWindow(existing.id);
      }
      return existing;
    }

    const bounds = getBounds();
    const isCompactViewport = bounds.width < 768;
    const minWidth = config.minWidth || DEFAULT_MIN_WIDTH;
    const minHeight = config.minHeight || DEFAULT_MIN_HEIGHT;

    const targetW = isCompactViewport
      ? Math.max(300, bounds.width - 20)
      : Math.min(config.width || 720, bounds.width - 48);
    const targetH = isCompactViewport
      ? Math.max(260, bounds.height - 24)
      : Math.min(config.height || 480, bounds.height - 40);

    const offset = (cascadeIndex % 6) * CASCADE_STEP;
    cascadeIndex += 1;

    const initialLeft = isCompactViewport
      ? 10
      : Math.max(16, Math.min(Math.round((bounds.width - targetW) / 2) + offset - 42, bounds.width - targetW - 16));
    const initialTop = isCompactViewport
      ? 10
      : Math.max(12, Math.min(36 + offset, bounds.height - targetH - 16));

    // Собираем DOM окна Windows 11
    const el = document.createElement("section");
    el.className = "sim-win";
    if (config.theme === "dark") {
      el.classList.add("sim-win--dark");
    }
    el.dataset.windowId = config.id;
    el.dataset.appId = config.appId;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", config.title);

    const header = document.createElement("div");
    header.className = "sim-win__titlebar";

    const titleWrap = document.createElement("div");
    titleWrap.className = "sim-win__title-wrap";

    const iconBadge = document.createElement("span");
    iconBadge.className = "sim-win__icon";
    iconBadge.appendChild(createWinIcon(config.winIcon || config.appId || "explorer", { size: 18 }));

    const titleEl = document.createElement("span");
    titleEl.className = "sim-win__title";
    titleEl.textContent = config.title;

    titleWrap.append(iconBadge, titleEl);

    const controls = document.createElement("div");
    controls.className = "sim-win__controls";

    const minBtn = document.createElement("button");
    minBtn.type = "button";
    minBtn.className = "sim-win__btn";
    minBtn.setAttribute("aria-label", labels.minimize);
    minBtn.appendChild(createIcon("minus", { size: 14 }));

    const maxBtn = document.createElement("button");
    maxBtn.type = "button";
    maxBtn.className = "sim-win__btn";
    maxBtn.setAttribute("aria-label", labels.maximize);
    maxBtn.appendChild(createIcon("square", { size: 13 }));

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sim-win__btn sim-win__btn--close";
    closeBtn.setAttribute("aria-label", labels.close);
    closeBtn.appendChild(createIcon("x", { size: 15 }));

    controls.append(minBtn, maxBtn, closeBtn);
    header.append(titleWrap, controls);

    const body = document.createElement("div");
    body.className = "sim-win__body";
    body.appendChild(config.content);

    el.append(header, body);

    const win = {
      id: config.id,
      appId: config.appId,
      title: config.title,
      icon: config.icon || "monitor",
      iconColor: config.iconColor || "blue",
      el,
      bodyEl: body,
      titleEl,
      maxBtn,
      minWidth,
      minHeight,
      rect: {
        left: initialLeft,
        top: initialTop,
        width: targetW,
        height: targetH,
      },
      isMinimized: false,
      isMaximized: false,
      zIndex: zCounter,
      onClose: config.onClose || null,
    };

    el.addEventListener("pointerdown", () => {
      if (focusedId !== win.id) {
        focusWindow(win.id);
      }
    });

    minBtn.addEventListener("click", () => minimizeWindow(win.id));
    maxBtn.addEventListener("click", () => toggleMaximize(win.id));
    closeBtn.addEventListener("click", () => closeWindow(win.id));

    bindDragging(win, header);
    bindResizing(win);

    windows.set(win.id, win);
    workspaceEl.appendChild(el);
    clampWindow(win);
    focusWindow(win.id);

    return win;
  }

  /**
   * Подстраивает все открытые окна при изменении размера окна браузера.
   */
  function handleViewportResize() {
    for (const win of windows.values()) {
      clampWindow(win);
    }
  }

  window.addEventListener("resize", handleViewportResize, { passive: true });

  return {
    openWindow,
    focusWindow,
    minimizeWindow,
    restoreWindow,
    toggleFromTaskbar,
    toggleMaximize,
    closeWindow,
    getWindow: (id) => windows.get(id) || null,
    getWindows: () => Array.from(windows.values()),
    getWindowsByApp: (appId) =>
      Array.from(windows.values()).filter((w) => w.appId === appId),
    getFocusedId: () => focusedId,
    closeAll() {
      for (const id of Array.from(windows.keys())) {
        closeWindow(id);
      }
    },
    onChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    destroy() {
      window.removeEventListener("resize", handleViewportResize);
      for (const id of Array.from(windows.keys())) {
        closeWindow(id);
      }
      listeners.clear();
    },
  };
}
