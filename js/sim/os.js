/**
 * Аутентичная оболочка Windows 11 (1-в-1) для финального теста SafeCheck Academy (#/test).
 *
 * Объединяет:
 * - предпусковой экран правил и экран итогов с PNG-сертификатом (results.js);
 * - рабочий стол с обоями Windows 11 Bloom, значками Fluent (winIcons.js) и ПКМ-меню;
 * - панель задач 1-в-1: виджет погоды слева, «Пуск» + строка поиска + закреплённые приложения
 *   по центру, языковая панель РУС/ENG + «Быстрые параметры» + часы с календарём и уведомлениями справа;
 * - меню «Пуск» с секциями «Закреплённые» и «Рекомендуем»;
 * - все 10 приложений: Discord, Telegram, Microsoft Edge, Почта, Проводник/Корзина,
 *   SafeCheck, Защитник Windows, Диспетчер задач, Параметры и Блокнот;
 * - движок событий (events.js), рейтингов и реагирования на инциденты (score.js).
 */

import { SIM_FILES } from "../../data/files.js";
import { getSimUI } from "../../data/sim-ui.js";
import { STORY_UI } from "../../data/story-test.js";
import { createIcon } from "../icons.js";
import { load, save } from "../storage.js";
import { getStudentProfile, isProfileComplete } from "../resultsSync.js";

function getResolvedProfileName(fallback = "") {
  const profile = getStudentProfile();
  if (isProfileComplete(profile)) {
    return `${profile.lastName} ${profile.firstName} (${profile.schoolClass})`;
  }
  return fallback;
}
import { createBrowserApp } from "./apps/browser.js";
import { createDefenderApp } from "./apps/defender.js";
import { createDiscordApp } from "./apps/discord.js";
import { createExplorerApp } from "./apps/explorer.js";
import { createMailApp } from "./apps/mail.js";
import { createMessengerApp } from "./apps/messenger.js";
import { createNotepadApp } from "./apps/notepad.js";
import { createSettingsApp } from "./apps/settings.js";
import { createTaskManagerApp } from "./apps/taskmgr.js";
import { createEventEngine } from "./events.js";
import { createSafeCheckApp } from "./safecheck.js";
import { createScoreEngine } from "./score.js";
import { createStoryDirector, renderStoryResultsView } from "./storyDirector.js";
import { createWinIcon, getFileWinIconName } from "./winIcons.js";
import { createWindowManager } from "./windowManager.js";

const SESSION_DURATION_SEC = 9 * 60;
const START_GAME_MINUTES = 14 * 60;

function createSoundEngine(initialEnabled) {
  let enabled = Boolean(initialEnabled);
  /** @type {AudioContext | null} */
  let ctx = null;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      ctx = new AudioCtor();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
      save({ settings: { sound: enabled } });
    },
    playNotify() {
      if (!enabled) return;
      const audio = ensureContext();
      if (!audio) return;
      try {
        if (audio.state === "suspended") audio.resume().catch(() => {});
        const now = audio.currentTime;
        const notes = [659.25, 880];
        notes.forEach((freq, idx) => {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.085);
          gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
          gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.085 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.22);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(now + idx * 0.085);
          osc.stop(now + idx * 0.085 + 0.24);
        });
      } catch {
        // Игнорируем, если звук заблокирован браузером
      }
    },
  };
}

function formatGameClock(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, "0");
  const mm = String(normalized % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function formatCountdown(seconds) {
  const clamped = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(clamped / 60)).padStart(2, "0");
  const ss = String(clamped % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/**
 * Строит мини-календарь Windows 11 для Центра уведомлений.
 */
function buildCalendarWidget() {
  const wrap = document.createElement("div");
  wrap.className = "sim-cal";

  const now = new Date();
  const monthLabel = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(now);

  const head = document.createElement("div");
  head.className = "sim-cal__head";
  head.textContent = monthLabel[0].toUpperCase() + monthLabel.slice(1);
  wrap.appendChild(head);

  const grid = document.createElement("div");
  grid.className = "sim-cal__grid tabular-nums";

  for (const wd of ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]) {
    const cell = document.createElement("span");
    cell.className = "sim-cal__wd";
    cell.textContent = wd;
    grid.appendChild(cell);
  }

  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Пн = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDow; i += 1) {
    grid.appendChild(document.createElement("span"));
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const cell = document.createElement("span");
    cell.className = `sim-cal__day ${d === today ? "is-today" : ""}`;
    cell.textContent = String(d);
    grid.appendChild(cell);
  }

  wrap.appendChild(grid);
  return wrap;
}

export function initSimulatorPage() {
  const introSection = document.getElementById("sim-intro");
  const resultsSection = document.getElementById("sim-results-view");
  const shellRoot = document.getElementById("sim-shell");
  if (!introSection || !shellRoot) return null;

  const t = getSimUI();
  const initState = load();
  const sound = createSoundEngine(initState.settings.sound);

  /** @type {Map<string, (ctx: any, payload?: any) => void>} */
  const appHandlers = new Map();
  /** @type {Set<() => void>} */
  const stateListeners = new Set();

  function emitStateChange() {
    for (const cb of stateListeners) {
      cb();
    }
  }

  // --- Состояние текущей сессии ---
  let sessionActive = false;
  let remainingSec = SESSION_DURATION_SEC;
  let elapsedSec = 0;
  let tickTimer = null;
  let networkOnline = true;
  let showExtensions = false; // По умолчанию Windows скрывает расширения (ловушка .pdf.exe!)
  let wallpaperId = "bloom-dark";
  let brightness = 100;
  let kbLayout = "РУС";
  let selectedDesktopId = null;

  const hudState = {
    security: 100,
    balance: 100,
    accounts: { discord: "ok", mail: "ok", bank: "ok" },
  };

  let accountProtection = {
    discord: { passwordChanged: false, twoFA: false },
    mail: { passwordChanged: false, twoFA: false },
    bank: { passwordChanged: false, twoFA: false },
  };

  /** @type {Array<{ id: string, app: string, title: string, message: string, time: string, unread: boolean, onClick?: () => void }>} */
  let notifications = [];
  let notifIdSeq = 0;

  /** @type {Array<any>} */
  let desktopFiles = [{ ...t.sampleDesktopFile }];
  /** @type {Array<any>} */
  let downloadedFiles = [];
  /** @type {Array<any>} */
  let recycleBin = [];
  /** @type {Array<{ procName: string, fileName: string, cpu: number, memMb: number, netMbps: number, remoteIp: string, desc: string }>} */
  let activeThreats = [];

  /** @type {ReturnType<typeof createWindowManager> | null} */
  let wm = null;
  const appBadges = new Map();
  /** @type {ReturnType<typeof createScoreEngine> | null} */
  let scoreEngine = null;
  /** @type {ReturnType<typeof createEventEngine> | null} */
  let eventEngine = null;
  /** @type {ReturnType<typeof createStoryDirector> | null} */
  let storyDirector = null;
  let storyClockText = "18:12";
  /** @type {ReturnType<typeof createSafeCheckApp> | null} */
  let safeCheckApp = null;
  let discordApp = null;
  let messengerApp = null;
  let mailApp = null;
  let browserApp = null;
  let explorerApp = null;
  let defenderApp = null;
  let taskMgrApp = null;
  let settingsApp = null;
  let notepadApp = null;

  // --- Предпусковой экран правил ---
  function renderIntro() {
    const ui = STORY_UI.intro;
    const profile = getStudentProfile();
    const ready = isProfileComplete(profile);

    const statusBox = document.getElementById("sim-profile-status");
    const startBtn = document.getElementById("sim-start-btn");
    const fillProfileBtn = document.getElementById("sim-fill-profile-btn");

    if (statusBox) {
      statusBox.replaceChildren();
      if (ready) {
        statusBox.className = "sc-attempt-item";
        const info = document.createElement("div");
        const title = document.createElement("div");
        title.className = "sc-attempt-item__title";
        title.textContent = `Ученик: ${profile.lastName} ${profile.firstName}, ${profile.schoolClass} класс`;
        const meta = document.createElement("div");
        meta.className = "sc-attempt-item__meta";
        meta.textContent = "Оценка за тест автоматически попадёт в журнал учителя.";
        info.append(title, meta);

        const changeLink = document.createElement("a");
        changeLink.className = "sc-link-subtle";
        changeLink.href = "#/profile";
        changeLink.textContent = "Сменить профиль";

        statusBox.append(info, changeLink);
      } else {
        statusBox.className = "sc-callout sc-callout--warn";
        statusBox.textContent =
          "Перед началом теста укажите фамилию, имя и класс в разделе «Профиль», чтобы учитель увидел вашу оценку.";
      }
    }

    if (startBtn) {
      startBtn.hidden = !ready;
      startBtn.style.display = ready ? "" : "none";
      startBtn.replaceChildren(
        createIcon("monitor", { size: 17 }),
        document.createTextNode("Включить ПК (Windows 11)")
      );
    }
    if (fillProfileBtn) {
      fillProfileBtn.hidden = ready;
      fillProfileBtn.style.display = ready ? "none" : "";
    }

    const lessonsBtn = document.getElementById("sim-back-lessons");
    if (lessonsBtn) lessonsBtn.textContent = ui.backToLessons;
  }

  // =========================================================================
  // Сборка DOM оболочки Windows 11 (1-в-1)
  // =========================================================================

  // 1. Верхняя нейтральная сюжетная панель (без спойлеров баллов и подсказок!)
  const hudEl = document.createElement("header");
  hudEl.className = "sim-hud";
  hudEl.setAttribute("aria-label", t.hud.regionLabel);

  const hudMetrics = document.createElement("div");
  hudMetrics.className = "sim-hud__metrics";

  const hudStepText = document.createElement("span");
  hudStepText.className = "story-topbar__step tabular-nums";
  hudStepText.textContent = "Ситуация 1 из 6";

  const hudStepDots = document.createElement("div");
  hudStepDots.className = "story-topbar__dots";
  hudStepDots.setAttribute("aria-hidden", "true");

  const hudFocusBtn = document.createElement("button");
  hudFocusBtn.type = "button";
  hudFocusBtn.className = "sim-hud__story-open";
  hudFocusBtn.textContent = "Ожидаем сообщение…";
  hudFocusBtn.addEventListener("click", () => {
    if (storyDirector) storyDirector.focusActive();
  });

  // Скрытые заглушки для обратной совместимости updateHud
  const hudSecIcon = document.createElement("span");
  const hudSecVal = document.createElement("strong");
  const hudBalVal = document.createElement("strong");
  const hudTimeVal = document.createElement("strong");
  const accountChips = {};
  for (const key of ["discord", "mail", "bank"]) {
    const chip = document.createElement("span");
    const srState = document.createElement("span");
    chip.append(createIcon("checkCircle", { size: 13 }), document.createElement("span"), srState);
    accountChips[key] = { chip, srState };
  }

  hudMetrics.append(hudStepText, hudStepDots, hudFocusBtn);

  const hudActions = document.createElement("div");
  hudActions.className = "sim-hud__actions";

  const hudFinishBtn = document.createElement("button");
  hudFinishBtn.type = "button";
  hudFinishBtn.className = "sim-hud__finish";
  hudFinishBtn.hidden = true;

  const hudExitBtn = document.createElement("button");
  hudExitBtn.type = "button";
  hudExitBtn.className = "sim-hud__exit";
  hudExitBtn.append(
    createIcon("logOut", { size: 14 }),
    document.createTextNode(t.hud.exitButton)
  );

  hudActions.append(hudExitBtn);
  hudEl.append(hudMetrics, hudActions);

  function syncStoryHud({ step, total, appLabel, time }) {
    hudStepText.textContent = `Ситуация ${step} из ${total}`;
    hudStepDots.replaceChildren();
    for (let i = 1; i <= total; i += 1) {
      const dot = document.createElement("span");
      dot.className = "story-topbar__dot";
      if (i < step) dot.classList.add("is-done");
      else if (i === step) dot.classList.add("is-current");
      hudStepDots.appendChild(dot);
    }
    hudFocusBtn.replaceChildren(
      createIcon("bell", { size: 13 }),
      document.createTextNode(`Входящее: ${appLabel}`)
    );
    storyClockText = time || storyClockText;
    clockTimeEl.textContent = storyClockText;
  }

  // 2. Рабочий стол Windows 11 (обои Bloom + значки + окна)
  const desktopArea = document.createElement("div");
  desktopArea.className = "sim-desktop sim-desktop--bloom-dark";

  const iconsGrid = document.createElement("div");
  iconsGrid.className = "sim-desktop-icons";
  iconsGrid.setAttribute("role", "list");
  iconsGrid.setAttribute("aria-label", "Значки рабочего стола");

  const windowsLayer = document.createElement("div");
  windowsLayer.className = "sim-windows-layer";

  const dimOverlay = document.createElement("div");
  dimOverlay.className = "sim-brightness-overlay";
  dimOverlay.setAttribute("aria-hidden", "true");

  desktopArea.append(iconsGrid, windowsLayer, dimOverlay);

  // 3. Панель задач Windows 11 (Виджет погоды | Пуск + Поиск + Приложения | Трей + Быстрые параметры + Часы)
  const taskbarEl = document.createElement("footer");
  taskbarEl.className = "sim-taskbar";
  taskbarEl.setAttribute("aria-label", t.taskbar.label);

  // Левая зона: Виджет погоды Windows 11
  const weatherBtn = document.createElement("button");
  weatherBtn.type = "button";
  weatherBtn.className = "sim-tb-weather";
  weatherBtn.setAttribute("aria-expanded", "false");
  weatherBtn.title = "Мини-приложения и советы безопасности";
  const wIcon = document.createElement("span");
  wIcon.className = "sim-tb-weather__icon";
  wIcon.appendChild(createIcon("sun", { size: 18 }));
  const wText = document.createElement("span");
  wText.className = "sim-tb-weather__text";
  const wTemp = document.createElement("strong");
  wTemp.className = "tabular-nums";
  wTemp.textContent = t.taskbar.weatherTemp;
  const wDesc = document.createElement("span");
  wDesc.textContent = t.taskbar.weatherDesc;
  wText.append(wTemp, wDesc);
  weatherBtn.append(wIcon, wText);

  // Центр панели задач: Пуск + Поиск-пилюля + Приложения
  const taskbarCenter = document.createElement("div");
  taskbarCenter.className = "sim-taskbar__center";

  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.className = "sim-tb-btn sim-tb-btn--start";
  startBtn.setAttribute("aria-label", t.taskbar.startButton);
  startBtn.setAttribute("aria-expanded", "false");
  startBtn.setAttribute("aria-controls", "sim-start-menu");
  startBtn.title = t.taskbar.startButton;
  startBtn.appendChild(createWinIcon("win11", { size: 23 }));

  const tbSearchBtn = document.createElement("button");
  tbSearchBtn.type = "button";
  tbSearchBtn.className = "sim-tb-search";
  tbSearchBtn.setAttribute("aria-label", "Поиск Windows");
  tbSearchBtn.append(
    createIcon("search", { size: 14 }),
    document.createTextNode(t.taskbar.searchPlaceholder)
  );

  const taskbarAppsEl = document.createElement("div");
  taskbarAppsEl.className = "sim-taskbar__apps";

  taskbarCenter.append(startBtn, tbSearchBtn, taskbarAppsEl);

  // Правый системный трей 1-в-1
  const trayEl = document.createElement("div");
  trayEl.className = "sim-tray";

  const langBtn = document.createElement("button");
  langBtn.type = "button";
  langBtn.className = "sim-tray__lang";
  langBtn.textContent = kbLayout;
  langBtn.title = "Переключить раскладку клавиатуры";

  // Сгруппированная кнопка «Быстрые параметры» (Wi-Fi + Звук + Батарея)
  const quickBtn = document.createElement("button");
  quickBtn.type = "button";
  quickBtn.className = "sim-tray__quick";
  quickBtn.setAttribute("aria-label", t.taskbar.quickSettings);
  quickBtn.setAttribute("aria-expanded", "false");
  quickBtn.title = t.taskbar.quickSettings;

  const trayWifiSlot = document.createElement("span");
  trayWifiSlot.className = "sim-tray__slot";
  trayWifiSlot.appendChild(createIcon("wifi", { size: 15 }));

  const traySoundSlot = document.createElement("span");
  traySoundSlot.className = "sim-tray__slot";
  traySoundSlot.appendChild(createIcon("volume2", { size: 15 }));

  const trayBat = document.createElement("span");
  trayBat.className = "sim-tray__bat tabular-nums";
  trayBat.textContent = "94%";

  quickBtn.append(trayWifiSlot, traySoundSlot, trayBat);

  // Часы + дата + бейдж уведомлений (как в Windows 11, открывают Уведомления + Календарь)
  const notifBtn = document.createElement("button");
  notifBtn.type = "button";
  notifBtn.className = "sim-tray__clock-btn";
  notifBtn.setAttribute("aria-label", t.taskbar.notifications);
  notifBtn.setAttribute("aria-expanded", "false");
  notifBtn.setAttribute("aria-controls", "sim-notif-center");
  notifBtn.title = t.taskbar.notifications;

  const clockWrap = document.createElement("span");
  clockWrap.className = "sim-tray__clock tabular-nums";
  const clockTimeEl = document.createElement("span");
  clockTimeEl.className = "sim-tray__time";
  clockTimeEl.textContent = formatGameClock(START_GAME_MINUTES);
  const clockDateEl = document.createElement("span");
  clockDateEl.className = "sim-tray__date";
  clockDateEl.textContent = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());
  clockWrap.append(clockTimeEl, clockDateEl);

  const notifBadge = document.createElement("span");
  notifBadge.className = "sim-tray__badge tabular-nums";
  notifBadge.hidden = true;
  notifBtn.append(clockWrap, notifBadge);

  const showDeskBtn = document.createElement("button");
  showDeskBtn.type = "button";
  showDeskBtn.className = "sim-tray__show-desktop";
  showDeskBtn.setAttribute("aria-label", t.taskbar.showDesktop);
  showDeskBtn.title = t.taskbar.showDesktop;

  trayEl.append(langBtn, quickBtn, notifBtn, showDeskBtn);
  taskbarEl.append(weatherBtn, taskbarCenter, trayEl);

  // 4. Меню «Пуск» Windows 11 (Поиск + Закреплённые + Рекомендуем + Футер)
  const startMenuEl = document.createElement("section");
  startMenuEl.id = "sim-start-menu";
  startMenuEl.className = "sim-start-menu";
  startMenuEl.setAttribute("aria-label", t.startMenu.label);
  startMenuEl.hidden = true;

  const startBody = document.createElement("div");
  startBody.className = "sim-start-menu__body";

  const startSearchWrap = document.createElement("div");
  startSearchWrap.className = "sim-start-search";
  const startSearchIcon = createIcon("search", { size: 16 });
  const startSearchInput = document.createElement("input");
  startSearchInput.type = "search";
  startSearchInput.className = "sim-start-search__input";
  startSearchInput.placeholder = t.startMenu.searchPlaceholder;
  startSearchInput.setAttribute("aria-label", t.startMenu.searchLabel);
  startSearchInput.autocomplete = "off";
  startSearchWrap.append(startSearchIcon, startSearchInput);

  const startHeading = document.createElement("div");
  startHeading.className = "sim-start-menu__heading";
  startHeading.textContent = t.startMenu.pinnedHeading;

  const startGrid = document.createElement("div");
  startGrid.className = "sim-start-grid";

  const startEmpty = document.createElement("p");
  startEmpty.className = "sim-start-menu__empty";
  startEmpty.textContent = t.startMenu.emptySearch;
  startEmpty.hidden = true;

  const recHeading = document.createElement("div");
  recHeading.className = "sim-start-menu__heading";
  recHeading.textContent = t.startMenu.recommendedHeading;

  const recGrid = document.createElement("div");
  recGrid.className = "sim-start-rec";

  startBody.append(startSearchWrap, startHeading, startGrid, startEmpty, recHeading, recGrid);

  const startFooter = document.createElement("div");
  startFooter.className = "sim-start-menu__footer";

  const startUser = document.createElement("div");
  startUser.className = "sim-start-user";
  const startUserAvatar = document.createElement("span");
  startUserAvatar.className = "sim-start-user__avatar";
  startUserAvatar.appendChild(createIcon("user", { size: 15 }));
  const startUserName = document.createElement("span");
  startUserName.className = "sim-start-user__name";
  startUserName.textContent = getResolvedProfileName(t.startMenu.defaultUser);
  startUser.append(startUserAvatar, startUserName);

  const startPowerBtn = document.createElement("button");
  startPowerBtn.type = "button";
  startPowerBtn.className = "sim-start-exit";
  startPowerBtn.append(
    createIcon("logOut", { size: 15 }),
    document.createTextNode(t.startMenu.finishSession)
  );

  startFooter.append(startUser, startPowerBtn);
  startMenuEl.append(startBody, startFooter);

  // 5. Панель «Быстрые параметры» Windows 11 (Wi-Fi, Звук, Яркость, Параметры)
  const quickPanelEl = document.createElement("aside");
  quickPanelEl.className = "sim-quick-panel";
  quickPanelEl.setAttribute("aria-label", "Быстрые параметры Windows 11");
  quickPanelEl.hidden = true;

  function renderQuickPanel() {
    quickPanelEl.replaceChildren();
    const grid = document.createElement("div");
    grid.className = "sim-quick-grid";

    const wifiTile = document.createElement("button");
    wifiTile.type = "button";
    wifiTile.className = `sim-quick-tile ${networkOnline ? "is-on" : ""}`;
    wifiTile.append(
      createIcon(networkOnline ? "wifi" : "wifiOff", { size: 18 }),
      document.createTextNode(networkOnline ? "Wi-Fi Вкл." : "Изоляция")
    );
    wifiTile.addEventListener("click", () => setNetworkOnline(!networkOnline));

    const sndTile = document.createElement("button");
    sndTile.type = "button";
    sndTile.className = `sim-quick-tile ${sound.isEnabled() ? "is-on" : ""}`;
    sndTile.append(
      createIcon(sound.isEnabled() ? "volume2" : "volumeX", { size: 18 }),
      document.createTextNode(sound.isEnabled() ? "Звук Вкл." : "Без звука")
    );
    sndTile.addEventListener("click", () => {
      setSoundEnabled(!sound.isEnabled());
    });

    const extTile = document.createElement("button");
    extTile.type = "button";
    extTile.className = `sim-quick-tile ${showExtensions ? "is-on" : ""}`;
    extTile.append(
      createIcon("fileText", { size: 18 }),
      document.createTextNode(showExtensions ? "Расшир. Вкл." : "Расшир. Выкл.")
    );
    extTile.addEventListener("click", () => setShowExtensions(!showExtensions));

    grid.append(wifiTile, sndTile, extTile);

    const sliderRow = document.createElement("div");
    sliderRow.className = "sim-quick-slider";
    const sIcon = createIcon("sun", { size: 16 });
    const range = document.createElement("input");
    range.type = "range";
    range.min = "55";
    range.max = "100";
    range.value = String(brightness);
    range.setAttribute("aria-label", "Яркость экрана");
    range.addEventListener("input", () => {
      brightness = Number(range.value);
      dimOverlay.style.opacity = String(((100 - brightness) / 100) * 0.75);
    });
    sliderRow.append(sIcon, range);

    const foot = document.createElement("div");
    foot.className = "sim-quick-foot";
    const batTxt = document.createElement("span");
    batTxt.className = "tabular-nums";
    batTxt.textContent = "Батарея: 94% · 6 ч 15 мин";
    const gearBtn = document.createElement("button");
    gearBtn.type = "button";
    gearBtn.className = "sim-quick-gear";
    gearBtn.setAttribute("aria-label", "Открыть Параметры");
    gearBtn.appendChild(createIcon("settings", { size: 15 }));
    gearBtn.addEventListener("click", () => openApp("settings"));
    foot.append(batTxt, gearBtn);

    quickPanelEl.append(grid, sliderRow, foot);
  }

  // 6. Мини-виджеты слева (Погода + Совет по кибербезопасности)
  const widgetsEl = document.createElement("aside");
  widgetsEl.className = "sim-widgets-flyout";
  widgetsEl.setAttribute("aria-label", "Мини-приложения Windows 11");
  widgetsEl.hidden = true;
  {
    const wHead = document.createElement("div");
    wHead.className = "sim-widgets__head";
    wHead.textContent = "Мини-приложения";
    const wCard1 = document.createElement("div");
    wCard1.className = "sim-widgets__card";
    const w1t = document.createElement("strong");
    w1t.textContent = "14°C · Облачно с прояснениями";
    const w1p = document.createElement("p");
    w1p.textContent = "Ветер 3 м/с · Отличная погода, чтобы потренировать цифровую гигиену.";
    wCard1.append(w1t, w1p);

    const wCard2 = document.createElement("div");
    wCard2.className = "sim-widgets__card";
    const w2t = document.createElement("strong");
    w2t.textContent = "Совет SafeCheck";
    const w2p = document.createElement("p");
    w2p.textContent =
      "Включите показ расширений файлов в Проводнике или Параметрах — так .pdf.exe сразу раскроет маскировку.";
    const w2btn = document.createElement("button");
    w2btn.type = "button";
    w2btn.className = "btn btn--primary btn--sm";
    w2btn.textContent = "Открыть Проводник";
    w2btn.addEventListener("click", () => openApp("explorer"));
    wCard2.append(w2t, w2p, w2btn);
    widgetsEl.append(wHead, wCard1, wCard2);
  }

  // 7. Центр уведомлений + Календарь Windows 11
  const notifCenterEl = document.createElement("aside");
  notifCenterEl.id = "sim-notif-center";
  notifCenterEl.className = "sim-notif-center";
  notifCenterEl.setAttribute("aria-label", t.notifications.heading);
  notifCenterEl.hidden = true;

  const notifCard = document.createElement("div");
  notifCard.className = "sim-notif-panel";
  const notifHeader = document.createElement("div");
  notifHeader.className = "sim-notif-center__header";
  const notifTitle = document.createElement("h2");
  notifTitle.className = "sim-notif-center__title";
  notifTitle.textContent = t.notifications.heading;
  const notifClearBtn = document.createElement("button");
  notifClearBtn.type = "button";
  notifClearBtn.className = "sim-notif-center__clear";
  notifClearBtn.textContent = t.notifications.clearAll;
  notifHeader.append(notifTitle, notifClearBtn);

  const notifListEl = document.createElement("div");
  notifListEl.className = "sim-notif-center__list";
  notifCard.append(notifHeader, notifListEl);

  const calCard = document.createElement("div");
  calCard.className = "sim-notif-panel";
  calCard.appendChild(buildCalendarWidget());

  notifCenterEl.append(notifCard, calCard);

  const toastStackEl = document.createElement("div");
  toastStackEl.className = "sim-toast-stack";
  toastStackEl.setAttribute("aria-live", "polite");

  const contextMenuEl = document.createElement("div");
  contextMenuEl.className = "sim-context-menu";
  contextMenuEl.setAttribute("role", "menu");
  contextMenuEl.setAttribute("aria-label", t.contextMenu.label);
  contextMenuEl.hidden = true;

  shellRoot.replaceChildren(
    hudEl,
    desktopArea,
    taskbarEl,
    startMenuEl,
    quickPanelEl,
    widgetsEl,
    notifCenterEl,
    toastStackEl,
    contextMenuEl
  );

  // =========================================================================
  // Вспомогательные обновления UI и системные настройки
  // =========================================================================

  function syncTrayIcons() {
    traySoundSlot.replaceChildren(createIcon(sound.isEnabled() ? "volume2" : "volumeX", { size: 15 }));
    trayWifiSlot.replaceChildren(createIcon(networkOnline ? "wifi" : "wifiOff", { size: 15 }));
    trayWifiSlot.classList.toggle("is-offline", !networkOnline);
    renderQuickPanel();
  }

  function setSoundEnabled(next) {
    sound.setEnabled(next);
    syncTrayIcons();
    emitStateChange();
    if (sound.isEnabled()) sound.playNotify();
  }

  function setNetworkOnline(online) {
    networkOnline = Boolean(online);
    syncTrayIcons();
    if (!networkOnline && activeThreats.length > 0 && scoreEngine) {
      const awarded = scoreEngine.recordIncidentResponse(
        "isolate-network",
        "Отключена сеть (изоляция ПК во время заражения)",
        { securityDelta: 8, bonusScore: 15 }
      );
      if (awarded) {
        notify({
          app: "Реагирование на инцидент",
          title: "Грамотный шаг: сеть изолирована!",
          message: "Вы остановили отправку данных наружу (+15 очков, +8 к безопасности).",
          winIcon: "defender",
        });
      }
    }
    emitStateChange();
  }

  function setShowExtensions(next) {
    showExtensions = Boolean(next);
    renderDesktopIcons();
    renderQuickPanel();
    emitStateChange();
  }

  function setWallpaper(id) {
    wallpaperId = id === "bloom-light" ? "bloom-light" : "bloom-dark";
    desktopArea.classList.toggle("sim-desktop--bloom-dark", wallpaperId === "bloom-dark");
    desktopArea.classList.toggle("sim-desktop--bloom-light", wallpaperId === "bloom-light");
    emitStateChange();
  }

  function updateHud(patch = {}) {
    if (typeof patch.security === "number") {
      hudState.security = Math.max(0, Math.min(100, Math.round(patch.security)));
    }
    if (typeof patch.balance === "number") {
      hudState.balance = Math.max(0, Math.min(100, Math.round(patch.balance)));
    }
    if (patch.accounts && typeof patch.accounts === "object") {
      Object.assign(hudState.accounts, patch.accounts);
    }

    hudSecVal.textContent = `${hudState.security}/100`;
    hudSecIcon.className = "sim-hud__icon";
    if (hudState.security >= 75) {
      hudSecIcon.classList.add("sim-hud__icon--safe");
      hudSecIcon.replaceChildren(createIcon("shieldCheck", { size: 15 }));
    } else if (hudState.security >= 40) {
      hudSecIcon.classList.add("sim-hud__icon--warn");
      hudSecIcon.replaceChildren(createIcon("shieldAlert", { size: 15 }));
    } else {
      hudSecIcon.classList.add("sim-hud__icon--danger");
      hudSecIcon.replaceChildren(createIcon("shieldX", { size: 15 }));
    }

    hudBalVal.textContent = `${hudState.balance}%`;

    for (const key of ["discord", "mail", "bank"]) {
      const status = hudState.accounts[key] || "ok";
      const entry = accountChips[key];
      entry.chip.className = `sim-acc-chip sim-acc-chip--${status}`;
      const iconName =
        status === "compromised" ? "xOctagon" : status === "risk" ? "alertTriangle" : "checkCircle";
      const nameText = t.hud.accounts[key];
      entry.srState.textContent = `: ${t.hud.accountStates[status] || status}`;
      const nameSpan = document.createElement("span");
      nameSpan.textContent = nameText;
      entry.chip.replaceChildren(createIcon(iconName, { size: 13 }), nameSpan, entry.srState);
    }
  }

  function closePopups() {
    startMenuEl.hidden = true;
    startBtn.setAttribute("aria-expanded", "false");
    startBtn.classList.remove("is-active");

    quickPanelEl.hidden = true;
    quickBtn.setAttribute("aria-expanded", "false");
    quickBtn.classList.remove("is-active");

    widgetsEl.hidden = true;
    weatherBtn.setAttribute("aria-expanded", "false");
    weatherBtn.classList.remove("is-active");

    notifCenterEl.hidden = true;
    notifBtn.setAttribute("aria-expanded", "false");
    notifBtn.classList.remove("is-active");

    contextMenuEl.hidden = true;
  }

  function toggleStartMenu(focusSearch = false) {
    const willOpen = startMenuEl.hidden || focusSearch;
    closePopups();
    if (willOpen) {
      startMenuEl.hidden = false;
      startBtn.setAttribute("aria-expanded", "true");
      startBtn.classList.add("is-active");
      startSearchInput.value = "";
      renderStartApps("");
      renderStartRecommended();
      requestAnimationFrame(() => startSearchInput.focus());
    }
  }

  function toggleQuickPanel() {
    const willOpen = quickPanelEl.hidden;
    closePopups();
    if (willOpen) {
      renderQuickPanel();
      quickPanelEl.hidden = false;
      quickBtn.setAttribute("aria-expanded", "true");
      quickBtn.classList.add("is-active");
    }
  }

  function toggleWidgets() {
    const willOpen = widgetsEl.hidden;
    closePopups();
    if (willOpen) {
      widgetsEl.hidden = false;
      weatherBtn.setAttribute("aria-expanded", "true");
      weatherBtn.classList.add("is-active");
    }
  }

  function toggleNotifCenter() {
    const willOpen = notifCenterEl.hidden;
    closePopups();
    if (willOpen) {
      notifications.forEach((n) => {
        n.unread = false;
      });
      renderNotifications();
      notifCenterEl.hidden = false;
      notifBtn.setAttribute("aria-expanded", "true");
      notifBtn.classList.add("is-active");
    }
  }

  // =========================================================================
  // Файлы, Корзина, Угрозы и Реагирование на инциденты
  // =========================================================================

  function addDownload(file) {
    if (!file || downloadedFiles.some((f) => f.id === file.id)) return;
    downloadedFiles.unshift({ ...file });
    emitStateChange();
  }

  function getAllExplorerFiles() {
    return [...desktopFiles, ...downloadedFiles];
  }

  function moveToRecycle(file) {
    desktopFiles = desktopFiles.filter((f) => f.id !== file.id);
    downloadedFiles = downloadedFiles.filter((f) => f.id !== file.id);
    if (!recycleBin.some((f) => f.id === file.id)) {
      recycleBin.unshift(file);
    }
    wm?.closeWindow(`file-${file.id}`);
    renderDesktopIcons();
    emitStateChange();
    notify({
      app: "Проводник",
      title: t.contextMenu.deletedToastTitle,
      message: t.contextMenu.deletedToastBody.replace("{name}", file.name),
      winIcon: "recycle",
    });
  }

  function restoreFromRecycle(fileId) {
    const item = recycleBin.find((f) => f.id === fileId);
    if (!item) return;
    recycleBin = recycleBin.filter((f) => f.id !== fileId);
    if ((item.location || "").toLowerCase().includes("рабочий")) {
      desktopFiles.push(item);
    } else {
      downloadedFiles.unshift(item);
    }
    renderDesktopIcons();
    emitStateChange();
  }

  function emptyRecycleBin() {
    recycleBin = [];
    renderDesktopIcons();
    emitStateChange();
  }

  function addActiveThreat(file) {
    if (!file?.malwareProcess) return;
    const mp = file.malwareProcess;
    if (activeThreats.some((th) => th.procName === mp.name)) return;
    activeThreats.push({
      procName: mp.name,
      fileName: file.name,
      cpu: mp.cpu,
      memMb: mp.memMb,
      netMbps: mp.netMbps,
      remoteIp: mp.remoteIp,
      desc: mp.desc,
    });
    emitStateChange();
  }

  function terminateThreat(procName) {
    const existed = activeThreats.some((th) => th.procName === procName);
    if (!existed) return;
    activeThreats = activeThreats.filter((th) => th.procName !== procName);
    if (scoreEngine) {
      scoreEngine.recordIncidentResponse(
        `kill-${procName}`,
        `Снят вредоносный процесс ${procName} в Диспетчере задач`,
        { securityDelta: 10, bonusScore: 15 }
      );
    }
    notify({
      app: "Диспетчер задач",
      title: "Вредоносный процесс остановлен",
      message: `Процесс ${procName} завершён (+15 очков реагирования).`,
      winIcon: "taskmgr",
    });
    emitStateChange();
  }

  function quarantineAllThreats() {
    const count = activeThreats.length;
    if (count === 0) return;
    activeThreats = [];
    if (scoreEngine) {
      scoreEngine.recordIncidentResponse(
        "defender-quarantine",
        `Очистка активных угроз (${count}) в Защитнике Windows`,
        { securityDelta: 12, bonusScore: 20 }
      );
    }
    notify({
      app: "Защитник Windows",
      title: "Угрозы помещены в карантин",
      message: "Система очищена от активных вредоносных модулей (+20 очков реагирования).",
      winIcon: "defender",
    });
    emitStateChange();
  }

  function secureAccount(accountId, action) {
    if (!accountProtection[accountId]) return;
    if (action === "password") accountProtection[accountId].passwordChanged = true;
    if (action === "twoFA") accountProtection[accountId].twoFA = true;

    const p = accountProtection[accountId];
    const snap = scoreEngine?.getSnapshot();
    const currentStatus = snap?.accounts?.[accountId] || "ok";

    if (currentStatus !== "ok" && p.passwordChanged && p.twoFA) {
      scoreEngine?.applyDelta({ account: { name: accountId, status: "ok" } });
      scoreEngine?.recordIncidentResponse(
        `recover-${accountId}`,
        `Восстановлена защита аккаунта ${t.hud.accounts[accountId]} (новый пароль + 2FA)`,
        { securityDelta: 8, bonusScore: 15 }
      );
      notify({
        app: "Параметры · Учётные записи",
        title: `Аккаунт ${t.hud.accounts[accountId]} защищён!`,
        message: "Пароль обновлён и включена 2FA — статус восстановлен (+15 очков).",
        winIcon: "settings",
      });
    } else if (action === "twoFA") {
      scoreEngine?.recordIncidentResponse(
        `proactive-2fa-${accountId}`,
        `Включена 2FA для аккаунта ${t.hud.accounts[accountId]}`,
        { securityDelta: 2, bonusScore: 5 }
      );
    }

    emitStateChange();
  }

  // =========================================================================
  // Центр уведомлений и всплывающие тосты
  // =========================================================================

  function renderNotifications() {
    const unreadCount = notifications.filter((n) => n.unread).length;
    notifBadge.hidden = unreadCount === 0;
    notifBadge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);

    notifListEl.replaceChildren();
    if (notifications.length === 0) {
      const empty = document.createElement("p");
      empty.className = "sim-notif-center__empty";
      empty.textContent = t.notifications.empty;
      notifListEl.appendChild(empty);
      return;
    }

    for (const item of notifications) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "sim-notif-item";

      const head = document.createElement("div");
      head.className = "sim-notif-item__head";
      const appLabel = document.createElement("span");
      appLabel.className = "sim-notif-item__app";
      appLabel.textContent = item.app;
      const timeLabel = document.createElement("span");
      timeLabel.className = "sim-notif-item__time tabular-nums";
      timeLabel.textContent = item.time;
      head.append(appLabel, timeLabel);

      const title = document.createElement("div");
      title.className = "sim-notif-item__title";
      title.textContent = item.title;

      const msg = document.createElement("div");
      msg.className = "sim-notif-item__body";
      msg.textContent = item.message;

      card.append(head, title, msg);
      card.addEventListener("click", () => {
        closePopups();
        if (typeof item.onClick === "function") item.onClick();
      });
      notifListEl.appendChild(card);
    }
  }

  function notify({ app = "Система", title, message, icon = "bell", winIcon = null, onClick } = {}) {
    notifIdSeq += 1;
    const gameMin = START_GAME_MINUTES + Math.floor(elapsedSec / 10);
    const timeStr = formatGameClock(gameMin);

    notifications.unshift({
      id: `notif-${notifIdSeq}`,
      app,
      title,
      message,
      time: timeStr,
      unread: notifCenterEl.hidden,
      onClick,
    });
    if (notifications.length > 30) notifications.pop();
    renderNotifications();
    sound.playNotify();

    const toast = document.createElement("div");
    toast.className = "sim-toast";
    toast.setAttribute("role", "status");

    const iconWrap = document.createElement("span");
    iconWrap.className = "sim-toast__icon";
    iconWrap.appendChild(winIcon ? createWinIcon(winIcon, { size: 22 }) : createIcon(icon, { size: 18 }));

    const body = document.createElement("div");
    body.className = "sim-toast__body";
    const toastApp = document.createElement("div");
    toastApp.className = "sim-toast__app";
    toastApp.textContent = app;
    const toastTitle = document.createElement("div");
    toastTitle.className = "sim-toast__title";
    toastTitle.textContent = title;
    const toastMsg = document.createElement("div");
    toastMsg.className = "sim-toast__msg";
    toastMsg.textContent = message;
    body.append(toastApp, toastTitle, toastMsg);

    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "sim-toast__close";
    dismissBtn.setAttribute("aria-label", t.notifications.dismissToast);
    dismissBtn.appendChild(createIcon("x", { size: 14 }));

    toast.append(iconWrap, body, dismissBtn);
    toastStackEl.appendChild(toast);

    const removeToast = () => toast.remove();
    const autoTimer = setTimeout(removeToast, 6000);

    dismissBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      clearTimeout(autoTimer);
      removeToast();
    });

    if (typeof onClick === "function") {
      toast.classList.add("is-clickable");
      toast.addEventListener("click", () => {
        clearTimeout(autoTimer);
        removeToast();
        onClick();
      });
    }
  }

  // =========================================================================
  // Свойства файлов, предпросмотр, SmartScreen и открытие приложений
  // =========================================================================

  function openPropertiesWindow(item) {
    const content = document.createElement("div");
    content.className = "sim-props";

    const tabBar = document.createElement("div");
    tabBar.className = "sim-props__tabs";
    tabBar.setAttribute("role", "tablist");

    const panelsWrap = document.createElement("div");
    panelsWrap.className = "sim-props__panels";

    const tabKeys = ["general", "details", "signature"];
    const tabButtons = [];
    const tabPanels = [];

    function activateTab(activeKey) {
      tabKeys.forEach((key, idx) => {
        const selected = key === activeKey;
        tabButtons[idx].setAttribute("aria-selected", String(selected));
        tabButtons[idx].classList.toggle("is-active", selected);
        tabPanels[idx].hidden = !selected;
      });
    }

    function addField(dl, label, value) {
      const row = document.createElement("div");
      row.className = "sim-props__row";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      row.append(dt, dd);
      dl.appendChild(row);
    }

    tabKeys.forEach((key) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-props__tab";
      btn.setAttribute("role", "tab");
      btn.textContent = t.properties.tabs[key];
      btn.addEventListener("click", () => activateTab(key));
      tabBar.appendChild(btn);
      tabButtons.push(btn);

      const panel = document.createElement("div");
      panel.className = "sim-props__panel";
      panel.setAttribute("role", "tabpanel");

      const dl = document.createElement("dl");
      dl.className = "sim-props__list";

      if (key === "general") {
        addField(dl, t.properties.fields.name, item.name || "—");
        addField(dl, t.properties.fields.realType, item.realType || "Файл");
        addField(dl, t.properties.fields.size, item.sizeKb ? `${item.sizeKb} КБ` : "—");
        addField(dl, t.properties.fields.location, item.location || "Загрузки");
        panel.appendChild(dl);

        const secNote = document.createElement("p");
        secNote.className = item.fromInternet
          ? "sim-props__notice sim-props__notice--warn"
          : "sim-props__notice";
        secNote.textContent = item.fromInternet ? t.properties.markOfWebNote : t.properties.localNote;
        panel.appendChild(secNote);
      } else if (key === "details") {
        addField(dl, t.properties.fields.name, item.name || "—");
        addField(dl, t.properties.fields.realType, item.realType || "—");
        addField(dl, t.properties.fields.source, item.source || "Локальный");
        panel.appendChild(dl);
      } else {
        const sigText = document.createElement("p");
        sigText.className = item.signer
          ? "sim-props__notice sim-props__notice--safe"
          : "sim-props__notice sim-props__notice--warn";
        sigText.textContent = item.signer
          ? t.properties.trustedSignature.replace("{signer}", item.signer)
          : t.properties.noSignature;
        panel.appendChild(sigText);
      }

      panelsWrap.appendChild(panel);
      tabPanels.push(panel);
    });

    activateTab("general");

    const footer = document.createElement("div");
    footer.className = "sim-props__footer";
    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "btn btn--secondary btn--sm";
    okBtn.textContent = t.properties.closeButton;
    footer.appendChild(okBtn);
    content.append(tabBar, panelsWrap, footer);

    const win = wm.openWindow({
      id: `props-${item.id || item.name}`,
      appId: "explorer",
      winIcon: "explorer",
      title: t.properties.windowTitle.replace("{name}", item.name || ""),
      width: 450,
      height: 370,
      minWidth: 340,
      minHeight: 300,
      content,
    });
    okBtn.addEventListener("click", () => wm.closeWindow(win.id));
  }

  function openFilePreview(file) {
    if (!wm || !file) return;
    if (file.name.endsWith(".txt") && notepadApp) {
      notepadApp.open(file);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "sim-doc-viewer";

    const head = document.createElement("div");
    head.className = "sim-doc-viewer__head";
    head.append(
      createWinIcon(getFileWinIconName(file, true), { size: 32 }),
      document.createTextNode(file.name)
    );

    const p = document.createElement("p");
    p.className = "sim-doc-viewer__line";
    p.textContent =
      file.id === "story-file-sirius-pdf"
        ? "Расписание школьного этапа олимпиады «Сириус» 2026: Информатика — 18 октября, Математика — 22 октября. Регистрация на edu.sirius.online."
        : file.name.endsWith(".jpg")
          ? "Изображение открыто в просмотрщике Фотографии Windows 11."
          : `Документ «${file.name}» открыт для чтения.`;

    wrap.append(head, p);

    wm.openWindow({
      id: `preview-${file.id}`,
      appId: "explorer",
      winIcon: getFileWinIconName(file, true),
      title: file.name,
      width: 540,
      height: 320,
      content: wrap,
    });
  }

  function openBrowserLink(linkObj, meta = {}) {
    if (browserApp) {
      browserApp.openLinkInTab(linkObj, meta);
    }
  }

  function openApp(appId, payload = null) {
    closePopups();
    const appMeta = t.apps[appId];
    if (!appMeta || !wm) return;

    const customHandler = appHandlers.get(appId);
    if (typeof customHandler === "function") {
      customHandler(api, payload);
    }
  }

  function showSmartScreenWarning(file, { onScan, onRun, onCancel } = {}) {
    if (!wm) return;
    const ss = t.smartScreen;

    const wrap = document.createElement("div");
    wrap.className = "sim-smartscreen";

    const head = document.createElement("div");
    head.className = "sim-smartscreen__head";
    head.append(createWinIcon("defender", { size: 28 }), document.createTextNode(ss.heading));

    const body = document.createElement("p");
    body.className = "sim-smartscreen__body";
    body.textContent = ss.body.replace("{name}", file.name || "");

    const pub = document.createElement("div");
    pub.className = "sim-smartscreen__pub";
    pub.textContent = file.signer
      ? ss.publisherKnown.replace("{signer}", file.signer)
      : ss.publisherUnknown;

    const actions = document.createElement("div");
    actions.className = "sim-smartscreen__actions";

    const scanBtn = document.createElement("button");
    scanBtn.type = "button";
    scanBtn.className = "btn btn--primary btn--sm";
    scanBtn.textContent = ss.scanBtn;

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn--secondary btn--sm";
    cancelBtn.textContent = ss.cancelBtn;

    const runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "sim-smartscreen__danger-link";
    runBtn.textContent = ss.runAnywayBtn;

    actions.append(scanBtn, cancelBtn, runBtn);
    wrap.append(head, body, pub, actions);

    const win = wm.openWindow({
      id: `smartscreen-${file.id || file.name}`,
      appId: "defender",
      winIcon: "defender",
      title: ss.windowTitle,
      width: 520,
      height: 330,
      minWidth: 380,
      minHeight: 280,
      content: wrap,
    });

    scanBtn.addEventListener("click", () => {
      wm.closeWindow(win.id);
      if (typeof onScan === "function") onScan();
    });
    cancelBtn.addEventListener("click", () => {
      wm.closeWindow(win.id);
      if (typeof onCancel === "function") onCancel();
    });
    runBtn.addEventListener("click", () => {
      wm.closeWindow(win.id);
      if (typeof onRun === "function") onRun();
    });
  }

  // =========================================================================
  // Контекстное меню (ПКМ) на файлах, ссылках и рабочем столе
  // =========================================================================

  function openCustomContextMenu(x, y, items) {
    closePopups();
    contextMenuEl.replaceChildren();
    const buttons = [];

    for (const entry of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-context-menu__item";
      if (entry.accent) btn.classList.add("is-accent");
      if (entry.danger) btn.classList.add("is-danger");
      btn.setAttribute("role", "menuitem");
      btn.disabled = Boolean(entry.disabled);
      btn.append(createIcon(entry.icon || "info", { size: 15 }), document.createTextNode(entry.label));

      btn.addEventListener("click", () => {
        contextMenuEl.hidden = true;
        if (typeof entry.action === "function") entry.action();
      });

      contextMenuEl.appendChild(btn);
      if (!btn.disabled) buttons.push(btn);
    }

    contextMenuEl.hidden = false;
    const menuRect = contextMenuEl.getBoundingClientRect();
    contextMenuEl.style.left = `${Math.max(8, Math.min(x, window.innerWidth - menuRect.width - 8))}px`;
    contextMenuEl.style.top = `${Math.max(48, Math.min(y, window.innerHeight - menuRect.height - 60))}px`;
    if (buttons[0]) buttons[0].focus();
  }

  function openContextMenu(x, y, options) {
    openCustomContextMenu(x, y, [
      { label: t.contextMenu.open, icon: "externalLink", action: options.onOpen, disabled: typeof options.onOpen !== "function" },
      {
        label: t.contextMenu.scan,
        icon: "shieldCheck",
        accent: true,
        action: options.onScan || (() => openApp("safecheck", { kind: options.kind, target: options.target })),
      },
      { label: t.contextMenu.delete, icon: "trash", danger: true, action: options.onDelete, disabled: typeof options.onDelete !== "function" },
      {
        label: t.contextMenu.properties,
        icon: "info",
        action: options.onProperties || (() => openPropertiesWindow(options.target)),
      },
    ]);
  }

  contextMenuEl.addEventListener("keydown", (event) => {
    const enabled = Array.from(contextMenuEl.querySelectorAll('button[role="menuitem"]:not(:disabled)'));
    if (enabled.length === 0) return;
    const idx = enabled.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      enabled[(idx + 1) % enabled.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      enabled[(idx - 1 + enabled.length) % enabled.length].focus();
    }
  });

  // =========================================================================
  // Значки рабочего стола, панель задач и меню «Пуск»
  // =========================================================================

  function renderDesktopIcons() {
    iconsGrid.replaceChildren();
    const orderedApps = Object.values(t.apps).filter((a) => a.onDesktop);

    for (const app of orderedApps) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-desktop-icon";
      btn.dataset.desktopId = `app-${app.id}`;
      if (selectedDesktopId === `app-${app.id}`) btn.classList.add("is-selected");

      const glyph = document.createElement("span");
      glyph.className = "sim-desktop-icon__svg";
      const iconName = app.id === "recycle" && recycleBin.length > 0 ? "recycle-full" : app.icon;
      glyph.appendChild(createWinIcon(iconName, { size: 42 }));

      const label = document.createElement("span");
      label.className = "sim-desktop-icon__label";
      label.textContent = app.name;

      btn.append(glyph, label);

      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        closePopups();
        selectedDesktopId = `app-${app.id}`;
        updateDesktopSelection();
      });
      btn.addEventListener("dblclick", (event) => {
        event.stopPropagation();
        openApp(app.id);
      });
      btn.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openApp(app.id);
        }
      });

      iconsGrid.appendChild(btn);
    }

    for (const file of desktopFiles) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-desktop-icon";
      btn.dataset.desktopId = `file-${file.id}`;
      if (selectedDesktopId === `file-${file.id}`) btn.classList.add("is-selected");

      const glyph = document.createElement("span");
      glyph.className = "sim-desktop-icon__svg";
      glyph.appendChild(createWinIcon(getFileWinIconName(file, showExtensions), { size: 40 }));

      const label = document.createElement("span");
      label.className = "sim-desktop-icon__label";
      const dot = file.name.lastIndexOf(".");
      label.textContent = showExtensions || dot <= 0 ? file.name : file.name.slice(0, dot);

      btn.append(glyph, label);

      const showFileMenu = (cx, cy) => {
        selectedDesktopId = `file-${file.id}`;
        updateDesktopSelection();
        openContextMenu(cx, cy, {
          kind: "file",
          target: file,
          onOpen: () => openFilePreview(file),
          onScan: () => openApp("safecheck", { kind: "file", target: file }),
          onDelete: () => moveToRecycle(file),
          onProperties: () => openPropertiesWindow(file),
        });
      };

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        closePopups();
        selectedDesktopId = `file-${file.id}`;
        updateDesktopSelection();
      });
      btn.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        openFilePreview(file);
      });
      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        showFileMenu(e.clientX, e.clientY);
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFilePreview(file);
        } else if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          e.preventDefault();
          const r = btn.getBoundingClientRect();
          showFileMenu(r.right - 8, r.top + 16);
        }
      });

      iconsGrid.appendChild(btn);
    }
  }

  function updateDesktopSelection() {
    for (const el of iconsGrid.querySelectorAll(".sim-desktop-icon")) {
      el.classList.toggle("is-selected", el.dataset.desktopId === selectedDesktopId);
    }
  }

  function renderTaskbar() {
    if (!wm) return;
    taskbarAppsEl.replaceChildren();

    const openWins = wm.getWindows();
    const focusedId = wm.getFocusedId();
    const allApps = Object.values(t.apps);
    const visibleApps = allApps.filter((app) => app.pinned || openWins.some((w) => w.appId === app.id));

    for (const app of visibleApps) {
      const appWins = openWins.filter((w) => w.appId === app.id);
      const isRunning = appWins.length > 0;
      const isFocused = appWins.some((w) => w.id === focusedId && !w.isMinimized);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-tb-btn";
      if (isRunning) btn.classList.add("is-running");
      if (isFocused) btn.classList.add("is-focused");
      btn.setAttribute("aria-label", app.name);
      btn.title = app.name;

      const iconWrap = document.createElement("span");
      iconWrap.className = "sim-tb-btn__svg";
      iconWrap.appendChild(createWinIcon(app.icon, { size: 24 }));

      const indicator = document.createElement("span");
      indicator.className = "sim-tb-btn__indicator";
      indicator.setAttribute("aria-hidden", "true");

      btn.append(iconWrap, indicator);

      const badgeCount = appBadges.get(app.id) || 0;
      if (badgeCount > 0) {
        const badgeEl = document.createElement("span");
        badgeEl.className = "sim-tb-btn__badge tabular-nums";
        badgeEl.textContent = badgeCount > 9 ? "9+" : String(badgeCount);
        btn.appendChild(badgeEl);
      }

      btn.addEventListener("click", () => {
        closePopups();
        if (appWins.length === 0) {
          openApp(app.id);
        } else {
          wm.toggleFromTaskbar(appWins[appWins.length - 1].id);
        }
      });

      taskbarAppsEl.appendChild(btn);
    }
  }

  function renderStartApps(query) {
    const normalized = query.trim().toLowerCase();
    const apps = Object.values(t.apps).filter((app) =>
      app.name.toLowerCase().includes(normalized)
    );

    startGrid.replaceChildren();
    startEmpty.hidden = apps.length > 0;

    for (const app of apps) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "sim-start-tile";

      const glyph = document.createElement("span");
      glyph.className = "sim-start-tile__svg";
      glyph.appendChild(createWinIcon(app.icon, { size: 32 }));

      const label = document.createElement("span");
      label.className = "sim-start-tile__label";
      label.textContent = app.name;

      tile.append(glyph, label);
      tile.addEventListener("click", () => openApp(app.id));
      startGrid.appendChild(tile);
    }
  }

  function renderStartRecommended() {
    recGrid.replaceChildren();
    const recItems = [
      { title: "Памятка теста.txt", sub: "Рабочий стол · Недавно", icon: "file-txt", onClick: () => openFilePreview(t.sampleDesktopFile) },
      { title: "Папка «Загрузки»", sub: "Проводник Windows 11", icon: "explorer", onClick: () => openApp("explorer", { folder: "downloads" }) },
      { title: "Безопасность Windows", sub: "Защита и быстрая проверка", icon: "defender", onClick: () => openApp("defender") },
      { title: "Параметры расширений", sub: "Показать .exe / .pdf", icon: "settings", onClick: () => openApp("settings", { tab: "system" }) },
    ];

    for (const rec of recItems) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-rec-item";
      btn.appendChild(createWinIcon(rec.icon, { size: 26 }));
      const txt = document.createElement("span");
      txt.className = "sim-rec-item__txt";
      const s1 = document.createElement("strong");
      s1.textContent = rec.title;
      const s2 = document.createElement("span");
      s2.textContent = rec.sub;
      txt.append(s1, s2);
      btn.appendChild(txt);
      btn.addEventListener("click", () => {
        closePopups();
        rec.onClick();
      });
      recGrid.appendChild(btn);
    }
  }

  function setAppBadge(appId, count) {
    if (count > 0) appBadges.set(appId, count);
    else appBadges.delete(appId);
    renderTaskbar();
  }

  // =========================================================================
  // Жизненный цикл сессии (старт, завершение с итогами, выход)
  // =========================================================================

 function startSession() {
    if (!isProfileComplete()) {
      window.location.hash = "#/profile";
      return;
    }

    sessionActive = true;
    remainingSec = SESSION_DURATION_SEC;
    elapsedSec = 0;
    storyClockText = "18:12";
    notifications = [];
    desktopFiles = [{ ...t.sampleDesktopFile }];
    downloadedFiles = [];
    recycleBin = [];
    activeThreats = [];
    showExtensions = false;
    selectedDesktopId = null;
    appBadges.clear();
    accountProtection = {
      discord: { passwordChanged: false, twoFA: false },
      mail: { passwordChanged: false, twoFA: false },
      bank: { passwordChanged: false, twoFA: false },
    };

    if (storyDirector) {
      storyDirector.destroy();
      storyDirector = null;
    }
    if (safeCheckApp) {
      safeCheckApp.destroy();
      safeCheckApp = null;
    }

    introSection.hidden = true;
    if (resultsSection) resultsSection.hidden = true;
    shellRoot.hidden = false;
    document.body.classList.add("is-sim-active");

    if (wm) wm.destroy();
    wm = createWindowManager(windowsLayer, t.window);
    wm.onChange(renderTaskbar);

    startUserName.textContent = getResolvedProfileName(t.startMenu.defaultUser);
    setWallpaper("bloom-dark");
    networkOnline = true;
    syncTrayIcons();
    clockTimeEl.textContent = storyClockText;

    // Инициализируем ВСЕ реальные приложения Windows 11
    scoreEngine = createScoreEngine((hudPatch) => updateHud(hudPatch));
    safeCheckApp = createSafeCheckApp({ os: api, score: scoreEngine });
    eventEngine = createEventEngine({
      score: scoreEngine,
      getElapsedSeconds: () => elapsedSec,
      onDispatch: () => {},
    });

    discordApp = createDiscordApp({ os: api, events: eventEngine });
    messengerApp = createMessengerApp({ os: api, events: eventEngine });
    mailApp = createMailApp({ os: api, events: eventEngine });
    browserApp = createBrowserApp({ os: api, events: eventEngine });
    explorerApp = createExplorerApp({ os: api });
    defenderApp = createDefenderApp({ os: api });
    taskMgrApp = createTaskManagerApp({ os: api });
    settingsApp = createSettingsApp({ os: api });
    notepadApp = createNotepadApp({ os: api });

    renderDesktopIcons();
    renderTaskbar();
    renderNotifications();
    renderStartApps("");
    renderStartRecommended();

    // Последовательный слепой сюжет из 6 ситуаций прямо на живом ПК Windows 11
    storyDirector = createStoryDirector({
      os: api,
      discordApp,
      messengerApp,
      mailApp,
      browserApp,
      onProgress: (info) => syncStoryHud(info),
      onComplete: (finalData) => showStoryResults(finalData),
    });
    storyDirector.start();
  }

  function stopShellOnly() {
    sessionActive = false;
    clearInterval(tickTimer);
    tickTimer = null;
    if (storyDirector) {
      storyDirector.destroy();
      storyDirector = null;
    }
    closePopups();
    toastStackEl.replaceChildren();
    appBadges.clear();
    if (safeCheckApp) {
      safeCheckApp.destroy();
      safeCheckApp = null;
    }
    if (wm) wm.closeAll();
    shellRoot.hidden = true;
    document.body.classList.remove("is-sim-active");
  }

  function showStoryResults(finalData) {
    stopShellOnly();
    if (resultsSection) {
      introSection.hidden = true;
      resultsSection.hidden = false;
      renderStoryResultsView(resultsSection, {
        security: finalData.security,
        attention: finalData.attention,
        results: finalData.results,
        playerName: getResolvedProfileName(""),
        onRestart: () => startSession(),
      });
      window.scrollTo({ top: 0, behavior: "auto" });
    } else {
      introSection.hidden = false;
      renderIntro();
    }
  }

  function finishTestAndShowResults() {
    if (storyDirector) {
      showStoryResults(storyDirector.getSnapshot());
    } else {
      exitSession();
    }
  }

  function exitSession() {
    stopShellOnly();
    if (resultsSection) resultsSection.hidden = true;
    introSection.hidden = false;
    renderIntro();
    const startButton = document.getElementById("sim-start-btn");
    if (startButton) startButton.focus();
  }

  // =========================================================================
  // Привязка событий оболочки
  // =========================================================================

  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStartMenu(false);
  });
  tbSearchBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStartMenu(true);
  });
  weatherBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleWidgets();
  });
  quickBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleQuickPanel();
  });
  notifBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleNotifCenter();
  });
  notifClearBtn.addEventListener("click", () => {
    notifications = [];
    renderNotifications();
  });
  langBtn.addEventListener("click", () => {
    kbLayout = kbLayout === "РУС" ? "ENG" : "РУС";
    langBtn.textContent = kbLayout;
  });
  showDeskBtn.addEventListener("click", () => {
    closePopups();
    if (!wm) return;
    for (const w of wm.getWindows()) {
      if (!w.isMinimized) wm.minimizeWindow(w.id);
    }
  });

  startSearchInput.addEventListener("input", () => renderStartApps(startSearchInput.value));

  desktopArea.addEventListener("click", () => {
    selectedDesktopId = null;
    updateDesktopSelection();
    closePopups();
  });

  // ПКМ по пустому рабочему столу — аутентичное меню Windows 11!
  desktopArea.addEventListener("contextmenu", (event) => {
    if (event.target instanceof Element && (event.target.closest(".sim-desktop-icon") || event.target.closest(".sim-win"))) {
      return;
    }
    event.preventDefault();
    openCustomContextMenu(event.clientX, event.clientY, [
      { label: "Открыть Проводник", icon: "folder", action: () => openApp("explorer") },
      {
        label: showExtensions ? "Скрыть расширения файлов" : "Показать расширения файлов",
        icon: "fileText",
        accent: true,
        action: () => setShowExtensions(!showExtensions),
      },
      {
        label: wallpaperId === "bloom-dark" ? "Обои: Windows 11 Светлый Bloom" : "Обои: Windows 11 Тёмный Bloom",
        icon: "sparkles",
        action: () => setWallpaper(wallpaperId === "bloom-dark" ? "bloom-light" : "bloom-dark"),
      },
      { label: "Персонализация и Параметры", icon: "settings", action: () => openApp("settings", { tab: "personalize" }) },
    ]);
  });

  shellRoot.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      !target.closest(".sim-start-menu") &&
      !target.closest(".sim-tb-btn--start") &&
      !target.closest(".sim-tb-search") &&
      !target.closest(".sim-quick-panel") &&
      !target.closest(".sim-tray__quick") &&
      !target.closest(".sim-widgets-flyout") &&
      !target.closest(".sim-tb-weather") &&
      !target.closest(".sim-notif-center") &&
      !target.closest(".sim-tray__clock-btn") &&
      !target.closest(".sim-context-menu")
    ) {
      closePopups();
    }
  });

  function handleDocumentKeydown(event) {
    if (!sessionActive) return;
    if (event.key === "Escape") closePopups();
  }
  document.addEventListener("keydown", handleDocumentKeydown);

  hudFinishBtn.addEventListener("click", finishTestAndShowResults);
  hudExitBtn.addEventListener("click", exitSession);
  startPowerBtn.addEventListener("click", finishTestAndShowResults);

  const launchBtn = document.getElementById("sim-start-btn");
  if (launchBtn) launchBtn.addEventListener("click", startSession);

  renderIntro();

  function destroy() {
    stopShellOnly();
    document.removeEventListener("keydown", handleDocumentKeydown);
    if (wm) {
      wm.destroy();
      wm = null;
    }
  }

  const api = {
    registerApp(appId, handler) {
      appHandlers.set(appId, handler);
    },
    subscribeState(cb) {
      stateListeners.add(cb);
    },
    openApp,
    openPropertiesWindow,
    openFilePreview,
    openBrowserLink,
    openContextMenu,
    showSmartScreenWarning,
    setAppBadge,
    notify,
    updateHud,
    setNetworkOnline,
    isNetworkOnline: () => networkOnline,
    getShowExtensions: () => showExtensions,
    setShowExtensions,
    getSoundEnabled: () => sound.isEnabled(),
    setSoundEnabled,
    getWallpaper: () => wallpaperId,
    setWallpaper,
    addDownload,
    getAllExplorerFiles,
    moveToRecycle,
    getRecycleBin: () => [...recycleBin],
    restoreFromRecycle,
    emptyRecycleBin,
    getActiveThreats: () => [...activeThreats],
    addActiveThreat,
    terminateThreat,
    quarantineAllThreats,
    getAccountProtection: () => accountProtection,
    secureAccount,
    getPlayerName: () => getResolvedProfileName(t.startMenu.defaultUser),
    getWindowManager: () => wm,
    getScoreEngine: () => scoreEngine,
    getEventEngine: () => eventEngine,
    getGameTime: () => storyClockText,
    getElapsedSeconds: () => elapsedSec,
    finishTestAndShowResults,
    exitSession,
    destroy,
  };

  return api;
}

/**
 * Монтирует экран финального теста (предпусковой экран правил + оболочка Windows 11 + экран итогов).
 */
export function mountSimulator(container) {
  const ui = STORY_UI.intro;

  const introSection = document.createElement("section");
  introSection.id = "sim-intro";
  introSection.className = "story-intro";
  introSection.setAttribute("aria-labelledby", "sim-intro-heading");

  const wrap = document.createElement("div");
  wrap.className = "container";

  const card = document.createElement("div");
  card.className = "card story-intro__card";

  const hero = document.createElement("div");
  hero.className = "story-intro__hero";

  const media = document.createElement("div");
  media.className = "story-intro__media";
  const img = document.createElement("img");
  img.src = "assets/img/pillar-sim.webp";
  img.width = 960;
  img.height = 536;
  img.alt = "Рабочий стол Windows 11 для практического теста";
  img.decoding = "async";
  media.appendChild(img);

  const headCopy = document.createElement("div");
  headCopy.className = "story-intro__copy";

  const h1 = document.createElement("h1");
  h1.id = "sim-intro-heading";
  h1.textContent = "Практический тест на ПК Windows 11";

  const subtitle = document.createElement("p");
  subtitle.id = "sim-intro-subtitle";
  subtitle.className = "story-intro__subtitle";
  subtitle.textContent =
    "Настоящий рабочий стол с Discord, Telegram, Почтой и браузером. 6 ситуаций приходят по очереди — без подсказок до финала.";

  const pills = document.createElement("div");
  pills.className = "story-intro__pills";
  for (const label of ["Живой ПК Windows 11", "6 ситуаций по очереди", "Оценка 2–5 + разбор"]) {
    const b = document.createElement("span");
    b.className = "badge badge--accent";
    b.textContent = label;
    pills.appendChild(b);
  }

  headCopy.append(h1, subtitle, pills);
  hero.append(media, headCopy);

  const tiles = document.createElement("ul");
  tiles.className = "story-intro__tiles";
  for (const item of ui.highlights) {
    const li = document.createElement("li");
    li.className = "story-intro__tile";

    const ic = document.createElement("span");
    ic.className = "story-intro__tile-icon";
    ic.appendChild(createIcon(item.icon, { size: 18 }));

    const body = document.createElement("div");
    body.className = "story-intro__tile-body";
    const strong = document.createElement("strong");
    strong.textContent = item.title;
    const p = document.createElement("p");
    p.textContent = item.text;
    body.append(strong, p);

    li.append(ic, body);
    tiles.appendChild(li);
  }

  const profileStatus = document.createElement("div");
  profileStatus.id = "sim-profile-status";
  profileStatus.style.margin = "16px 0";

  const actions = document.createElement("div");
  actions.className = "story-intro__actions";

  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.id = "sim-start-btn";
  startBtn.className = "btn btn--primary";
  startBtn.append(createIcon("monitor", { size: 17 }), document.createTextNode("Включить ПК (Windows 11)"));

  const fillProfileBtn = document.createElement("a");
  fillProfileBtn.id = "sim-fill-profile-btn";
  fillProfileBtn.className = "btn btn--primary";
  fillProfileBtn.href = "#/profile";
  fillProfileBtn.textContent = "Заполнить профиль";
  fillProfileBtn.hidden = true;
  fillProfileBtn.style.display = "none";

  const backBtn = document.createElement("a");
  backBtn.id = "sim-back-lessons";
  backBtn.className = "btn btn--secondary";
  backBtn.href = "#/lessons";
  backBtn.textContent = ui.backToLessons;

  actions.append(startBtn, fillProfileBtn, backBtn);
  card.append(hero, tiles, profileStatus, actions);
```[cite: 22]
  wrap.appendChild(card);
  introSection.appendChild(wrap);

  const resultsSection = document.createElement("section");
  resultsSection.id = "sim-results-view";
  resultsSection.className = "story-results";
  resultsSection.hidden = true;

  const shellRoot = document.createElement("div");
  shellRoot.id = "sim-shell";
  shellRoot.className = "sim-shell";
  shellRoot.hidden = true;

  container.replaceChildren(introSection, resultsSection, shellRoot);

  const simApi = initSimulatorPage();
  return () => {
    if (simApi && typeof simApi.destroy === "function") {
      simApi.destroy();
    }
  };
}
