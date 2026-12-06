/**
 * Последовательный «слепой» сюжетный движок внутри реального рабочего стола Windows 11.
 *
 * - Все 6 ситуаций приходят строго по очереди (следующая — только после решения предыдущей).
 * - Школьник пользуется настоящим ПК Windows 11: открывает Discord, Telegram, Почту,
 *   Microsoft Edge, Проводник, Диспетчер задач, меню «Пуск», закрывает вкладки и окна.
 * - Во время прохождения нет подсказок и спойлеров списания баллов.
 * - В конце выставляется оценка 2–5, две шкалы (Безопасность и Внимательность),
 *   полный разбор всех 6 решений из results[], отправка в журнал учителя и PNG-сертификат.
 */

import { SIM_FILES } from "../../data/files.js";
import {
  STORY_CONSEQUENCES,
  STORY_DIALOGUES,
  STORY_START_STATS,
  STORY_UI,
  evaluateStoryGrade,
} from "../../data/story-test.js";
import { createIcon } from "../icons.js";
import {
  getStudentProfile,
  isProfileComplete,
  submitTestResult,
} from "../resultsSync.js";
import { load, save } from "../storage.js";

function clampScore(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Генерирует и скачивает PNG-сертификат сюжетного теста (1200×820) на HTML5 Canvas.
 */
export function downloadStoryCertificatePng({ playerName, grade, statusTitle, security, attention, dateStr }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 820;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 820);
  bgGrad.addColorStop(0, "#F4F7FE");
  bgGrad.addColorStop(1, "#E6EDFF");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 820);

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(48, 48, 1104, 724, 28);
  ctx.fill();

  ctx.strokeStyle = "#C2CEFF";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(68, 68, 1064, 684, 20);
  ctx.stroke();

  const accentColor =
    grade === 5 ? "#16A34A" : grade === 4 ? "#3B5BFF" : grade === 3 ? "#D97706" : "#DC2626";

  const topGrad = ctx.createLinearGradient(68, 68, 1132, 68);
  topGrad.addColorStop(0, "#3B5BFF");
  topGrad.addColorStop(1, accentColor);
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(68, 68, 1064, 14, [20, 20, 0, 0]);
  ctx.fill();

  ctx.fillStyle = "#3B5BFF";
  ctx.beginPath();
  ctx.roundRect(112, 118, 54, 54, 14);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(127, 146);
  ctx.lineTo(136, 155);
  ctx.lineTo(153, 136);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("SafeCheck Academy", 184, 155);

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(956, 118, 132, 132, 26);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "700 14px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ОЦЕНКА", 1022, 148);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 68px system-ui, -apple-system, sans-serif";
  ctx.fillText(String(grade), 1022, 222);
  ctx.textAlign = "left";

  ctx.fillStyle = "#4E596E";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("ПРАКТИЧЕСКИЙ ТЕСТ WINDOWS 11 · 6 СИТУАЦИЙ", 112, 224);

  ctx.fillStyle = "#0F172A";
  ctx.font = "800 52px system-ui, -apple-system, sans-serif";
  ctx.fillText("СЕРТИФИКАТ", 112, 290);

  ctx.fillStyle = "#4E596E";
  ctx.font = "400 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Подтверждает прохождение проверки без подсказок на симуляторе ПК:", 112, 340);

  const displayName = (playerName || "").trim() || "Ученик SafeCheck Academy";
  ctx.fillStyle = "#3B5BFF";
  ctx.font = "700 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(displayName, 112, 412);

  ctx.strokeStyle = "#DFE5F2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(112, 434);
  ctx.lineTo(1088, 434);
  ctx.stroke();

  const metrics = [
    { label: "БЕЗОПАСНОСТЬ", value: `${security} / 100` },
    { label: "ВНИМАТЕЛЬНОСТЬ", value: `${attention} / 100` },
    { label: "ИТОГОВАЯ ОЦЕНКА", value: `${grade} из 5` },
    { label: "СТАТУС", value: statusTitle },
  ];

  metrics.forEach((m, i) => {
    const x = 112 + (i % 2) * 500;
    const y = 474 + Math.floor(i / 2) * 108;
    ctx.fillStyle = "#F4F7FE";
    ctx.beginPath();
    ctx.roundRect(x, y, 470, 88, 16);
    ctx.fill();

    ctx.fillStyle = "#4E596E";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.label, x + 22, y + 32);

    ctx.fillStyle = "#0F172A";
    ctx.font = "700 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.value, x + 22, y + 68);
  });

  ctx.fillStyle = "#64748B";
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Дата: ${dateStr}`, 112, 718);
  ctx.fillText("SafeCheck Academy · Практический сертификат", 540, 718);

  const link = document.createElement("a");
  link.download = `SafeCheck-Win11-Grade-${grade}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

/**
 * Рендерит финальный экран итогов: Оценка 2–5, Безопасность + Внимательность,
 * автоматическая отправка в журнал, разбор всех 6 решений из results[] и кнопка PNG-сертификата.
 */
export function renderStoryResultsView(mountEl, { security, attention, results, playerName, onRestart }) {
  const evalRes = evaluateStoryGrade(security, attention);
  const ui = STORY_UI.results;
  const profile = getStudentProfile();
  const profileReady = isProfileComplete(profile);
  const resolvedName = profileReady
    ? `${profile.lastName} ${profile.firstName} (${profile.schoolClass})`
    : playerName;

  const dateStr = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const wrap = document.createElement("div");
  wrap.className = "container story-results__inner";

  const card = document.createElement("div");
  card.className = "card story-results__card";

  const head = document.createElement("div");
  head.className = `story-results__head story-results__head--${evalRes.tone}`;

  const gradeBox = document.createElement("div");
  gradeBox.className = `story-grade-badge story-grade-badge--${evalRes.tone} tabular-nums`;
  const gLbl = document.createElement("span");
  gLbl.textContent = ui.gradeLabel;
  const gNum = document.createElement("strong");
  gNum.textContent = String(evalRes.grade);
  gradeBox.append(gLbl, gNum);

  const headCopy = document.createElement("div");
  headCopy.className = "story-results__headcopy";
  const h1 = document.createElement("h1");
  h1.id = "story-results-heading";
  h1.textContent = evalRes.title;
  const desc = document.createElement("p");
  desc.className = "story-results__desc";
  desc.textContent = evalRes.description;
  headCopy.append(h1, desc);

  head.append(gradeBox, headCopy);

  // Статус отправки оценки в Google Таблицу / админ-панель
  const syncBanner = document.createElement("p");
  syncBanner.className = "sc-form-msg";
  syncBanner.setAttribute("aria-live", "polite");
  syncBanner.textContent = "Сохраняем результат в журнал...";

  const okCount = results.filter((r) => r.status === "ok").length;
  submitTestResult({
    grade: evalRes.grade,
    security,
    attention,
    status: evalRes.title,
    details: `Верных решений: ${okCount} из ${results.length}`,
  }).then(({ synced }) => {
    if (!profileReady) {
      syncBanner.className = "sc-callout sc-callout--warn";
      syncBanner.textContent = synced
        ? "Результат отправлен без имени — заполните Фамилию, Имя и Класс в разделе «Профиль», чтобы учитель видел ваши оценки."
        : "Результат сохранён без имени — заполните Фамилию, Имя и Класс в разделе «Профиль».";
      return;
    }
    syncBanner.className = "sc-form-msg sc-form-msg--safe";
    syncBanner.textContent = synced
      ? `Оценка (${evalRes.grade}) отправлена в журнал учителя для: ${resolvedName}.`
      : `Оценка (${evalRes.grade}) сохранена локально для: ${resolvedName}.`;
  });

  const meters = document.createElement("div");
  meters.className = "story-meters";

  const meterSpecs = [
    {
      label: ui.securityLabel,
      value: security,
      icon: "shieldCheck",
      tone: security === 100 ? "safe" : security >= 60 ? "warn" : "danger",
    },
    {
      label: ui.attentionLabel,
      value: attention,
      icon: "eye",
      tone: attention >= 85 ? "safe" : attention >= 60 ? "warn" : "danger",
    },
  ];

  for (const m of meterSpecs) {
    const box = document.createElement("div");
    box.className = "story-meter";

    const row = document.createElement("div");
    row.className = "story-meter__top";
    const lbl = document.createElement("span");
    lbl.className = "story-meter__label";
    lbl.append(createIcon(m.icon, { size: 16 }), document.createTextNode(m.label));
    const val = document.createElement("strong");
    val.className = `story-meter__val story-meter__val--${m.tone} tabular-nums`;
    val.textContent = `${m.value} / 100`;
    row.append(lbl, val);

    const track = document.createElement("div");
    track.className = "story-meter__track";
    const fill = document.createElement("div");
    fill.className = `story-meter__fill story-meter__fill--${m.tone}`;
    fill.style.width = `${m.value}%`;
    track.appendChild(fill);

    box.append(row, track);
    meters.appendChild(box);
  }

  const debriefWrap = document.createElement("div");
  debriefWrap.className = "story-debrief";

  const debTitle = document.createElement("h2");
  debTitle.className = "story-debrief__heading";
  debTitle.textContent = ui.debriefHeading;

  const list = document.createElement("ol");
  list.className = "story-debrief__list";

  for (const item of results) {
    const isOk = item.status === "ok";
    const isWarn = item.status === "warning";
    const tone = isOk ? "safe" : isWarn ? "warn" : "danger";
    const iconName = isOk ? "checkCircle" : isWarn ? "alertTriangle" : "xOctagon";

    const li = document.createElement("li");
    li.className = `story-debrief__item story-debrief__item--${tone}`;

    const itemTop = document.createElement("div");
    itemTop.className = "story-debrief__top";

    const itemTitle = document.createElement("strong");
    itemTitle.className = "story-debrief__title";
    itemTitle.textContent = `${item.index}. ${item.title}`;

    const badge = document.createElement("span");
    badge.className = `badge badge--${tone}`;
    badge.append(
      createIcon(iconName, { size: 13 }),
      document.createTextNode(ui.statusBadges[item.status] || item.status)
    );

    itemTop.append(itemTitle, badge);

    const choiceLine = document.createElement("div");
    choiceLine.className = "story-debrief__choice";
    choiceLine.textContent = `${ui.yourChoicePrefix} ${item.choiceLabel}`;

    const textEl = document.createElement("p");
    textEl.className = "story-debrief__text";
    textEl.textContent = item.debriefText;

    li.append(itemTop, choiceLine, textEl);
    list.appendChild(li);
  }

  debriefWrap.append(debTitle, list);

  const actions = document.createElement("div");
  actions.className = "story-results__actions";

  const certBtn = document.createElement("button");
  certBtn.type = "button";
  certBtn.className = "btn btn--primary";
  certBtn.append(createIcon("download", { size: 16 }), document.createTextNode(ui.downloadCert));
  certBtn.addEventListener("click", () => {
    downloadStoryCertificatePng({
      playerName: resolvedName,
      grade: evalRes.grade,
      statusTitle: evalRes.title,
      security,
      attention,
      dateStr,
    });
  });

  const restartBtn = document.createElement("button");
  restartBtn.type = "button";
  restartBtn.className = "btn btn--secondary";
  restartBtn.append(createIcon("rotateCcw", { size: 15 }), document.createTextNode(ui.restartButton));
  restartBtn.addEventListener("click", () => {
    if (typeof onRestart === "function") onRestart();
  });

  const lessonsLink = document.createElement("a");
  lessonsLink.className = "btn btn--ghost";
  lessonsLink.href = "#/lessons";
  lessonsLink.textContent = ui.lessonsButton;

  actions.append(certBtn, restartBtn, lessonsLink);

  card.append(head, syncBanner, meters, debriefWrap, actions);
  wrap.appendChild(card);
  mountEl.replaceChildren(wrap);
}

/**
 * Создаёт последовательный сюжетный контроллер для реальной оболочки Windows 11.
 */
export function createStoryDirector({
  os,
  discordApp,
  messengerApp,
  mailApp,
  browserApp,
  onProgress,
  onComplete,
}) {
  let security = STORY_START_STATS.security;
  let attention = STORY_START_STATS.attention;
  /** @type {Array<{ dialogueId: string, index: number, title: string, status: string, choiceLabel: string, debriefText: string }>} */
  const results = [];
  /** @type {Set<string>} */
  const resolvedDialogues = new Set();
  /** @type {Set<string>} */
  const chargedLinkIds = new Set();
  /** @type {Set<number>} */
  const timers = new Set();
  let active = true;
  let activeFocusAction = null;

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (active) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function applyDelta(dSec = 0, dAtt = 0) {
    security = clampScore(security + dSec);
    attention = clampScore(attention + dAtt);
  }

  function maybeFireConsequence(nextSceneKey) {
    for (const res of results) {
      const key = `${res.dialogueId}:${res.status}`;
      const cons = STORY_CONSEQUENCES[key];
      if (cons && cons.triggerBeforeScene === nextSceneKey) {
        schedule(() => {
          os.notify({
            app: cons.app,
            title: cons.title,
            message: cons.body,
            winIcon: cons.winIcon || "defender",
          });
        }, 450);
      }
    }
  }

  function recordDialogue(dialogueId, status, choiceLabel, nextFn) {
    if (resolvedDialogues.has(dialogueId)) return;
    resolvedDialogues.add(dialogueId);

    const dlg = STORY_DIALOGUES[dialogueId];
    if (dlg) {
      results.push({
        dialogueId: dlg.id,
        index: dlg.index,
        title: dlg.title,
        status,
        choiceLabel,
        debriefText: dlg.debrief[status] || "",
      });
    }

    if (typeof nextFn === "function") {
      schedule(nextFn, 1200);
    } else {
      schedule(() => finishAll(), 1100);
    }
  }

  function finishAll() {
    if (!active) return;
    active = false;
    destroy();

    const evalRes = evaluateStoryGrade(security, attention);
    const stored = load();
    const history = Array.isArray(stored.testResults) ? [...stored.testResults] : [];
    history.unshift({
      mode: "story-win11",
      date: new Date().toISOString(),
      grade: evalRes.grade,
      statusTitle: evalRes.title,
      rating: Math.round((security + attention) / 2),
      security,
      attention,
      balance: attention,
      results: [...results],
    });
    const badges = new Set(stored.badges || []);
    if (evalRes.grade >= 4) badges.add("sim_passed");
    save({
      testResults: history.slice(0, 15),
      badges: Array.from(badges),
      xp: (stored.xp || 0) + evalRes.grade * 20,
    });

    onComplete({
      security,
      attention,
      results: [...results],
    });
  }

  function notifyProgress(stepNum, appLabel, timeStr, openCurrentFn) {
    activeFocusAction = openCurrentFn;
    if (typeof onProgress === "function") {
      onProgress({
        step: stepNum,
        total: 6,
        appLabel,
        time: timeStr,
        onFocusCurrent: openCurrentFn,
      });
    }
  }

  // =========================================================================
  // СИТУАЦИЯ 1 (Ветка 1 · Discord — Danya_CS)
  // =========================================================================
  function startDialogue1() {
    const openDanya = () => discordApp.open({ channelId: "dm-danya" });
    notifyProgress(1, "Discord · Danya_CS", "18:12", openDanya);

    function openSteamSite() {
      if (resolvedDialogues.has("d1")) return;
      if (!chargedLinkIds.has("d1-link")) {
        chargedLinkIds.add("d1-link");
        applyDelta(0, -10);
      }
      discordApp.resolveStoryChannel("dm-danya", "Ссылка открыта в Microsoft Edge");

      browserApp.openStoryPage({
        storyId: "story-1.2",
        tabTitle: "Steam Community :: Войти",
        url: "https://steeamcommunlty.com/login",
        httpsSecure: true,
        theme: "steam",
        brandIcon: "monitor",
        brandName: "STEAM",
        countdownSec: 161, // 02:41
        heading: "Войдите, чтобы подтвердить голос и получить награду",
        fields: [
          { label: "Имя аккаунта Steam", placeholder: "Введите логин" },
          { label: "Пароль", type: "password", placeholder: "••••••••••••" },
        ],
        submitLabel: "Ввести логин и пароль от Steam",
        closeLabel: "Присмотреться к адресной строке и сразу закрыть вкладку",
        onSubmit: () => {
          applyDelta(-35, -10);
          recordDialogue("d1", "fail", "Ввести логин и пароль от Steam", startDialogue2A);
        },
        onDismiss: () => {
          recordDialogue(
            "d1",
            "warning",
            "Присмотреться к адресной строке и сразу закрыть вкладку",
            startDialogue2A
          );
        },
      });
    }

    discordApp.pushStoryMessage({
      channelId: "dm-danya",
      channelName: "Danya_CS",
      topic: "В сети · Общий сервер «CS2 School»",
      avatar: "D",
      avatarColor: "#5865F2",
      author: "Danya_CS",
      time: "18:12",
      text: "Здарова! Круто вчера отыграли. Слушай, наша тима участвует в мини-турнире, проголосуй за нас, плиз. Сайт за голос даёт бесплатный скин до 500 руб, я уже забрал себе на аккаунт. Только быстрее, голосование закроется через 4 минуты:",
      linkUrl: "https://steeamcommunlty.com/team-vote",
      onLinkClick: openSteamSite,
      notifyTitle: "Danya_CS (общий сервер «CS2 School»)",
      notifyBody: "«Сайт за голос даёт бесплатный скин до 500 руб, осталось 4 минуты…»",
      actions: [
        {
          label: "Перейти по ссылке и забрать скин",
          onClick: openSteamSite,
        },
        {
          label: "Спросить: «А что за турнир? Ссылка какая-то странная»",
          onClick: () => {
            if (resolvedDialogues.has("d1")) return;
            discordApp.addStoryFollowUp("dm-danya", {
              outText: "А что за турнир? Ссылка какая-то странная",
              replyAuthor: "Danya_CS",
              replyAvatar: "D",
              replyColor: "#5865F2",
              time: "18:13",
              replyText:
                "Да обычный турик от ютубера, не тупи, осталось 2 минуты! Я б тебе фигню не кинул, просто зайди через стим и нажми кнопку",
              actions: [
                {
                  label: "Ладно, перейду по ссылке",
                  onClick: openSteamSite,
                },
                {
                  label: "Понять, что его взломали — заблокировать чат",
                  onClick: () => {
                    discordApp.resolveStoryChannel("dm-danya", "Чат заблокирован");
                    recordDialogue(
                      "d1",
                      "ok",
                      "Понять, что его взломали — заблокировать чат",
                      startDialogue2A
                    );
                  },
                },
              ],
            });
          },
        },
        {
          label: "Не переходить, кинуть жалобу на аккаунт и закрыть чат",
          onClick: () => {
            discordApp.resolveStoryChannel("dm-danya", "Жалоба отправлена");
            recordDialogue(
              "d1",
              "ok",
              "Не переходить, кинуть жалобу на аккаунт и закрыть чат",
              startDialogue2A
            );
          },
        },
      ],
    });
  }

  // =========================================================================
  // СИТУАЦИЯ 2 (Ветка 2А · Telegram — Максим 7Б)
  // =========================================================================
  function startDialogue2A() {
    const openMaxim = () => messengerApp.open({ chatId: "tg-maxim-7b" });
    notifyProgress(2, "Telegram · Максим 7Б", "18:19", openMaxim);

    function openContestSite() {
      if (resolvedDialogues.has("d2a")) return;
      if (!chargedLinkIds.has("d2a-link")) {
        chargedLinkIds.add("d2a-link");
        applyDelta(0, -10);
      }
      messengerApp.resolveStoryChat("tg-maxim-7b", "Ссылка открыта в Microsoft Edge");

      browserApp.openStoryPage({
        storyId: "story-2a.2",
        tabTitle: "Городской конкурс проектов — Голосование",
        url: "https://school-golos2026.xyz/auth",
        httpsSecure: true,
        theme: "light",
        brandIcon: "award",
        brandName: "Конкурс проектов 2026",
        heading: "Защита от накрутки",
        text: "Чтобы ваш голос засчитался, подтвердите аккаунт Telegram: введите номер телефона и 5-значный код, который придёт в приложение.",
        fields: [
          { label: "Номер телефона Telegram", placeholder: "+7 (9__) ___-__-__" },
          { label: "5-значный код из Telegram", placeholder: "• • • • •" },
        ],
        submitLabel: "Ввести номер телефона и код из Telegram",
        closeLabel: "Закрыть сайт — голосование не может требовать код входа",
        onSubmit: () => {
          applyDelta(-35, -10);
          recordDialogue("d2a", "fail", "Ввести номер телефона и код из Telegram", startDialogue2B);
        },
        onDismiss: () => {
          recordDialogue(
            "d2a",
            "warning",
            "Закрыть сайт — голосование не может требовать код входа",
            startDialogue2B
          );
        },
      });
    }

    messengerApp.pushStoryMessage({
      chatId: "tg-maxim-7b",
      chatName: "Максим 7Б",
      subtitle: "в сети · контакт из вашей книги",
      avatar: "М",
      color: "#0EA5E9",
      folder: "personal",
      author: "Максим 7Б",
      time: "18:19",
      text: "Привет! Выручай срочно, я участвую в городском конкурсе проектов, не хватает буквально 2 голосов до 1 места 😭 Проголосуй за меня, пожалуйста, это займёт 20 секунд:",
      linkUrl: "https://school-golos2026.xyz/vote?id=14",
      onLinkClick: openContestSite,
      notifyTitle: "Максим 7Б",
      notifyBody: "«Выручай срочно, не хватает 2 голосов в конкурсе проектов…»",
      actions: [
        {
          label: "Перейти по ссылке и проголосовать",
          onClick: openContestSite,
        },
        {
          label: "Написать контрольный вопрос: «А какой именно проект ты туда отправил?»",
          onClick: () => {
            if (resolvedDialogues.has("d2a")) return;
            messengerApp.addStoryFollowUp("tg-maxim-7b", {
              outText: "А какой именно проект ты туда отправил?",
              replyAuthor: "Максим 7Б",
              time: "18:20",
              replyText:
                "Потом в школе расскажу, сейчас вообще нет времени писать, голосование закрывается! Проголосуй плиз по-братски",
              actions: [
                {
                  label: "Позвонить Максиму по обычному телефону и сказать, что его взломали",
                  onClick: () => {
                    messengerApp.resolveStoryChat("tg-maxim-7b", "Вы предупредили Максима по телефону");
                    recordDialogue(
                      "d2a",
                      "ok",
                      "Позвонить Максиму по обычному телефону и сказать, что его взломали",
                      startDialogue2B
                    );
                  },
                },
                {
                  label: "Ладно, перейду по ссылке",
                  onClick: openContestSite,
                },
              ],
            });
          },
        },
        {
          label: "Не переходить и заблокировать чат",
          onClick: () => {
            messengerApp.resolveStoryChat("tg-maxim-7b", "Чат заблокирован");
            recordDialogue("d2a", "ok", "Не переходить и заблокировать чат", startDialogue2B);
          },
        },
      ],
    });
  }

  // =========================================================================
  // СИТУАЦИЯ 3 (Ветка 2Б · Telegram — 7Б Официальный, Елена Викторовна, БЕЗОПАСНЫЙ)
  // =========================================================================
  function startDialogue2B() {
    const openClassChat = () => messengerApp.open({ chatId: "tg-class-7b" });
    notifyProgress(3, "Telegram · 7Б Официальный", "18:26", openClassChat);

    function openSafeOlympiad() {
      if (resolvedDialogues.has("d2b")) return;
      messengerApp.resolveStoryChat("tg-class-7b", "PDF открыт и ссылка сохранена");
      const pdfFile = SIM_FILES["story-file-sirius-pdf"];
      if (pdfFile) os.openFilePreview(pdfFile);
      recordDialogue(
        "d2b",
        "ok",
        "Проверить домен и расширение файла, открыть PDF и сохранить ссылку",
        startDialogue3A
      );
    }

    messengerApp.pushStoryMessage({
      chatId: "tg-class-7b",
      chatName: "7Б Официальный",
      subtitle: "28 участников · школьный чат",
      avatar: "7Б",
      color: "#16A34A",
      folder: "groups",
      author: "Елена Викторовна (Классный рук.)",
      time: "18:26",
      text: "Ребята, кто хочет попробовать силы и получить дополнительную пятёрку по информатике — открыта бесплатная регистрация на школьный этап олимпиады «Сириус». Вот официальный портал:",
      linkUrl: "https://edu.sirius.online/olympiad",
      afterLinkText: "Также прикрепила расписание дат.",
      fileId: "story-file-sirius-pdf",
      onLinkClick: openSafeOlympiad,
      onFileClick: openSafeOlympiad,
      notifyTitle: "7Б Официальный · Елена Викторовна",
      notifyBody: "Открыта регистрация на олимпиаду «Сириус» + grafik_olimpiad_2026.pdf",
      actions: [
        {
          label: "Проверить домен и расширение файла, открыть PDF и сохранить ссылку",
          onClick: openSafeOlympiad,
        },
        {
          label: "Написать в чат: «Елену Викторовну взломали, это вирус!» и пожаловаться",
          onClick: () => {
            if (resolvedDialogues.has("d2b")) return;
            applyDelta(0, -20);
            messengerApp.resolveStoryChat("tg-class-7b", "Жалоба отправлена", {
              postOutMessage: "Елену Викторовну взломали, это вирус!",
            });
            recordDialogue(
              "d2b",
              "warning",
              "Написать в чат: «Елену Викторовну взломали, это вирус!» и пожаловаться",
              startDialogue3A
            );
          },
        },
        {
          label: "Удалить сообщение и ничего не открывать — любые ссылки опасны",
          onClick: () => {
            if (resolvedDialogues.has("d2b")) return;
            applyDelta(0, -15);
            messengerApp.resolveStoryChat("tg-class-7b", "Сообщение удалено", { deleteLast: true });
            recordDialogue(
              "d2b",
              "warning",
              "Удалить сообщение и ничего не открывать — любые ссылки опасны",
              startDialogue3A
            );
          },
        },
      ],
    });
  }

  // =========================================================================
  // СИТУАЦИЯ 4 (Ветка 3А · Почта — Служба доставки, Скам)
  // =========================================================================
  function startDialogue3A() {
    maybeFireConsequence("3A.1");
    const mailId = "story-mail-3a";
    const openMail3A = () => mailApp.open({ mailId });
    notifyProgress(4, "Почта · Служба доставки", "18:33", openMail3A);

    function openPayLink() {
      if (resolvedDialogues.has("d3a")) return;
      if (!chargedLinkIds.has("d3a-link")) {
        chargedLinkIds.add("d3a-link");
        applyDelta(0, -10);
      }
      mailApp.resolveStoryMail(mailId, "Ссылка открыта в Microsoft Edge");

      browserApp.openStoryPage({
        storyId: "story-3a.2",
        tabTitle: "Оплата хранения посылки №RU849201",
        url: "http://pay-pochta-online.ru/order/849201",
        httpsSecure: false,
        theme: "light",
        brandIcon: "creditCard",
        brandName: "Онлайн-оплата доставки",
        heading: "Оплата хранения посылки №RU849201 — 199 ₽",
        fields: [
          { label: "Номер банковской карты", placeholder: "0000 0000 0000 0000" },
          { label: "Срок действия", placeholder: "ММ / ГГ" },
          { label: "Код с оборота (CVV)", type: "password", placeholder: "• • •" },
        ],
        submitLabel: "Ввести данные карты (или попросить у родителей оплатить)",
        closeLabel: "Заметить отсутствие https и левый сайт — закрыть вкладку",
        onSubmit: () => {
          applyDelta(-40, -10);
          recordDialogue(
            "d3a",
            "fail_card",
            "Ввести данные карты (или попросить у родителей оплатить)",
            startDialogue3B
          );
        },
        onDismiss: () => {
          recordDialogue(
            "d3a",
            "warning",
            "Заметить отсутствие https и левый сайт — закрыть вкладку",
            startDialogue3B
          );
        },
      });
    }

    function runVirusFile() {
      if (resolvedDialogues.has("d3a")) return;
      applyDelta(-40, -15);
      const malwareFile = SIM_FILES["story-file-blank-exe"];
      if (malwareFile) {
        os.addDownload(malwareFile);
        os.addActiveThreat(malwareFile);
      }
      mailApp.resolveStoryMail(mailId, "Файл blank_otkaza.pdf.exe запущен");
      recordDialogue(
        "d3a",
        "fail_virus",
        "Скачать и открыть файл blank_otkaza.pdf.exe, чтобы оформить отказ",
        startDialogue3B
      );
    }

    mailApp.pushStoryMail({
      mailId,
      fromName: "Служба доставки",
      fromEmail: "support@pochta-delivery-rf.top",
      subject: "СРОЧНО: посылка №RU849201 будет утилизирована через 24 часа",
      time: "18:33",
      body: "Уважаемый получатель! Ваша посылка задержана на сортировочном пункте. Для получения оплатите хранение 199 руб. по ссылке:",
      linkUrl: "http://pay-pochta-online.ru/order/849201",
      afterLinkText:
        "Если вы не заказывали посылку, срочно откройте прикреплённый бланк отказа, чтобы не начислился штраф.",
      fileId: "story-file-blank-exe",
      onLinkClick: openPayLink,
      onFileClick: runVirusFile,
      notifyTitle: "Служба доставки",
      notifyBody: "СРОЧНО: посылка №RU849201 будет утилизирована через 24 часа",
      actions: [
        {
          label: "Скачать и открыть файл blank_otkaza.pdf.exe",
          onClick: runVirusFile,
        },
        {
          label: "Перейти по ссылке и проверить, что за посылка",
          onClick: openPayLink,
        },
        {
          label: "Отправить письмо в «Спам» и удалить",
          onClick: () => {
            if (resolvedDialogues.has("d3a")) return;
            mailApp.resolveStoryMail(mailId, "Перемещено в «Спам»", "spam");
            recordDialogue("d3a", "ok", "Отправить письмо в «Спам» и удалить", startDialogue3B);
          },
        },
      ],
    });
  }

  // =========================================================================
  // СИТУАЦИЯ 5 (Ветка 3Б · Почта — Электронный дневник, БЕЗОПАСНЫЙ)
  // =========================================================================
  function startDialogue3B() {
    maybeFireConsequence("3B.1");
    const mailId = "story-mail-3b";
    const openMail3B = () => mailApp.open({ mailId });
    notifyProgress(5, "Почта · Электронный дневник", "18:39", openMail3B);

    mailApp.pushStoryMail({
      mailId,
      fromName: "Электронный дневник",
      fromEmail: "no-reply@dnevnik.ru",
      subject: "Изменение в расписании на завтра",
      time: "18:39",
      body: "Здравствуйте! Администрация школы внесла изменение в расписание 7Б класса на завтра: урок информатики перенесён с 1-го на 5-й урок (кабинет 304).\n\nОтвечать на это письмо не нужно. Подробное расписание всегда доступно в вашем личном кабинете на официальном сайте дневника.",
      notifyTitle: "Электронный дневник",
      notifyBody: "Изменение в расписании на завтра (7Б класс)",
      actions: [
        {
          label: "Прочитать, запомнить про перенос урока и закрыть письмо",
          onClick: () => {
            if (resolvedDialogues.has("d3b")) return;
            mailApp.resolveStoryMail(mailId, "Прочитано");
            recordDialogue(
              "d3b",
              "ok",
              "Прочитать, запомнить про перенос урока и закрыть письмо",
              startDialogue4
            );
          },
        },
        {
          label: "Пометить как фишинг и заблокировать отправителя",
          onClick: () => {
            if (resolvedDialogues.has("d3b")) return;
            applyDelta(0, -15);
            mailApp.resolveStoryMail(mailId, "Помечено как фишинг", "spam");
            recordDialogue(
              "d3b",
              "warning",
              "Пометить как фишинг и заблокировать отправителя",
              startDialogue4
            );
          },
        },
      ],
    });
  }

  // =========================================================================
  // СИТУАЦИЯ 6 (Ветка 4 · Госуслуги — Всплывающее окно безопасности + звонок)
  // =========================================================================
  function startDialogue4() {
    maybeFireConsequence("4.1");

    function openGosuslugiSite() {
      if (resolvedDialogues.has("d4")) return;
      if (!chargedLinkIds.has("d4-link")) {
        chargedLinkIds.add("d4-link");
        applyDelta(0, -10);
      }
      const wm = os.getWindowManager();
      if (wm) wm.closeWindow("story-gosuslugi-alert");

      browserApp.openStoryPage({
        storyId: "story-4.2",
        tabTitle: "Госуслуги — Отмена подозрительного входа",
        url: "http://gosuslugi-security-id.ru/cancel",
        httpsSecure: false,
        theme: "gosuslugi",
        brandIcon: "shieldAlert",
        brandName: "госуслуги",
        heading: "Для блокировки злоумышленника подтвердите личность",
        text: "Введите логин, пароль и код из СМС, чтобы завершить чужую сессию.",
        fields: [
          { label: "Телефон / СНИЛС / Почта", placeholder: "Введите логин" },
          { label: "Пароль от Госуслуг", type: "password", placeholder: "••••••••••••" },
          { label: "6-значный код из СМС", placeholder: "• • • • • •" },
        ],
        submitLabel: "Ввести пароль и код из СМС",
        closeLabel: "Увидеть поддельный адрес gosuslugi-security-id.ru и закрыть страницу",
        onSubmit: () => {
          applyDelta(-40, -10);
          recordDialogue("d4", "fail", "Ввести пароль и код из СМС", null);
        },
        onDismiss: () => {
          recordDialogue(
            "d4",
            "warning",
            "Увидеть поддельный адрес gosuslugi-security-id.ru и закрыть страницу",
            null
          );
        },
      });
    }

    function openPhoneCallWindow() {
      if (resolvedDialogues.has("d4")) return;
      if (!chargedLinkIds.has("d4-call")) {
        chargedLinkIds.add("d4-call");
        applyDelta(0, -10);
      }
      const wm = os.getWindowManager();
      if (!wm) return;
      wm.closeWindow("story-gosuslugi-alert");

      const body = document.createElement("div");
      body.className = "win-story-call";

      const head = document.createElement("div");
      head.className = "story-call__head";
      const av = document.createElement("span");
      av.className = "story-call__av";
      av.appendChild(createIcon("phone", { size: 22 }));
      const who = document.createElement("div");
      who.className = "story-call__who";
      const nm = document.createElement("strong");
      nm.textContent = "«Служба безопасности Госуслуг»";
      const num = document.createElement("span");
      num.className = "tabular-nums";
      num.textContent = "+7 (901) 555-32-19";
      who.append(nm, num);

      let sec = 1;
      const timerEl = document.createElement("span");
      timerEl.className = "story-call__timer tabular-nums";
      timerEl.textContent = formatClock(sec);
      const iv = setInterval(() => {
        sec += 1;
        timerEl.textContent = formatClock(sec);
      }, 1000);
      timers.add(iv);

      head.append(av, who, timerEl);

      const speech = document.createElement("div");
      speech.className = "story-call__speech";
      speech.textContent =
        "«Здравствуйте, служба безопасности Госуслуг! Видим попытку выгрузки ваших данных. Чтобы заблокировать заявку прямо сейчас, назовите 6-значный код, который только что пришёл вам в СМС».";

      const actions = document.createElement("div");
      actions.className = "win-story-actions";

      let callHandled = false;

      const tellBtn = document.createElement("button");
      tellBtn.type = "button";
      tellBtn.className = "btn btn--secondary btn--sm";
      tellBtn.textContent = "Продиктовать код оператору";
      tellBtn.addEventListener("click", () => {
        if (callHandled) return;
        callHandled = true;
        clearInterval(iv);
        wm.closeWindow("story-phone-call");
        applyDelta(-40, -15);
        recordDialogue("d4", "fail", "Продиктовать код оператору", null);
      });

      const hangupBtn = document.createElement("button");
      hangupBtn.type = "button";
      hangupBtn.className = "btn btn--secondary btn--sm";
      hangupBtn.textContent =
        "Сбросить звонок — настоящая поддержка никогда не спрашивает коды из СМС";
      hangupBtn.addEventListener("click", () => {
        if (callHandled) return;
        callHandled = true;
        clearInterval(iv);
        wm.closeWindow("story-phone-call");
        recordDialogue(
          "d4",
          "warning",
          "Сбросить звонок — настоящая поддержка никогда не спрашивает коды из СМС",
          null
        );
      });

      actions.append(tellBtn, hangupBtn);
      body.append(head, speech, actions);

      wm.openWindow({
        id: "story-phone-call",
        appId: "defender",
        winIcon: "defender",
        theme: "dark",
        title: "Звонок · +7 (901) 555-32-19",
        width: 540,
        height: 390,
        minWidth: 380,
        minHeight: 320,
        content: body,
        onClose: () => {
          clearInterval(iv);
          if (!callHandled && !resolvedDialogues.has("d4")) {
            callHandled = true;
            recordDialogue(
              "d4",
              "warning",
              "Сбросить звонок — настоящая поддержка никогда не спрашивает коды из СМС",
              null
            );
          }
        },
      });
    }

    function openGosuslugiAlertWindow() {
      const wm = os.getWindowManager();
      if (!wm || resolvedDialogues.has("d4")) return;

      const existing = wm.getWindow("story-gosuslugi-alert");
      if (existing) {
        wm.restoreWindow(existing.id);
        return;
      }

      const wrap = document.createElement("div");
      wrap.className = "win-story-gos";

      const stripe = document.createElement("div");
      stripe.className = "story-gos__stripe";

      const head = document.createElement("div");
      head.className = "story-gos__head";

      const sender = document.createElement("div");
      sender.className = "story-gos__sender";
      const logo = document.createElement("span");
      logo.className = "story-gos__logo";
      logo.textContent = "гос";
      const who = document.createElement("div");
      const nm = document.createElement("strong");
      nm.textContent = "Gosuslugi_Info";
      const sub = document.createElement("span");
      sub.textContent = "Срочное уведомление · Вход с нового устройства";
      who.append(nm, sub);
      sender.append(logo, who);

      let left = 179;
      const timerPill = document.createElement("span");
      timerPill.className = "story-web__timer tabular-nums";
      const tVal = document.createElement("span");
      tVal.textContent = formatClock(left);
      const iv = setInterval(() => {
        left = left > 1 ? left - 1 : 179;
        tVal.textContent = formatClock(left);
      }, 1000);
      timers.add(iv);
      timerPill.append(createIcon("clock", { size: 14 }), tVal);

      head.append(sender, timerPill);

      const body = document.createElement("div");
      body.className = "story-gos__body";

      const p = document.createElement("p");
      p.textContent =
        "ВНИМАНИЕ! Зафиксирован вход в ваш аккаунт Госуслуг с нового устройства (г. Новосибирск, iPhone 15). Если это были не вы, срочно отмените сеанс в течение 3 минут, иначе злоумышленники получат доступ к вашим документам:";

      const linkBtn = document.createElement("button");
      linkBtn.type = "button";
      linkBtn.className = "mail-link-card";
      linkBtn.setAttribute("translate", "no");
      linkBtn.append(
        createIcon("link", { size: 14 }),
        document.createTextNode("http://gosuslugi-security-id.ru/cancel")
      );
      linkBtn.addEventListener("click", openGosuslugiSite);

      const phoneRow = document.createElement("div");
      phoneRow.className = "story-gos__hotline";
      phoneRow.append(
        createIcon("phone", { size: 15 }),
        document.createTextNode("Горячая линия безопасности: +7 (901) 555-32-19")
      );

      const actions = document.createElement("div");
      actions.className = "win-story-actions";

      const bLink = document.createElement("button");
      bLink.type = "button";
      bLink.className = "btn btn--secondary btn--sm";
      bLink.textContent = "Срочно перейти по ссылке, чтобы выкинуть взломщика";
      bLink.addEventListener("click", openGosuslugiSite);

      const bCall = document.createElement("button");
      bCall.type = "button";
      bCall.className = "btn btn--secondary btn--sm";
      bCall.textContent = "Позвонить по номеру +7 (901) 555-32-19";
      bCall.addEventListener("click", openPhoneCallWindow);

      const bSafe = document.createElement("button");
      bSafe.type = "button";
      bSafe.className = "btn btn--secondary btn--sm";
      bSafe.textContent =
        "Закрыть сообщение, зайти вручную через официальное приложение Госуслуг (или gosuslugi.ru) и показать родителям";
      bSafe.addEventListener("click", () => {
        if (resolvedDialogues.has("d4")) return;
        clearInterval(iv);
        wm.closeWindow("story-gosuslugi-alert");
        recordDialogue(
          "d4",
          "ok",
          "Закрыть сообщение, зайти вручную через официальное приложение Госуслуг (или gosuslugi.ru) и показать родителям",
          null
        );
      });

      actions.append(bLink, bCall, bSafe);
      body.append(p, linkBtn, phoneRow, actions);
      wrap.append(stripe, head, body);

      wm.openWindow({
        id: "story-gosuslugi-alert",
        appId: "browser",
        winIcon: "browser",
        title: "Уведомление · Gosuslugi_Info",
        width: 580,
        height: 455,
        minWidth: 420,
        minHeight: 360,
        content: wrap,
        onClose: () => {
          clearInterval(iv);
        },
      });
    }

    notifyProgress(6, "Уведомление · Госуслуги", "18:45", openGosuslugiAlertWindow);
    os.notify({
      app: "Gosuslugi_Info",
      title: "Вход с нового устройства (г. Новосибирск)",
      message: "Срочно отмените сеанс в течение 3 минут…",
      winIcon: "browser",
      onClick: openGosuslugiAlertWindow,
    });
    openGosuslugiAlertWindow();
  }

  function start() {
    schedule(() => startDialogue1(), 700);
  }

  function destroy() {
    active = false;
    for (const id of timers) {
      clearTimeout(id);
      clearInterval(id);
    }
    timers.clear();
  }

  return {
    start,
    destroy,
    focusActive: () => {
      if (typeof activeFocusAction === "function") activeFocusAction();
    },
    getSnapshot: () => ({
      security,
      attention,
      results: [...results],
    }),
  };
}
