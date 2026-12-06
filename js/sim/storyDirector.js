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
    const val =
