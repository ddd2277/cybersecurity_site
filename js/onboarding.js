/**
 * Одноразовый онбординг (ИИ-помощник) для главной страницы SafeCheck Academy.
 *
 * Поведение:
 * - Запускается ТОЛЬКО при первом заходе на главную страницу (onboardingCompleted === false).
 * - После завершения или пропуска записывает onboardingCompleted = true через storage.js
 *   и полностью удаляет себя из DOM. Больше нигде не появляется.
 * - Затемнение на 60% с округлым «вырезом» реализовано через SVG path с fill-rule="evenodd",
 *   поэтому клики внутри выреза свободно проходят к подсвеченному элементу (например, «Подробнее»).
 * - Полная клавиатурная доступность: перенос фокуса, перехват Tab, закрытие по Esc, aria-live.
 */

import { getOnboardingData } from "../data/onboarding.js";
import { createIcon } from "./icons.js";
import { load, save } from "./storage.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const CUTOUT_PADDING = 10;
const CUTOUT_RADIUS = 16;
const VIEWPORT_MARGIN = 16;
const POPOVER_GAP = 16;

/**
 * Формирует SVG-путь (fill-rule="evenodd"): прямоугольник на весь экран
 * минус скруглённый прямоугольник выреза вокруг подсвеченного элемента.
 *
 * @param {number} vw Ширина окна
 * @param {number} vh Высота окна
 * @param {{ left: number, top: number, width: number, height: number } | null} rect
 */
function buildCutoutPath(vw, vh, rect) {
  const outer = `M 0 0 H ${vw} V ${vh} H 0 Z`;
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return outer;
  }

  const x = Math.max(4, Math.round(rect.left - CUTOUT_PADDING));
  const y = Math.max(4, Math.round(rect.top - CUTOUT_PADDING));
  const maxW = Math.max(0, vw - x - 4);
  const maxH = Math.max(0, vh - y - 4);
  const w = Math.min(Math.round(rect.width + CUTOUT_PADDING * 2), maxW);
  const h = Math.min(Math.round(rect.height + CUTOUT_PADDING * 2), maxH);
  const r = Math.min(CUTOUT_RADIUS, Math.floor(w / 2), Math.floor(h / 2));

  // Обходим внутренний скруглённый прямоугольник (evenodd создаёт прозрачное отверстие)
  const hole = [
    `M ${x + r} ${y}`,
    `H ${x + w - r}`,
    `A ${r} ${r} 0 0 1 ${x + w} ${y + r}`,
    `V ${y + h - r}`,
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
    `H ${x + r}`,
    `A ${r} ${r} 0 0 1 ${x} ${y + h - r}`,
    `V ${y + r}`,
    `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
    "Z",
  ].join(" ");

  return `${outer} ${hole}`;
}

/**
 * Объединяет прямоугольники нескольких видимых элементов в одну общую рамку.
 * @param {Element[]} elements
 */
function getUnionRect(elements) {
  const rects = elements
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0);

  if (rects.length === 0) return null;

  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));

  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

/**
 * Создаёт мини-превью Лаборатории (поле ссылки + зона загрузки файла) для шагов 2 и 3.
 * @param {ReturnType<typeof getOnboardingData>} data
 */
function buildLabPreviewNode(data) {
  const wrap = document.createElement("div");
  wrap.className = "onboarding-preview-card";

  // Блок 1: Поле проверки ссылки (подсвечивается на шаге 2)
  const linkBlock = document.createElement("div");
  linkBlock.id = "onboarding-demo-link";
  linkBlock.className = "onboarding-demo-box";

  const linkTitle = document.createElement("div");
  linkTitle.className = "onboarding-demo-box__label";
  linkTitle.append(
    createIcon("link", { size: 16 }),
    document.createTextNode(data.preview.linkLabel)
  );

  const linkRow = document.createElement("div");
  linkRow.className = "onboarding-demo-input-row";

  const fakeInput = document.createElement("div");
  fakeInput.className = "onboarding-demo-input";
  fakeInput.textContent = data.preview.linkSampleValue;

  const fakeBtn = document.createElement("span");
  fakeBtn.className = "onboarding-demo-btn";
  fakeBtn.textContent = data.preview.linkButton;

  linkRow.append(fakeInput, fakeBtn);
  linkBlock.append(linkTitle, linkRow);

  // Блок 2: Зона перетаскивания файла (подсвечивается на шаге 3)
  const fileBlock = document.createElement("div");
  fileBlock.id = "onboarding-demo-file";
  fileBlock.className = "onboarding-demo-box onboarding-demo-dropzone";

  const dropIcon = document.createElement("span");
  dropIcon.className = "onboarding-demo-dropzone__icon";
  dropIcon.appendChild(createIcon("upload", { size: 20 }));

  const dropTextWrap = document.createElement("div");
  dropTextWrap.className = "onboarding-demo-dropzone__copy";

  const dropTitle = document.createElement("div");
  dropTitle.className = "onboarding-demo-dropzone__title";
  dropTitle.textContent = data.preview.fileDropTitle;

  const dropHint = document.createElement("div");
  dropHint.className = "onboarding-demo-dropzone__hint";
  dropHint.textContent = data.preview.fileDropHint;

  const sampleChip = document.createElement("span");
  sampleChip.className = "onboarding-demo-chip";
  sampleChip.append(
    createIcon("file", { size: 14 }),
    document.createTextNode(data.preview.fileSampleChip)
  );

  dropTextWrap.append(dropTitle, dropHint);
  fileBlock.append(dropIcon, dropTextWrap, sampleChip);

  wrap.append(linkBlock, fileBlock);
  return wrap;
}

/**
 * Создаёт демонстрационную карточку вердикта («Опасно: не открывайте») для шага 4.
 * Использует основные стили `.verdict-card` дизайн-системы.
 * @param {ReturnType<typeof getOnboardingData>} data
 * @param {() => void} onLayoutChange Колбэк для пересчёта выреза при раскрытии «Подробнее»
 */
function buildDemoVerdictNode(data, onLayoutChange) {
  const v = data.demoVerdict;

  const card = document.createElement("article");
  card.id = "onboarding-demo-verdict";
  card.className = "verdict-card verdict-card--danger onboarding-demo-verdict";

  // Шапка карточки вердикта
  const header = document.createElement("div");
  header.className = "verdict-card__header";

  const iconBox = document.createElement("span");
  iconBox.className = "verdict-card__icon";
  iconBox.appendChild(createIcon("shieldX", { size: 26 }));

  const titleWrap = document.createElement("div");
  titleWrap.className = "onboarding-demo-verdict__head-text";

  const title = document.createElement("h2");
  title.className = "verdict-card__title";
  title.textContent = v.title;

  const targetUrl = document.createElement("div");
  targetUrl.className = "onboarding-demo-verdict__url";
  targetUrl.setAttribute("translate", "no");
  targetUrl.textContent = v.targetUrl;

  titleWrap.append(title, targetUrl);
  header.append(iconBox, titleWrap);

  // Тело карточки: 3 причины, блок «Что делать», свёрнутое «Подробнее»
  const body = document.createElement("div");
  body.className = "verdict-card__body";

  const reasonsWrap = document.createElement("div");
  const reasonsHeading = document.createElement("div");
  reasonsHeading.className = "verdict-card__section-title";
  reasonsHeading.textContent = v.reasonsHeading;

  const reasonsList = document.createElement("ul");
  reasonsList.className = "verdict-reasons";

  for (const reason of v.reasons) {
    const li = document.createElement("li");
    li.className = `verdict-reasons__item verdict-reasons__item--${reason.severity}`;

    const iconName = reason.severity === "danger" ? "xOctagon" : "alertTriangle";
    const iconEl = createIcon(iconName, { size: 18, className: "verdict-reasons__icon" });

    const textSpan = document.createElement("span");
    textSpan.textContent = reason.text;

    li.append(iconEl, textSpan);
    reasonsList.appendChild(li);
  }
  reasonsWrap.append(reasonsHeading, reasonsList);

  const adviceWrap = document.createElement("div");
  const adviceHeading = document.createElement("div");
  adviceHeading.className = "verdict-card__section-title";
  adviceHeading.textContent = v.adviceHeading;

  const adviceBox = document.createElement("p");
  adviceBox.className = "verdict-advice";
  adviceBox.textContent = v.advice;

  adviceWrap.append(adviceHeading, adviceBox);

  // Раскрывающийся блок «Подробнее»
  const details = document.createElement("details");
  details.className = "disclosure";
  details.addEventListener("toggle", () => {
    requestAnimationFrame(() => {
      onLayoutChange();
      if (details.open) {
        details.scrollIntoView({ block: "nearest" });
      }
    });
  });

  const summary = document.createElement("summary");
  summary.className = "disclosure__summary";
  summary.dataset.onboardingFocusable = "true";
  summary.append(
    document.createTextNode(v.detailsToggle),
    createIcon("chevronDown", { size: 18, className: "disclosure__chevron" })
  );

  const detailsContent = document.createElement("dl");
  detailsContent.className = "disclosure__content onboarding-details-list";

  for (const row of v.details) {
    const item = document.createElement("div");
    item.className = "onboarding-details-list__row";

    const dt = document.createElement("dt");
    dt.textContent = row.label;

    const dd = document.createElement("dd");
    dd.textContent = row.value;

    item.append(dt, dd);
    detailsContent.appendChild(item);
  }

  details.append(summary, detailsContent);

  body.append(reasonsWrap, adviceWrap, details);
  card.append(header, body);
  return card;
}

/**
 * Запускает одноразовый обзор ИИ-помощника, если он ещё не был пройден.
 */
export function initOnboarding() {
  const state = load();
  if (state.onboardingCompleted) {
    return;
  }

  const data = getOnboardingData();
  const steps = data.steps;
  let currentIndex = 0;
  let rafId = 0;
  let openedMobileMenuForTour = false;
  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  // --- Создаём корневые элементы онбординга ---
  const root = document.createElement("div");
  root.className = "onboarding-root";

  // 1. SVG-оверлей затемнения на 60% с «вырезом» (evenodd)
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "onboarding-backdrop");
  svg.setAttribute("aria-hidden", "true");

  const backdropPath = document.createElementNS(SVG_NS, "path");
  backdropPath.setAttribute("fill-rule", "evenodd");
  backdropPath.setAttribute("class", "onboarding-backdrop__scrim");
  svg.appendChild(backdropPath);

  // 2. Тонкая акцентная рамка вокруг выреза
  const ring = document.createElement("div");
  ring.className = "onboarding-spotlight-ring";
  ring.setAttribute("aria-hidden", "true");
  ring.hidden = true;

  // 3. Временный контейнер демонстрации (мини-превью и демо-вердикт на шагах 2–4)
  const showcase = document.createElement("div");
  showcase.className = "onboarding-showcase";
  showcase.hidden = true;

  // 4. Окно-подсказка ИИ-помощника в стиле чата
  const popover = document.createElement("section");
  popover.className = "onboarding-popover";
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-modal", "true");
  popover.setAttribute("aria-label", data.dialogLabel);
  popover.setAttribute("tabindex", "-1");

  const popHeader = document.createElement("div");
  popHeader.className = "onboarding-popover__header";

  const assistantBadge = document.createElement("div");
  assistantBadge.className = "onboarding-assistant";

  const assistantIcon = document.createElement("span");
  assistantIcon.className = "onboarding-assistant__icon";
  assistantIcon.appendChild(createIcon("sparkles", { size: 16 }));

  const assistantTitle = document.createElement("span");
  assistantTitle.id = "onboarding-title";
  assistantTitle.className = "onboarding-assistant__name";
  assistantTitle.textContent = data.assistantName;

  assistantBadge.append(assistantIcon, assistantTitle);

  const stepCounter = document.createElement("span");
  stepCounter.className = "onboarding-step-counter tabular-nums";

  popHeader.append(assistantBadge, stepCounter);

  // Тонкая шкала прогресса из 5 делений
  const progressBar = document.createElement("div");
  progressBar.className = "onboarding-progress";
  progressBar.setAttribute("aria-hidden", "true");
  const progressSegments = [];
  for (let i = 0; i < steps.length; i += 1) {
    const seg = document.createElement("span");
    seg.className = "onboarding-progress__segment";
    progressSegments.push(seg);
    progressBar.appendChild(seg);
  }

  // Текстовый пузырь в стиле чата (aria-live для скринридеров, текст появляется сразу)
  const messageBox = document.createElement("div");
  messageBox.id = "onboarding-message";
  messageBox.className = "onboarding-chat-bubble";
  messageBox.setAttribute("aria-live", "polite");
  messageBox.setAttribute("aria-atomic", "true");

  const messageText = document.createElement("p");
  messageText.className = "onboarding-chat-bubble__text";
  messageBox.appendChild(messageText);

  // Нижняя панель управления: «Пропустить» и «Далее» / «Начать обучение»
  const actions = document.createElement("div");
  actions.className = "onboarding-popover__actions";

  const skipBtn = document.createElement("button");
  skipBtn.type = "button";
  skipBtn.className = "onboarding-skip";
  skipBtn.textContent = data.skipLabel;

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "btn btn--primary btn--sm onboarding-next";
  nextBtn.textContent = data.nextLabel;

  actions.append(skipBtn, nextBtn);
  popover.append(popHeader, progressBar, messageBox, actions);

  root.append(showcase, svg, ring, popover);
  document.body.appendChild(root);

  /**
   * Если на узком экране (< 768px) на шаге 5 нужно подсветить «Уроки» и «Тест»,
   * аккуратно раскрываем мобильное меню, чтобы пункты стали видны в вырезе.
   */
  function syncMobileNavForStep(step) {
    const menuToggle = document.querySelector(".menu-toggle");
    const mobilePanel = document.getElementById("mobile-nav-panel");
    const isMobile = window.innerWidth < 768;

    if (step.mode === "nav-lessons-test" && isMobile && menuToggle && mobilePanel) {
      if (mobilePanel.hidden) {
        menuToggle.click();
        openedMobileMenuForTour = true;
      }
      return;
    }

    if (openedMobileMenuForTour && menuToggle && mobilePanel && !mobilePanel.hidden) {
      menuToggle.click();
      openedMobileMenuForTour = false;
    }
  }

  /**
   * Находит целевую область подсветки для текущего шага.
   */
  function resolveTargetRect(step) {
    if (step.mode === "center") {
      return null;
    }

    if (step.mode === "preview-link") {
      const el = document.getElementById("onboarding-demo-link");
      return el ? getUnionRect([el]) : null;
    }

    if (step.mode === "preview-file") {
      const el = document.getElementById("onboarding-demo-file");
      return el ? getUnionRect([el]) : null;
    }

    if (step.mode === "preview-verdict") {
      // Измеряем сам видимый контейнер showcase (с учётом max-height и прокрутки),
      // чтобы вырез никогда не наползал на окно подсказки при раскрытии «Подробнее».
      return getUnionRect([showcase]);
    }

    if (step.mode === "nav-lessons-test") {
      const isDesktop = window.innerWidth >= 768;
      const scopeSelector = isDesktop ? ".site-nav" : ".mobile-nav";
      const lessonsLink = document.querySelector(`${scopeSelector} [data-nav-id="lessons"]`);
      const testLink = document.querySelector(`${scopeSelector} [data-nav-id="test"]`);
      const found = [lessonsLink, testLink].filter(Boolean);
      if (found.length > 0) {
        const union = getUnionRect(found);
        if (union) return union;
      }
      // Запасной вариант — блоки «Учись» и «Пройди тест» на главной
      const learnPillar = document.querySelector('[data-pillar-id="learn"]');
      const testPillar = document.querySelector('[data-pillar-id="test"]');
      return getUnionRect([learnPillar, testPillar].filter(Boolean));
    }

    return null;
  }

  /**
   * Размещает окно-подсказку рядом с подсвеченным элементом так,
   * чтобы оно не выходило за пределы экрана и не перекрывало вырез.
   */
  function positionPopover(targetRect) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popRect = popover.getBoundingClientRect();
    const popW = popRect.width;
    const popH = popRect.height;

    if (!targetRect) {
      const left = Math.max(VIEWPORT_MARGIN, Math.round((vw - popW) / 2));
      const top = Math.max(VIEWPORT_MARGIN, Math.round((vh - popH) / 2));
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
      return;
    }

    const cutTop = Math.max(4, targetRect.top - CUTOUT_PADDING);
    const cutLeft = Math.max(4, targetRect.left - CUTOUT_PADDING);
    const cutRight = Math.min(vw - 4, targetRect.right + CUTOUT_PADDING);
    const cutBottom = Math.min(vh - 4, targetRect.bottom + CUTOUT_PADDING);

    const spaceBelow = vh - cutBottom - VIEWPORT_MARGIN;
    const spaceAbove = cutTop - VIEWPORT_MARGIN;
    const spaceRight = vw - cutRight - VIEWPORT_MARGIN;
    const spaceLeft = cutLeft - VIEWPORT_MARGIN;

    let left = Math.round((vw - popW) / 2);
    let top = Math.round((vh - popH) / 2);

    // На десктопе (от 900px), если цель высокая (например, демо-карточка вердикта),
    // ставим подсказку сбоку, чтобы она и карточка стояли рядом без перекрытий.
    const preferSide =
      vw >= 900 &&
      targetRect.height > 240 &&
      (spaceRight >= popW + POPOVER_GAP || spaceLeft >= popW + POPOVER_GAP);

    if (preferSide && spaceRight >= popW + POPOVER_GAP) {
      left = Math.round(cutRight + POPOVER_GAP);
      top = Math.round(cutTop + (cutBottom - cutTop - popH) / 2);
    } else if (preferSide && spaceLeft >= popW + POPOVER_GAP) {
      left = Math.round(cutLeft - POPOVER_GAP - popW);
      top = Math.round(cutTop + (cutBottom - cutTop - popH) / 2);
    } else if (spaceBelow >= popH + POPOVER_GAP) {
      top = Math.round(cutBottom + POPOVER_GAP);
      left = Math.round(cutLeft + (cutRight - cutLeft - popW) / 2);
    } else if (spaceAbove >= popH + POPOVER_GAP) {
      top = Math.round(cutTop - POPOVER_GAP - popH);
      left = Math.round(cutLeft + (cutRight - cutLeft - popW) / 2);
    } else if (spaceRight >= popW + POPOVER_GAP) {
      left = Math.round(cutRight + POPOVER_GAP);
      top = Math.round(cutTop + (cutBottom - cutTop - popH) / 2);
    } else if (spaceLeft >= popW + POPOVER_GAP) {
      left = Math.round(cutLeft - POPOVER_GAP - popW);
      top = Math.round(cutTop + (cutBottom - cutTop - popH) / 2);
    } else {
      // На очень тесных экранах прижимаем к нижней части экрана с отступом
      top = Math.max(VIEWPORT_MARGIN, vh - popH - VIEWPORT_MARGIN);
      left = Math.round((vw - popW) / 2);
    }

    // Жёстко удерживаем окно внутри видимой области экрана
    const clampedLeft = Math.max(VIEWPORT_MARGIN, Math.min(left, vw - popW - VIEWPORT_MARGIN));
    const clampedTop = Math.max(VIEWPORT_MARGIN, Math.min(top, vh - popH - VIEWPORT_MARGIN));

    popover.style.left = `${clampedLeft}px`;
    popover.style.top = `${clampedTop}px`;
  }

  /**
   * Обновляет вырез оверлея, рамку подсветки и положение окна-подсказки.
   */
  function updatePositions() {
    const step = steps[currentIndex];
    if (!step) return;

    syncMobileNavForStep(step);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);

    // На узких экранах (< 900px) ограничиваем высоту демо-карточки вердикта
    // по реальной высоте окна-подсказки, чтобы они никогда не пересекались.
    if (step.mode === "preview-verdict") {
      if (vw < 900) {
        const popH = popover.getBoundingClientRect().height || 240;
        const availableH = Math.max(
          220,
          Math.floor(vh - popH - CUTOUT_PADDING * 2 - POPOVER_GAP - VIEWPORT_MARGIN * 2)
        );
        showcase.style.maxHeight = `${availableH}px`;
      } else {
        showcase.style.maxHeight = `${Math.max(320, vh - 48)}px`;
      }
    } else {
      showcase.style.maxHeight = "";
    }

    const targetRect = resolveTargetRect(step);
    backdropPath.setAttribute("d", buildCutoutPath(vw, vh, targetRect));

    if (targetRect && targetRect.width > 0 && targetRect.height > 0) {
      const x = Math.max(4, Math.round(targetRect.left - CUTOUT_PADDING));
      const y = Math.max(4, Math.round(targetRect.top - CUTOUT_PADDING));
      const w = Math.min(Math.round(targetRect.width + CUTOUT_PADDING * 2), vw - x - 4);
      const h = Math.min(Math.round(targetRect.height + CUTOUT_PADDING * 2), vh - y - 4);

      ring.hidden = false;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.style.width = `${w}px`;
      ring.style.height = `${h}px`;
    } else {
      ring.hidden = true;
    }

    positionPopover(targetRect);
  }

  function schedulePositionUpdate() {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(updatePositions);
  }

  /**
   * Отрисовывает содержимое конкретного шага (0..4).
   */
  function renderStep(index) {
    currentIndex = index;
    const step = steps[currentIndex];

    // Обновляем индикатор «X из 5» и полоску прогресса
    stepCounter.textContent = data.stepCounterTemplate
      .replace("{current}", String(currentIndex + 1))
      .replace("{total}", String(steps.length));

    progressSegments.forEach((seg, idx) => {
      seg.classList.toggle("is-active", idx <= currentIndex);
    });

    // Текст появляется сразу, без анимации «печатающей машинки»
    messageText.textContent = step.message;
    nextBtn.textContent = step.isFinal ? data.finishLabel : data.nextLabel;

    // Управляем временным превью (шаги 2–4)
    if (step.mode === "preview-link" || step.mode === "preview-file") {
      showcase.hidden = false;
      showcase.className = "onboarding-showcase onboarding-showcase--lab";
      if (!showcase.querySelector("#onboarding-demo-link")) {
        showcase.replaceChildren(buildLabPreviewNode(data));
      }
    } else if (step.mode === "preview-verdict") {
      showcase.hidden = false;
      showcase.className = "onboarding-showcase onboarding-showcase--verdict";
      showcase.replaceChildren(buildDemoVerdictNode(data, schedulePositionUpdate));
    } else {
      showcase.hidden = true;
      showcase.replaceChildren();
    }

    // Если открыт шаг 5, прокручиваем наверх, чтобы шапка была на месте
    if (step.mode === "nav-lessons-test" && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    schedulePositionUpdate();
  }

  /**
   * Собирает список интерактивных элементов, доступных по Tab во время онбординга.
   */
  function getFocusableElements() {
    const insidePopover = Array.from(
      popover.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')
    );
    const interactiveInShowcase = Array.from(
      showcase.querySelectorAll('[data-onboarding-focusable="true"]')
    ).filter((el) => el.getBoundingClientRect().width > 0);

    return [...insidePopover, ...interactiveInShowcase];
  }

  /**
   * Если пользователь на последнем шаге кликнет прямо по подсвеченным пунктам
   * меню («Уроки» или «Тест»), также фиксируем завершение обзора.
   * @param {MouseEvent} event
   */
  function handleNavSpotlightClick(event) {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('.site-nav__link, .mobile-nav__link')
    ) {
      save({ onboardingCompleted: true });
    }
  }

  /**
   * Завершает онбординг, навсегда сохраняет флаг onboardingCompleted = true
   * и полностью удаляет элементы обзора со страницы.
   * @param {{ navigateToLessons?: boolean }} [options]
   */
  function finishOnboarding(options = {}) {
    save({ onboardingCompleted: true });

    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", schedulePositionUpdate);
    window.removeEventListener("scroll", schedulePositionUpdate);
    document.removeEventListener("keydown", handleKeydown, true);
    document.removeEventListener("click", handleNavSpotlightClick, true);

    if (openedMobileMenuForTour) {
      const menuToggle = document.querySelector(".menu-toggle");
      const mobilePanel = document.getElementById("mobile-nav-panel");
      if (menuToggle && mobilePanel && !mobilePanel.hidden) {
        menuToggle.click();
      }
      openedMobileMenuForTour = false;
    }

    root.remove();

    if (options.navigateToLessons) {
      window.location.hash = "#/lessons";
      return;
    }

    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus();
    } else {
      const primaryCta = document.getElementById("home-primary-cta");
      if (primaryCta) primaryCta.focus();
    }
  }

  /**
   * Тихая очистка DOM и слушателей при уходе с главной (без изменения флага,
   * если пользователь нажал «Назад» в браузере, не закрывая обзор).
   */
  function destroyOnboarding() {
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", schedulePositionUpdate);
    window.removeEventListener("scroll", schedulePositionUpdate);
    document.removeEventListener("keydown", handleKeydown, true);
    document.removeEventListener("click", handleNavSpotlightClick, true);
    if (openedMobileMenuForTour) {
      const menuToggle = document.querySelector(".menu-toggle");
      const mobilePanel = document.getElementById("mobile-nav-panel");
      if (menuToggle && mobilePanel && !mobilePanel.hidden) {
        menuToggle.click();
      }
      openedMobileMenuForTour = false;
    }
    root.remove();
  }

  /**
   * Клавиатурное управление: Esc закрывает обзор, Tab циклически удерживается внутри окна.
   * @param {KeyboardEvent} event
   */
  function handleKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finishOnboarding();
      return;
    }

    if (event.key === "Tab") {
      const focusables = getFocusableElements();
      if (focusables.length === 0) {
        event.preventDefault();
        popover.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !focusables.includes(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !focusables.includes(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  skipBtn.addEventListener("click", () => {
    finishOnboarding();
  });

  nextBtn.addEventListener("click", () => {
    const step = steps[currentIndex];
    if (step.isFinal) {
      finishOnboarding({ navigateToLessons: true });
      return;
    }
    renderStep(currentIndex + 1);
    nextBtn.focus();
  });

  window.addEventListener("resize", schedulePositionUpdate, { passive: true });
  window.addEventListener("scroll", schedulePositionUpdate, { passive: true });
  document.addEventListener("keydown", handleKeydown, true);
  document.addEventListener("click", handleNavSpotlightClick, true);

  // Показываем первый шаг и переносим фокус внутрь окна подсказки
  renderStep(0);
  requestAnimationFrame(() => {
    updatePositions();
    nextBtn.focus();
  });

  return destroyOnboarding;
}
