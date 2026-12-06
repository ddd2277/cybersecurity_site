/**
 * Экран итогов финального теста Windows 11 + генератор сертификата PNG на HTML5 Canvas.
 *
 * Показывает:
 * - итоговый рейтинг (/100), оценку (2–5), Безопасность ПК, Аккаунты, Баланс осторожности и Бонус реагирования;
 * - автоматическую отправку результата в журнал администратора;
 * - полный журнал решений с разбором пропущенных признаков простыми словами;
 * - скачивание красивого сертификата SafeCheck Academy в формате PNG без внешних библиотек.
 */

import { createIcon } from "../icons.js";
import {
  submitTestResult,
  getStudentProfile,
  isProfileComplete,
} from "../resultsSync.js";

/**
 * Переводит итоговый рейтинг (/100) в школьную оценку от 2 до 5.
 * @param {number} rating
 */
export function getSchoolGrade(rating) {
  if (rating >= 88) return 5;
  if (rating >= 70) return 4;
  if (rating >= 50) return 3;
  return 2;
}

/**
 * Определяет ранг по итоговому рейтингу теста.
 * @param {number} rating
 */
export function getTestRank(rating) {
  if (rating >= 88) return { title: "Эксперт кибербезопасности", tone: "safe" };
  if (rating >= 70) return { title: "Уверенный защитник", tone: "safe" };
  if (rating >= 50) return { title: "Внимательный пользователь", tone: "warn" };
  return { title: "Нужна дополнительная практика", tone: "danger" };
}

/**
 * Рисует сертификат SafeCheck Academy на HTML5 Canvas (1200×820) и запускает локальную загрузку PNG.
 * @param {{ playerName: string, rating: number, security: number, balance: number, dateStr: string, rankTitle: string }} info
 */
export function downloadCertificatePng(info) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 820;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Светлый чистый фон с мягким кобальтовым акцентом
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 820);
  bgGrad.addColorStop(0, "#F4F7FE");
  bgGrad.addColorStop(1, "#E8EEFF");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 820);

  // Белая карточка-бланк
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(48, 48, 1104, 724, 28);
  ctx.fill();

  // Внешняя тонкая рамка
  ctx.strokeStyle = "#C2CEFF";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(68, 68, 1064, 684, 20);
  ctx.stroke();

  // Верхняя фирменная полоса SafeCheck Academy
  const topGrad = ctx.createLinearGradient(68, 68, 1132, 68);
  topGrad.addColorStop(0, "#3B5BFF");
  topGrad.addColorStop(1, "#0EA5E9");
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(68, 68, 1064, 14, [20, 20, 0, 0]);
  ctx.fill();

  // Логотип-щит
  ctx.fillStyle = "#3B5BFF";
  ctx.beginPath();
  ctx.roundRect(112, 120, 56, 56, 14);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(128, 149);
  ctx.lineTo(137, 158);
  ctx.lineTo(154, 139);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("SafeCheck Academy", 186, 157);

  ctx.fillStyle = "#4E596E";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("ФИНАЛЬНЫЙ ТЕСТ · СИМУЛЯЦИЯ WINDOWS 11", 112, 226);

  // Главный заголовок сертификата
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 54px system-ui, -apple-system, sans-serif";
  ctx.fillText("СЕРТИФИКАТ", 112, 294);

  ctx.fillStyle = "#4E596E";
  ctx.font = "400 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Подтверждает успешное прохождение практической проверки по кибербезопасности:", 112, 344);

  // Имя участника
  const displayName = (info.playerName || "").trim() || "Ученик SafeCheck Academy";
  ctx.fillStyle = "#3B5BFF";
  ctx.font = "700 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(displayName, 112, 418);

  // Подчёркивание имени
  ctx.strokeStyle = "#DFE5F2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(112, 438);
  ctx.lineTo(1088, 438);
  ctx.stroke();

  // Блоки показателей
  const metrics = [
    { label: "ИТОГОВЫЙ РЕЙТИНГ", value: `${info.rating} / 100` },
    { label: "БЕЗОПАСНОСТЬ ПК", value: `${info.security} / 100` },
    { label: "БАЛАНС ОСТОРОЖНОСТИ", value: `${info.balance}%` },
    { label: "УРОВЕНЬ", value: info.rankTitle },
  ];

  metrics.forEach((m, i) => {
    const x = 112 + (i % 2) * 500;
    const y = 478 + Math.floor(i / 2) * 108;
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

  // Нижняя строка с датой
  ctx.fillStyle = "#64748B";
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Дата прохождения: ${info.dateStr}`, 112, 718);
  ctx.fillText("SafeCheck Academy · Локальный сертификат", 540, 718);

  const link = document.createElement("a");
  link.download = `SafeCheck-Certificate-${info.rating}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

/**
 * Рендерит экран результатов теста с журналом решений и кнопкой скачивания сертификата.
 * @param {HTMLElement} mountEl
 * @param {{
 *   snapshot: any,
 *   playerName: string,
 *   onRestart: () => void,
 *   onBackToLessons: () => void
 * }} opts
 */
export function renderResultsScreen(mountEl, { snapshot, playerName, onRestart, onBackToLessons }) {
  mountEl.replaceChildren();

  const rank = getTestRank(snapshot.finalRating);
  const schoolGrade = getSchoolGrade(snapshot.finalRating);
  const accOkCount = Object.values(snapshot.accounts).filter((s) => s === "ok").length;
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
  wrap.className = "container sim-results";

  const card = document.createElement("div");
  card.className = "card sim-results__card";

  // Шапка с итоговым вердиктом
  const head = document.createElement("div");
  head.className = `sim-results__head sim-results__head--${rank.tone}`;

  const iconBox = document.createElement("span");
  iconBox.className = "sim-results__icon";
  iconBox.appendChild(createIcon(rank.tone === "safe" ? "award" : "shieldAlert", { size: 28 }));

  const headCopy = document.createElement("div");
  const h1 = document.createElement("h1");
  h1.className = "sim-results__title";
  h1.textContent = `Итог теста: ${snapshot.finalRating} из 100 · Оценка ${schoolGrade}`;
  const sub = document.createElement("p");
  sub.className = "sim-results__rank";
  sub.textContent = `${rank.title} · ${dateStr}`;
  headCopy.append(h1, sub);
  head.append(iconBox, headCopy);

  // Статус отправки оценки администратору
  const syncBanner = document.createElement("p");
  syncBanner.className = "sc-form-msg";
  syncBanner.setAttribute("aria-live", "polite");
  syncBanner.textContent = "Сохраняем результат в журнал...";

  submitTestResult({
    grade: schoolGrade,
    security: snapshot.security,
    attention: snapshot.balance,
    status: `${rank.title} (${snapshot.finalRating}/100)`,
    details: `Аккаунты: ${accOkCount}/3, Решений: ${snapshot.log.length}`,
  }).then(({ synced }) => {
    if (!profileReady) {
      syncBanner.className = "sc-callout sc-callout--warn";
      syncBanner.textContent =
        "Результат сохранён без имени — заполните Фамилию, Имя и Класс в разделе «Профиль», чтобы учитель видел ваши оценки.";
      return;
    }
    syncBanner.className = "sc-form-msg sc-form-msg--safe";
    syncBanner.textContent = synced
      ? `Оценка (${schoolGrade}) отправлена в журнал учителя для: ${resolvedName}.`
      : `Оценка (${schoolGrade}) сохранена локально для: ${resolvedName}.`;
  });

  // 4 крупных показателя
  const stats = document.createElement("div");
  stats.className = "sim-results__stats";

  for (const s of [
    { label: "Безопасность ПК", val: `${snapshot.security}/100` },
    { label: "Защита аккаунтов", val: `${accOkCount} из 3` },
    { label: "Баланс осторожности", val: `${snapshot.balance}%` },
    { label: "Реагирование на инциденты", val: `+${snapshot.incidentBonus} XP` },
  ]) {
    const box = document.createElement("div");
    box.className = "sim-results__stat";
    const lbl = document.createElement("span");
    lbl.textContent = s.label;
    const val = document.createElement("strong");
    val.className = "tabular-nums";
    val.textContent = s.val;
    box.append(lbl, val);
    stats.appendChild(box);
  }

  // Действия (скачать сертификат, пройти ещё раз, к урокам)
  const actions = document.createElement("div");
  actions.className = "sim-results__actions";

  const certBtn = document.createElement("button");
  certBtn.type = "button";
  certBtn.className = "btn btn--primary";
  certBtn.append(createIcon("download", { size: 18 }), document.createTextNode("Скачать сертификат (PNG)"));
  certBtn.addEventListener("click", () => {
    downloadCertificatePng({
      playerName: resolvedName,
      rating: snapshot.finalRating,
      security: snapshot.security,
      balance: snapshot.balance,
      dateStr,
      rankTitle: rank.title,
    });
  });

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn btn--secondary";
  retryBtn.textContent = "Пройти симуляцию заново";
  retryBtn.addEventListener("click", onRestart);

  const lessonsBtn = document.createElement("a");
  lessonsBtn.className = "btn btn--secondary";
  lessonsBtn.href = "#/lessons";
  lessonsBtn.textContent = "Вернуться к урокам";
  lessonsBtn.addEventListener("click", () => {
    if (typeof onBackToLessons === "function") onBackToLessons();
  });

  actions.append(certBtn, retryBtn, lessonsBtn);

  // Бонусы реагирования на инциденты (если были)
  if (snapshot.incidentActions.length > 0) {
    const incBox = document.createElement("div");
    incBox.className = "sim-results__incidents";
    const incH = document.createElement("h2");
    incH.textContent = "Грамотное реагирование на инциденты";
    const incList = document.createElement("ul");
    for (const ia of snapshot.incidentActions) {
      const li = document.createElement("li");
      li.textContent = `✓ ${ia.title} (+${ia.bonus} очков)`;
      incList.appendChild(li);
    }
    incBox.append(incH, incList);
    card.append(head, syncBanner, stats, actions, incBox);
  } else {
    card.append(head, syncBanner, stats, actions);
  }

  // Журнал решений с пропущенными признаками
  const logHead = document.createElement("h2");
  logHead.className = "sim-results__section-title";
  logHead.textContent = `Журнал решений (${snapshot.log.length})`;
  card.appendChild(logHead);

  if (snapshot.log.length === 0) {
    const empty = document.createElement("p");
    empty.className = "sim-results__empty";
    empty.textContent =
      "Вы завершили тест до обработки входящих событий. Запустите симуляцию снова и дождитесь сообщений в Discord, Telegram, Почте и Edge!";
    card.appendChild(empty);
  } else {
    const logList = document.createElement("ul");
    logList.className = "sim-results__log";

    const actionLabels = {
      opened: "Открыто",
      reported: "Отправлена жалоба / спам",
      deleted: "Удалено",
      ignored: "Проигнорировано",
    };

    for (const entry of snapshot.log) {
      const li = document.createElement("li");
      li.className = `sim-log-item ${entry.correct ? "is-ok" : "is-miss"}`;

      const rowTop = document.createElement("div");
      rowTop.className = "sim-log-item__top";
      const tEl = document.createElement("strong");
      tEl.textContent = entry.eventTitle;
      const badge = document.createElement("span");
      badge.className = `badge ${entry.correct ? "badge--safe" : "badge--danger"}`;
      badge.textContent = entry.correct ? "Верное решение" : "Ошибка";
      rowTop.append(tEl, badge);

      const meta = document.createElement("div");
      meta.className = "sim-log-item__meta";
      meta.textContent = `Действие: ${actionLabels[entry.action] || entry.action} · Проверка SafeCheck: ${entry.scanDepth} · Время: ${entry.timeToDecide} с`;

      const sum = document.createElement("p");
      sum.className = "sim-log-item__sum";
      sum.textContent = entry.summary;

      li.append(rowTop, meta, sum);

      if (!entry.correct && Array.isArray(entry.clues) && entry.clues.length > 0) {
        const clueBox = document.createElement("div");
        clueBox.className = "sim-log-item__clues";
        const cTitle = document.createElement("strong");
        cTitle.textContent = "На что стоило обратить внимание:";
        const ul = document.createElement("ul");
        for (const c of entry.clues) {
          const cli = document.createElement("li");
          cli.textContent = c;
          ul.appendChild(cli);
        }
        clueBox.append(cTitle, ul);
        li.appendChild(clueBox);
      }

      logList.appendChild(li);
    }
    card.appendChild(logList);
  }

  wrap.appendChild(card);
  mountEl.appendChild(wrap);
}
