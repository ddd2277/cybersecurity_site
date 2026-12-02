/**
 * Универсальный движок обучения SafeCheck Academy (молодёжный интерактивный редизайн).
 *
 * Экспортирует два экрана для роутера:
 * - mountLessonsList(container) — визуальная сетка из 6 миссий с 3D-иллюстрациями,
 *   рангом игрока, полосой прогресса и бейджами (#/lessons);
 * - mountLessonPlayer(container, params) — экран прохождения урока (#/lesson?id=1..6)
 *   без прокрутки с плавными переходами, иллюстрациями и интерактивными механиками.
 *
 * Поддерживаемые типы экранов из data/lessons.js:
 * story, cards, xray-url, vt-sim, hotspot-inspect, quiz-select, quiz-order, dialog, summary.
 */

import {
  LESSON_BADGES,
  LESSONS,
  PLAYER_RANKS,
  XP_PER_LESSON,
  getLessonsUI,
} from "../data/lessons.js";
import { createIcon } from "./icons.js";
import { load, save } from "./storage.js";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Создаёт узнаваемую векторную эмблему VirusTotal (знак >V).
 */
function createVtLogoSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 28 24");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "19");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "vt-min__logo-svg");

  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute(
    "d",
    "M2 3h24v18H2l9.5-9L2 3Zm4.6 2.6L13.5 12l-6.9 6.4h16.8V5.6H6.6Z"
  );
  path.setAttribute("fill", "currentColor");
  svg.appendChild(path);
  return svg;
}

/**
 * Создаёт чёткий векторный QR-код (для вводной схемы и чата Telegram в уроке 4).
 * @param {number} [size]
 */
function createQrSvg(size = 96) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 21 21");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "lesson-qr-svg");

  const bg = document.createElementNS(SVG_NS, "rect");
  bg.setAttribute("width", "21");
  bg.setAttribute("height", "21");
  bg.setAttribute("rx", "2");
  bg.setAttribute("fill", "#ffffff");
  svg.appendChild(bg);

  const addRect = (x, y, w, h, fill = "#0f172a") => {
    const r = document.createElementNS(SVG_NS, "rect");
    r.setAttribute("x", String(x));
    r.setAttribute("y", String(y));
    r.setAttribute("width", String(w));
    r.setAttribute("height", String(h));
    r.setAttribute("fill", fill);
    svg.appendChild(r);
  };

  // Три угловых маркера QR-кода (finder patterns)
  const corners = [
    [1, 1],
    [13, 1],
    [1, 13],
  ];
  for (const [cx, cy] of corners) {
    addRect(cx, cy, 7, 7, "#0f172a");
    addRect(cx + 1, cy + 1, 5, 5, "#ffffff");
    addRect(cx + 2, cy + 2, 3, 3, "#0f172a");
  }

  // Матрица модулей в центре и правом нижнем углу
  const modules = [
    [9, 2], [11, 2], [10, 3], [9, 4], [11, 4], [10, 5], [9, 6], [11, 6],
    [2, 9], [4, 9], [6, 9], [8, 9], [10, 9], [12, 9], [14, 9], [16, 9], [18, 9],
    [1, 10], [5, 10], [9, 10], [13, 10], [15, 10], [19, 10],
    [3, 11], [7, 11], [10, 11], [11, 11], [14, 11], [17, 11],
    [9, 13], [11, 13], [13, 13], [15, 13], [18, 13],
    [10, 14], [12, 14], [16, 14], [19, 14],
    [9, 15], [13, 15], [14, 15], [17, 15], [18, 15],
    [10, 16], [12, 16], [15, 16], [19, 16],
    [9, 17], [11, 17], [14, 17], [16, 17], [18, 17],
    [10, 18], [13, 18], [15, 18], [17, 18], [19, 18],
    [9, 19], [12, 19], [16, 19], [18, 19],
  ];
  for (const [mx, my] of modules) {
    addRect(mx, my, 1, 1, "#0f172a");
  }

  return svg;
}

/**
 * Создаёт стилизованную векторную иконку редкого ножа CS2 для макета фейковой раздачи.
 */
function createKnifeSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 180 96");
  svg.setAttribute("width", "164");
  svg.setAttribute("height", "88");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "site-sim__knife-svg");

  const defs = document.createElementNS(SVG_NS, "defs");
  const grad = document.createElementNS(SVG_NS, "linearGradient");
  grad.setAttribute("id", "sc-knife-fade");
  grad.setAttribute("x1", "0%");
  grad.setAttribute("y1", "100%");
  grad.setAttribute("x2", "100%");
  grad.setAttribute("y2", "0%");

  const stops = [
    ["0%", "#fbbf24"],
    ["45%", "#ec4899"],
    ["100%", "#6366f1"],
  ];
  for (const [offset, color] of stops) {
    const stop = document.createElementNS(SVG_NS, "stop");
    stop.setAttribute("offset", offset);
    stop.setAttribute("stop-color", color);
    grad.appendChild(stop);
  }
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Свечение за клинком
  const glow = document.createElementNS(SVG_NS, "ellipse");
  glow.setAttribute("cx", "96");
  glow.setAttribute("cy", "48");
  glow.setAttribute("rx", "66");
  glow.setAttribute("ry", "28");
  glow.setAttribute("fill", "rgba(236, 72, 153, 0.16)");
  svg.appendChild(glow);

  // Изогнутый клинок керамбита
  const blade = document.createElementNS(SVG_NS, "path");
  blade.setAttribute(
    "d",
    "M74 52 C98 20, 138 14, 166 26 C144 36, 120 46, 94 64 Z"
  );
  blade.setAttribute("fill", "url(#sc-knife-fade)");
  blade.setAttribute("stroke", "rgba(255,255,255,0.45)");
  blade.setAttribute("stroke-width", "1.4");
  svg.appendChild(blade);

  // Блик на клинке
  const edge = document.createElementNS(SVG_NS, "path");
  edge.setAttribute("d", "M84 48 C106 27, 134 22, 155 27");
  edge.setAttribute("fill", "none");
  edge.setAttribute("stroke", "rgba(255,255,255,0.65)");
  edge.setAttribute("stroke-width", "1.5");
  edge.setAttribute("stroke-linecap", "round");
  svg.appendChild(edge);

  // Рукоять
  const handle = document.createElementNS(SVG_NS, "path");
  handle.setAttribute(
    "d",
    "M74 52 L88 64 C74 75, 56 80, 38 78 L34 65 C50 64, 62 58, 74 52 Z"
  );
  handle.setAttribute("fill", "#1e293b");
  handle.setAttribute("stroke", "#64748b");
  handle.setAttribute("stroke-width", "1.5");
  svg.appendChild(handle);

  // Кольцо рукояти
  const ring = document.createElementNS(SVG_NS, "circle");
  ring.setAttribute("cx", "28");
  ring.setAttribute("cy", "72");
  ring.setAttribute("r", "10");
  ring.setAttribute("fill", "none");
  ring.setAttribute("stroke", "#94a3b8");
  ring.setAttribute("stroke-width", "4");
  svg.appendChild(ring);

  return svg;
}

/**
 * Создаёт крупную наглядную схему по теме для вводного экрана ("story") каждого урока.
 * Заменяет абстрактные картинки и лишние комментарии на понятный визуальный разбор.
 * @param {string} visualId
 * @returns {HTMLElement}
 */
function createStoryVisual(visualId) {
  const wrap = document.createElement("div");
  wrap.className = `story-viz story-viz--${visualId || "default"}`;

  if (visualId === "url-anatomy") {
    const head = document.createElement("div");
    head.className = "story-viz__label";
    head.append(createIcon("globe", { size: 15 }), document.createTextNode("Разбор поддельной ссылки"));

    const urlStrip = document.createElement("div");
    urlStrip.className = "story-viz__url";
    urlStrip.setAttribute("translate", "no");

    const parts = [
      { text: "http://", cls: "is-bad" },
      { text: "steam.gift.", cls: "is-decoy" },
      { text: "disc0rd-promo.xyz", cls: "is-bad-main" },
      { text: "/free", cls: "is-muted" },
    ];
    for (const p of parts) {
      const sp = document.createElement("span");
      sp.className = `story-viz__seg ${p.cls}`;
      sp.textContent = p.text;
      urlStrip.appendChild(sp);
    }

    const list = document.createElement("div");
    list.className = "story-viz__rows";
    const rows = [
      { tag: "http://", tone: "danger", desc: "Нет буквы «s» — нет защиты пароля" },
      { tag: "steam.gift.", tone: "neutral", desc: "Просто приставка-приманка в начале" },
      { tag: "disc0rd-promo.xyz", tone: "danger", desc: "Настоящий домен: «0» вместо «o» и .xyz" },
    ];
    for (const r of rows) {
      const row = document.createElement("div");
      row.className = `story-viz__row story-viz__row--${r.tone}`;
      const pill = document.createElement("span");
      pill.className = "story-viz__codepill";
      pill.setAttribute("translate", "no");
      pill.textContent = r.tag;
      const desc = document.createElement("span");
      desc.className = "story-viz__row-text";
      desc.textContent = r.desc;
      row.append(pill, desc);
      list.appendChild(row);
    }

    wrap.append(head, urlStrip, list);
    return wrap;
  }

  if (visualId === "apk-vs-mp4") {
    const head = document.createElement("div");
    head.className = "story-viz__label";
    head.append(createIcon("file", { size: 15 }), document.createTextNode("Сравни расширение в конце"));

    const stack = document.createElement("div");
    stack.className = "story-viz__compare";

    const items = [
      {
        tone: "safe",
        icon: "checkCircle",
        name: "video_party.mp4",
        meta: "12,4 МБ · Видеоролик",
        badge: "Настоящее видео",
      },
      {
        tone: "danger",
        icon: "xOctagon",
        name: "video_party.apk",
        meta: "4,6 МБ · Установщик Android",
        badge: "Программа / вирус",
      },
    ];
    for (const it of items) {
      const card = document.createElement("div");
      card.className = `story-viz__filecard story-viz__filecard--${it.tone}`;

      const ic = document.createElement("span");
      ic.className = "story-viz__fileicon";
      ic.appendChild(createIcon(it.icon, { size: 22 }));

      const info = document.createElement("div");
      info.className = "story-viz__fileinfo";
      const nm = document.createElement("strong");
      nm.setAttribute("translate", "no");
      nm.textContent = it.name;
      const mt = document.createElement("span");
      mt.textContent = it.meta;
      info.append(nm, mt);

      const badge = document.createElement("span");
      badge.className = `story-viz__tag story-viz__tag--${it.tone}`;
      badge.textContent = it.badge;

      card.append(ic, info, badge);
      stack.appendChild(card);
    }

    const foot = document.createElement("div");
    foot.className = "story-viz__foot";
    foot.textContent = "Видео — это .mp4 или .mov, но никогда не .apk";

    wrap.append(head, stack, foot);
    return wrap;
  }

  if (visualId === "fake-giveaway") {
    const head = document.createElement("div");
    head.className = "story-viz__label";
    head.append(createIcon("shieldAlert", { size: 15 }), document.createTextNode("Как выглядит игровая ловушка"));

    const miniSite = document.createElement("div");
    miniSite.className = "story-viz__minisite";

    const bar = document.createElement("div");
    bar.className = "story-viz__minibar";
    bar.setAttribute("translate", "no");
    bar.append(createIcon("alertTriangle", { size: 13 }), document.createTextNode("http://steam-skins-free.top"));

    const body = document.createElement("div");
    body.className = "story-viz__minibody";

    const title = document.createElement("div");
    title.className = "story-viz__minititle";
    title.textContent = "Бесплатный нож CS2!";

    const badges = document.createElement("div");
    badges.className = "story-viz__minipills";

    const timer = document.createElement("span");
    timer.className = "story-viz__minipill is-warn";
    timer.append(createIcon("clock", { size: 13 }), document.createTextNode("04:19 · Давят спешкой"));

    const auth = document.createElement("span");
    auth.className = "story-viz__minipill is-danger";
    auth.append(createIcon("lock", { size: 13 }), document.createTextNode("Просят код Steam Guard"));

    badges.append(timer, auth);
    body.append(title, badges);
    miniSite.append(bar, body);

    const foot = document.createElement("div");
    foot.className = "story-viz__foot";
    foot.textContent = "Чужой сайт + таймер + код входа = 100% кража аккаунта";

    wrap.append(head, miniSite, foot);
    return wrap;
  }

  if (visualId === "qr-login") {
    const head = document.createElement("div");
    head.className = "story-viz__label";
    head.append(createIcon("shieldX", { size: 15 }), document.createTextNode("Вход по QR в Telegram и Discord"));

    const qrBox = document.createElement("div");
    qrBox.className = "story-viz__qrbox";

    const qrFrame = document.createElement("div");
    qrFrame.className = "story-viz__qrframe";
    qrFrame.appendChild(createQrSvg(104));

    const qrCopy = document.createElement("div");
    qrCopy.className = "story-viz__qrcopy";

    const warnPill = document.createElement("span");
    warnPill.className = "story-viz__tag story-viz__tag--danger";
    warnPill.textContent = "Не для голосований!";

    const desc = document.createElement("p");
    desc.className = "story-viz__qrdesc";
    desc.textContent = "Навёл камеру на чужой QR — чужой ПК сразу вошёл в твой аккаунт без пароля.";

    qrCopy.append(warnPill, desc);
    qrBox.append(qrFrame, qrCopy);

    const foot = document.createElement("div");
    foot.className = "story-viz__foot";
    foot.append(createIcon("phone", { size: 14 }), document.createTextNode("Друг просит деньги или QR? Проверь звонком."));

    wrap.append(head, qrBox, foot);
    return wrap;
  }

  if (visualId === "double-ext") {
    const head = document.createElement("div");
    head.className = "story-viz__label";
    head.append(createIcon("eye", { size: 15 }), document.createTextNode("Что прячет Windows и VirusTotal"));

    const extCard = document.createElement("div");
    extCard.className = "story-viz__extpair";

    const seen = document.createElement("div");
    seen.className = "story-viz__extchip";
    const seenCap = document.createElement("span");
    seenCap.textContent = "Ты видишь";
    const seenVal = document.createElement("strong");
    seenVal.setAttribute("translate", "no");
    seenVal.textContent = "Shtraf.pdf";
    seen.append(seenCap, seenVal);

    const arr = document.createElement("span");
    arr.className = "story-viz__extarrow";
    arr.appendChild(createIcon("arrowRight", { size: 18 }));

    const real = document.createElement("div");
    real.className = "story-viz__extchip is-danger";
    const realCap = document.createElement("span");
    realCap.textContent = "На деле";
    const realVal = document.createElement("strong");
    realVal.setAttribute("translate", "no");
    realVal.append(document.createTextNode("Shtraf.pdf"));
    const exeMark = document.createElement("em");
    exeMark.textContent = ".exe";
    realVal.appendChild(exeMark);
    real.append(realCap, realVal);

    extCard.append(seen, arr, real);

    const zipRow = document.createElement("div");
    zipRow.className = "story-viz__row story-viz__row--warn";
    const zipPill = document.createElement("span");
    zipPill.className = "story-viz__codepill tabular-nums";
    zipPill.textContent = "0 / 68";
    const zipDesc = document.createElement("span");
    zipDesc.className = "story-viz__row-text";
    zipDesc.textContent = "ZIP с паролем = антивирус не смог проверить файл внутри";
    zipRow.append(zipPill, zipDesc);

    wrap.append(head, extCard, zipRow);
    return wrap;
  }

  // "rescue-steps" (Урок 6)
  const head = document.createElement("div");
  head.className = "story-viz__label";
  head.append(createIcon("shieldCheck", { size: 15 }), document.createTextNode("Первые 3 шага при угрозе"));

  const stepsWrap = document.createElement("div");
  stepsWrap.className = "story-viz__steps";

  const steps = [
    { num: "1", icon: "wifiOff", title: "Выключи Wi-Fi", sub: "останови утечку с ПК" },
    { num: "2", icon: "lock", title: "Смени пароли с телефона", sub: "на чистом устройстве" },
    { num: "3", icon: "shieldCheck", title: "Антивирус и выход из сеансов", sub: "удали вирус и чужие входы" },
  ];
  for (const s of steps) {
    const row = document.createElement("div");
    row.className = "story-viz__step";

    const num = document.createElement("span");
    num.className = "story-viz__stepnum tabular-nums";
    num.textContent = s.num;

    const info = document.createElement("div");
    info.className = "story-viz__stepinfo";
    const stTitle = document.createElement("strong");
    stTitle.textContent = s.title;
    const stSub = document.createElement("span");
    stSub.textContent = s.sub;
    info.append(stTitle, stSub);

    const ic = document.createElement("span");
    ic.className = "story-viz__stepicon";
    ic.appendChild(createIcon(s.icon, { size: 18 }));

    row.append(num, info, ic);
    stepsWrap.appendChild(row);
  }

  wrap.append(head, stepsWrap);
  return wrap;
}

/**
 * Создаёт круговой индикатор срабатываний в стиле VirusTotal.
 */
function createVtDonutSvg(detected, total, tone, scanned) {
  const wrap = document.createElement("div");
  const toneClass = !scanned
    ? "vt-donut--idle"
    : tone === "danger"
      ? "vt-donut--danger"
      : tone === "warn"
        ? "vt-donut--warn"
        : "vt-donut--clean";
  wrap.className = `vt-donut ${toneClass}`;

  const r = 30;
  const circ = 2 * Math.PI * r;
  let ratio = 0;
  if (scanned) {
    if (detected === 0) {
      ratio = 1;
    } else {
      ratio = Math.max(0.16, Math.min(1, (detected / Math.max(1, total)) * 2.5));
    }
  }
  const offset = circ * (1 - ratio);

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 72 72");
  svg.setAttribute("width", "72");
  svg.setAttribute("height", "72");
  svg.setAttribute("aria-hidden", "true");

  const track = document.createElementNS(SVG_NS, "circle");
  track.setAttribute("class", "vt-donut__track");
  track.setAttribute("cx", "36");
  track.setAttribute("cy", "36");
  track.setAttribute("r", String(r));
  track.setAttribute("fill", "none");
  track.setAttribute("stroke-width", "6");

  const arc = document.createElementNS(SVG_NS, "circle");
  arc.setAttribute("class", "vt-donut__arc");
  arc.setAttribute("cx", "36");
  arc.setAttribute("cy", "36");
  arc.setAttribute("r", String(r));
  arc.setAttribute("fill", "none");
  arc.setAttribute("stroke-width", "6");
  arc.setAttribute("stroke-linecap", "round");
  arc.setAttribute("stroke-dasharray", circ.toFixed(1));
  arc.setAttribute("stroke-dashoffset", offset.toFixed(1));
  arc.setAttribute("transform", "rotate(-90 36 36)");

  svg.append(track, arc);

  const text = document.createElement("div");
  text.className = "vt-donut__text tabular-nums";
  const big = document.createElement("strong");
  big.textContent = scanned ? String(detected) : "?";
  const sub = document.createElement("span");
  sub.textContent = `/ ${total}`;
  text.append(big, sub);

  wrap.append(svg, text);
  return wrap;
}

/**
 * Возвращает вычисленный статус урока ("done" | "available" | "locked").
 * @param {number} lessonId
 * @param {Record<string, string>} lessonsMap
 * @returns {"done" | "available" | "locked"}
 */
export function getLessonStatus(lessonId, lessonsMap) {
  const key = String(lessonId);
  if (lessonsMap[key] === "done") return "done";
  if (lessonId === 1) return "available";

  const prevStatus = lessonsMap[String(lessonId - 1)];
  if (prevStatus === "done" || lessonsMap[key] === "available") {
    return "available";
  }
  return "locked";
}

function findNextAvailableLessonId(lessonsMap) {
  for (const lesson of LESSONS) {
    if (getLessonStatus(lesson.id, lessonsMap) === "available") {
      return lesson.id;
    }
  }
  return 1;
}

function resolveRank(xp) {
  let current = PLAYER_RANKS[0];
  for (const rank of PLAYER_RANKS) {
    if (xp >= rank.minXp) current = rank;
  }
  return current;
}

function completeLessonInStorage(lessonId) {
  const current = load();
  const key = String(lessonId);
  const alreadyDone = current.lessons[key] === "done";

  const nextLessons = { ...current.lessons, [key]: "done" };
  const nextId = lessonId + 1;
  if (LESSONS.some((l) => l.id === nextId) && nextLessons[String(nextId)] !== "done") {
    nextLessons[String(nextId)] = "available";
  }

  const doneCount = LESSONS.filter((l) => nextLessons[String(l.id)] === "done").length;
  const nextBadges = new Set(current.badges);
  const newBadges = [];

  if (doneCount >= 1 && !nextBadges.has(LESSON_BADGES.first_lesson.id)) {
    nextBadges.add(LESSON_BADGES.first_lesson.id);
    newBadges.push(LESSON_BADGES.first_lesson);
  }
  if (doneCount >= LESSONS.length && !nextBadges.has(LESSON_BADGES.all_lessons.id)) {
    nextBadges.add(LESSON_BADGES.all_lessons.id);
    newBadges.push(LESSON_BADGES.all_lessons);
  }

  const earnedXp = alreadyDone ? 0 : XP_PER_LESSON;
  save({
    lessons: nextLessons,
    xp: current.xp + earnedXp,
    badges: Array.from(nextBadges),
  });

  return {
    firstCompletion: !alreadyDone,
    earnedXp,
    newBadges,
  };
}

// ============================================================================
// Экран списка уроков (#/lessons) — визуальная карта миссий
// ============================================================================

export function mountLessonsList(container) {
  const t = getLessonsUI();
  const state = load();

  const doneCount = LESSONS.filter(
    (l) => getLessonStatus(l.id, state.lessons) === "done"
  ).length;
  const totalCount = LESSONS.length;
  const progressPct = Math.round((doneCount / totalCount) * 100);
  const firstAvailableId = findNextAvailableLessonId(state.lessons);
  const rank = resolveRank(state.xp);

  const section = document.createElement("section");
  section.className = "lessons-page";
  section.setAttribute("aria-labelledby", "lessons-heading");

  const inner = document.createElement("div");
  inner.className = "container lessons-page__inner";

  // Верхняя карточка прогресса и ранга игрока
  const heroPanel = document.createElement("div");
  heroPanel.className = "lessons-banner";

  const titleRow = document.createElement("div");
  titleRow.className = "lessons-header__top";

  const titleWrap = document.createElement("div");
  const h1 = document.createElement("h1");
  h1.id = "lessons-heading";
  h1.textContent = t.listHeading;

  const lead = document.createElement("p");
  lead.className = "lessons-header__lead";
  lead.textContent = t.listLead;
  titleWrap.append(h1, lead);

  const statsWrap = document.createElement("div");
  statsWrap.className = "lessons-stats tabular-nums";

  const rankPill = document.createElement("span");
  rankPill.className = `badge badge--${rank.tone}`;
  rankPill.append(
    createIcon("sparkles", { size: 14 }),
    document.createTextNode(`${t.rankPrefix}: ${rank.title}`)
  );

  const xpPill = document.createElement("span");
  xpPill.className = "badge badge--accent tabular-nums";
  xpPill.append(
    createIcon("award", { size: 14 }),
    document.createTextNode(t.xpLabel.replace("{xp}", String(state.xp)))
  );

  statsWrap.append(rankPill, xpPill);
  titleRow.append(titleWrap, statsWrap);

  const progressRow = document.createElement("div");
  progressRow.className = "lessons-progress-row";

  const progText = document.createElement("span");
  progText.className = "lessons-stats__progress tabular-nums";
  progText.textContent = t.progressLabel
    .replace("{done}", String(doneCount))
    .replace("{total}", String(totalCount));

  const pctLabel = document.createElement("span");
  pctLabel.className = "lessons-stats__pct tabular-nums";
  pctLabel.textContent = `${progressPct}%`;

  progressRow.append(progText, pctLabel);

  const progressTrack = document.createElement("div");
  progressTrack.className = "lessons-progress-track";
  progressTrack.setAttribute("role", "progressbar");
  progressTrack.setAttribute("aria-label", t.listHeading);
  progressTrack.setAttribute("aria-valuemin", "0");
  progressTrack.setAttribute("aria-valuemax", String(totalCount));
  progressTrack.setAttribute("aria-valuenow", String(doneCount));

  const progressFill = document.createElement("div");
  progressFill.className = "lessons-progress-track__fill";
  progressFill.style.width = `${progressPct}%`;
  progressTrack.appendChild(progressFill);

  heroPanel.append(titleRow, progressRow, progressTrack);

  // Коллекция полученных бейджей
  const earnedBadges = state.badges
    .map((id) => LESSON_BADGES[id])
    .filter(Boolean);
  if (earnedBadges.length > 0) {
    const badgesRow = document.createElement("div");
    badgesRow.className = "lessons-badges";
    for (const badge of earnedBadges) {
      const chip = document.createElement("span");
      chip.className = "badge badge--safe";
      chip.title = badge.desc;
      chip.append(createIcon("award", { size: 14 }), document.createTextNode(badge.title));
      badgesRow.appendChild(chip);
    }
    heroPanel.appendChild(badgesRow);
  }

  // Сетка из 6 визуальных карточек-миссий с 3D-иллюстрациями
  const missionGrid = document.createElement("ol");
  missionGrid.className = "mission-grid";

  for (const lesson of LESSONS) {
    const status = getLessonStatus(lesson.id, state.lessons);

    const item = document.createElement("li");
    item.className = `mission-card mission-card--${status} mission-card--${lesson.tone || "cobalt"}`;

    // Верхняя иллюстрация с номером и статусом
    const media = document.createElement("div");
    media.className = "mission-card__media";

    if (lesson.cover) {
      const img = document.createElement("img");
      img.className = "mission-card__img";
      img.src = lesson.cover.src;
      img.width = lesson.cover.width;
      img.height = lesson.cover.height;
      img.alt = lesson.cover.alt;
      img.loading = "lazy";
      img.decoding = "async";
      media.appendChild(img);
    }

    const numPill = document.createElement("span");
    numPill.className = "mission-card__num tabular-nums";
    if (status === "done") {
      numPill.append(createIcon("check", { size: 14, strokeWidth: 2.4 }), document.createTextNode(`Урок ${lesson.id}`));
    } else if (status === "locked") {
      numPill.append(createIcon("lock", { size: 13 }), document.createTextNode(`Урок ${lesson.id}`));
    } else {
      numPill.textContent = `Урок ${lesson.id}`;
    }

    const statusBadge = document.createElement("span");
    statusBadge.className =
      status === "done"
        ? "badge badge--safe mission-card__status"
        : status === "available"
          ? "badge badge--accent mission-card__status"
          : "badge badge--neutral mission-card__status";
    const statusIcon =
      status === "done" ? "checkCircle" : status === "available" ? "bookOpen" : "lock";
    const statusLabel =
      status === "done"
        ? t.statusDone
        : status === "available"
          ? t.statusAvailable
          : t.statusLocked;
    statusBadge.append(createIcon(statusIcon, { size: 13 }), document.createTextNode(statusLabel));

    media.append(numPill, statusBadge);

    // Контент миссии
    const body = document.createElement("div");
    body.className = "mission-card__body";

    const title = document.createElement("h2");
    title.className = "mission-card__title";
    title.textContent = lesson.title;

    const desc = document.createElement("p");
    desc.className = "mission-card__desc";
    desc.textContent = lesson.shortDesc;

    const foot = document.createElement("div");
    foot.className = "mission-card__foot";

    const duration = document.createElement("span");
    duration.className = "lesson-card__duration tabular-nums";
    duration.append(
      createIcon("clock", { size: 13 }),
      document.createTextNode(`${lesson.durationMin} ${t.durationSuffix}`)
    );

    if (status === "locked") {
      const hint = document.createElement("span");
      hint.className = "lesson-card__locked-hint";
      hint.textContent = t.lockedHint.replace("{prev}", String(lesson.id - 1));
      foot.append(duration, hint);
    } else {
      const link = document.createElement("a");
      const isPrimaryNext = status === "available" && lesson.id === firstAvailableId;
      link.className = isPrimaryNext ? "btn btn--primary btn--sm" : "btn btn--secondary btn--sm";
      link.href = `#/lesson?id=${lesson.id}`;
      link.textContent = status === "done" ? t.repeatLesson : t.startLesson;
      foot.append(duration, link);
    }

    body.append(title, desc, foot);
    item.append(media, body);
    missionGrid.appendChild(item);
  }

  // Финальный визуальный баннер симуляции Windows 11
  const allDone = doneCount >= totalCount;
  const examCard = document.createElement("div");
  examCard.className = `lesson-exam-banner ${allDone ? "is-unlocked" : ""}`;

  const examArt = document.createElement("div");
  examArt.className = "lesson-exam-banner__media";
  const examImg = document.createElement("img");
  examImg.src = "assets/img/pillar-sim.webp";
  examImg.width = 960;
  examImg.height = 536;
  examImg.alt = "Симуляция рабочего стола Windows 11";
  examImg.loading = "lazy";
  examImg.decoding = "async";
  examArt.appendChild(examImg);

  const examCopy = document.createElement("div");
  examCopy.className = "lesson-exam-banner__body";

  const examTitle = document.createElement("h2");
  examTitle.className = "lesson-exam-banner__title";
  examTitle.textContent = t.finalExamTitle;

  const examDesc = document.createElement("p");
  examDesc.className = "lesson-exam-banner__desc";
  examDesc.textContent = allDone
    ? t.finalExamOpenDesc
    : t.finalExamLockedDesc.replace("{done}", String(doneCount));

  const examBtn = document.createElement("a");
  examBtn.className = allDone ? "btn btn--primary" : "btn btn--secondary";
  examBtn.href = "#/test";
  examBtn.textContent = allDone ? t.finalExamStart : t.finalExamPreview;

  examCopy.append(examTitle, examDesc, examBtn);
  examCard.append(examArt, examCopy);

  inner.append(heroPanel, missionGrid, examCard);
  section.appendChild(inner);
  container.replaceChildren(section);
}

// ============================================================================
// Экран прохождения урока (#/lesson?id=1..6) — БЕЗ ПРОКРУТКИ
// ============================================================================

export function mountLessonPlayer(container, params) {
  const t = getLessonsUI();
  const state = load();

  const rawId = Number(params.get("id") || "1");
  const lesson = LESSONS.find((l) => l.id === rawId) || LESSONS[0];
  const status = getLessonStatus(lesson.id, state.lessons);

  if (status === "locked") {
    const nextId = findNextAvailableLessonId(state.lessons);

    const section = document.createElement("section");
    section.className = "stub-section";
    section.setAttribute("aria-labelledby", "lesson-locked-heading");

    const wrap = document.createElement("div");
    wrap.className = "container";

    const card = document.createElement("div");
    card.className = "card stub-card";

    const h1 = document.createElement("h1");
    h1.id = "lesson-locked-heading";
    h1.textContent = t.lessonLockedTitle;

    const p = document.createElement("p");
    p.className = "stub-card__lead";
    p.textContent = t.lessonLockedBody;

    const actions = document.createElement("div");
    actions.className = "stub-card__actions";

    const goBtn = document.createElement("a");
    goBtn.className = "btn btn--primary";
    goBtn.href = `#/lesson?id=${nextId}`;
    goBtn.textContent = t.openAvailableLesson;

    const backBtn = document.createElement("a");
    backBtn.className = "btn btn--secondary";
    backBtn.href = "#/lessons";
    backBtn.textContent = t.backToList;

    actions.append(goBtn, backBtn);
    card.append(h1, p, actions);
    wrap.appendChild(card);
    section.appendChild(wrap);
    container.replaceChildren(section);
    return () => {};
  }

  document.body.classList.add("is-lesson-mode");
  document.title = `${lesson.id}. ${lesson.title} — SafeCheck Academy`;

  let screenIdx = 0;
  let navDirection = "forward";
  let completionResult = null;
  let activeTimer = null;
  let activeInterval = null;

  function clearActiveTimer() {
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
    if (activeInterval) {
      clearInterval(activeInterval);
      activeInterval = null;
    }
  }

  const player = document.createElement("section");
  player.className = "lesson-player";
  player.setAttribute("aria-label", lesson.title);

  const inner = document.createElement("div");
  inner.className = "container lesson-player__inner";

  const topBar = document.createElement("div");
  topBar.className = "lesson-topbar";

  const backLink = document.createElement("a");
  backLink.className = "lesson-topbar__back";
  backLink.href = "#/lessons";
  backLink.append(createIcon("arrowLeft", { size: 16 }), document.createTextNode(t.backToList));

  const lessonLabel = document.createElement("span");
  lessonLabel.className = "lesson-topbar__title";
  lessonLabel.textContent = `${lesson.id}. ${lesson.title}`;

  const stepCounter = document.createElement("span");
  stepCounter.className = "lesson-topbar__step tabular-nums";

  topBar.append(backLink, lessonLabel, stepCounter);

  const progressTrack = document.createElement("div");
  progressTrack.className = "lesson-topbar__progress";
  const progressFill = document.createElement("div");
  progressFill.className = "lesson-topbar__progress-fill";
  progressTrack.appendChild(progressFill);

  const stage = document.createElement("div");
  stage.className = "lesson-stage";

  const navBar = document.createElement("div");
  navBar.className = "lesson-navbar";

  inner.append(topBar, progressTrack, stage, navBar);
  player.appendChild(inner);
  container.replaceChildren(player);

  function buildPrevButton() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn--ghost lesson-nav-prev";
    btn.textContent = t.prevStep;
    btn.disabled = screenIdx === 0;
    btn.addEventListener("click", () => {
      clearActiveTimer();
      if (screenIdx > 0) {
        navDirection = "back";
        screenIdx -= 1;
        renderScreen();
      }
    });
    return btn;
  }

  function buildNextButton(label = t.nextStep) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn--primary lesson-nav-next";
    btn.textContent = label;
    btn.addEventListener("click", () => {
      clearActiveTimer();
      if (screenIdx < lesson.screens.length - 1) {
        navDirection = "forward";
        screenIdx += 1;
        renderScreen();
      }
    });
    return btn;
  }

  // --- 1. Экран "story": короткая теория + крупная наглядная схема по теме ---
  function renderStoryScreen(screen) {
    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--story has-visual";
    card.dataset.dir = navDirection;

    const textCol = document.createElement("div");
    textCol.className = "lesson-story-copy";

    if (screen.badge) {
      const badge = document.createElement("span");
      badge.className = "badge badge--accent lesson-story-badge";
      badge.textContent = screen.badge;
      textCol.appendChild(badge);
    }

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title lesson-screen__title--hero";
    h1.textContent = screen.title;

    const text = document.createElement("p");
    text.className = "lesson-screen__text";
    text.textContent = screen.text;

    textCol.append(h1, text);

    if (screen.takeaway) {
      const rule = document.createElement("div");
      rule.className = "lesson-story-rule";
      rule.append(
        createIcon("shieldCheck", { size: 19, className: "lesson-story-rule__icon" }),
        document.createTextNode(screen.takeaway)
      );
      textCol.appendChild(rule);
    }

    const visualCol = createStoryVisual(screen.visual);
    card.append(textCol, visualCol);

    stage.replaceChildren(card);
    navBar.replaceChildren(buildPrevButton(), buildNextButton());
  }

  // --- 2. Экран "cards": 3 цветные интерактивные карточки с отметкой «Запомнил» ---
  function renderCardsScreen(screen) {
    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--cards";
    card.dataset.dir = navDirection;

    const headRow = document.createElement("div");
    headRow.className = "lesson-interactive-head";

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    const hint = document.createElement("span");
    hint.className = "lesson-cards-hint";
    hint.textContent = t.cardTapHint;

    headRow.append(h1, hint);

    const grid = document.createElement("div");
    grid.className = "lesson-sign-grid";

    const tones = ["cobalt", "violet", "mint"];

    screen.cards.forEach((item, idx) => {
      let ack = false;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = `lesson-sign-card lesson-sign-card--${tones[idx % tones.length]}`;
      tile.setAttribute("aria-pressed", "false");

      const head = document.createElement("div");
      head.className = "lesson-sign-card__head";

      const iconWrap = document.createElement("span");
      iconWrap.className = "lesson-sign-card__icon";
      iconWrap.appendChild(createIcon(item.icon || "info", { size: 18 }));

      const title = document.createElement("span");
      title.className = "lesson-sign-card__title";
      title.textContent = item.title;

      head.append(iconWrap, title);

      const body = document.createElement("span");
      body.className = "lesson-sign-card__text";
      body.textContent = item.text;

      const ackChip = document.createElement("span");
      ackChip.className = "lesson-sign-card__ack";
      ackChip.append(createIcon("check", { size: 13 }), document.createTextNode(t.cardGotIt));

      tile.append(head, body, ackChip);
      tile.addEventListener("click", () => {
        ack = !ack;
        tile.classList.toggle("is-acknowledged", ack);
        tile.setAttribute("aria-pressed", String(ack));
      });

      grid.appendChild(tile);
    });

    card.append(headRow, grid);
    stage.replaceChildren(card);
    navBar.replaceChildren(buildPrevButton(), buildNextButton());
  }

  // --- 3. Экран "xray-url" ---
  function renderXrayUrlScreen(screen) {
    const totalTraps = screen.segments.filter((s) => s.trap).length;
    const foundTraps = new Set();

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--xray";
    card.dataset.dir = navDirection;

    const headRow = document.createElement("div");
    headRow.className = "lesson-interactive-head";

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    const counter = document.createElement("span");
    counter.className = "badge badge--accent tabular-nums";

    headRow.append(h1, counter);

    const prompt = document.createElement("p");
    prompt.className = "lesson-quiz__prompt";
    prompt.textContent = screen.prompt;

    const urlBar = document.createElement("div");
    urlBar.className = "lesson-xray-bar";
    urlBar.setAttribute("role", "group");
    urlBar.setAttribute("aria-label", screen.title);

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "lesson-feedback lesson-feedback--neutral";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.append(createIcon("search", { size: 17 }), document.createTextNode(t.xrayPromptDefault));

    const nextBtn = buildNextButton();
    nextBtn.disabled = true;

    function updateCounter() {
      counter.textContent = t.xrayCounter
        .replace("{found}", String(foundTraps.size))
        .replace("{total}", String(totalTraps));
      const allFound = foundTraps.size >= totalTraps;
      nextBtn.disabled = !allFound;
      if (allFound) counter.className = "badge badge--safe tabular-nums";
    }

    for (const seg of screen.segments) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lesson-xray-seg";
      btn.setAttribute("translate", "no");
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = seg.text;

      btn.addEventListener("click", () => {
        if (seg.trap) {
          foundTraps.add(seg.id);
          btn.classList.add("is-trap-found");
          btn.setAttribute("aria-pressed", "true");
          const allFound = foundTraps.size >= totalTraps;
          feedbackBox.className = `lesson-feedback ${allFound ? "lesson-feedback--safe" : "lesson-feedback--warn"}`;
          feedbackBox.replaceChildren(
            createIcon(allFound ? "checkCircle" : "alertTriangle", { size: 18 }),
            document.createTextNode(allFound ? screen.doneMessage : seg.explain)
          );
          updateCounter();
          if (allFound) nextBtn.focus();
        } else {
          btn.classList.add("is-checked-safe");
          feedbackBox.className = "lesson-feedback lesson-feedback--neutral";
          feedbackBox.replaceChildren(
            createIcon("info", { size: 18 }),
            document.createTextNode(seg.explain || t.xraySafeClick)
          );
        }
      });

      urlBar.appendChild(btn);
    }

    updateCounter();
    card.append(headRow, prompt, urlBar, feedbackBox);
    stage.replaceChildren(card);
    navBar.replaceChildren(buildPrevButton(), nextBtn);
  }

  // --- 4. Экран "vt-sim": Минималистичный сканер VirusTotal (без перегруза) ---
  function renderVtSimScreen(screen) {
    let caseIdx = 0;

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--vt";
    card.dataset.dir = navDirection;

    const nextStepBtn = buildNextButton();
    const nextCaseBtn = document.createElement("button");
    nextCaseBtn.type = "button";
    nextCaseBtn.className = "btn btn--primary lesson-nav-next";
    nextCaseBtn.textContent = t.vtNextCase;

    function renderCase() {
      clearActiveTimer();
      const c = screen.cases[caseIdx];
      const detected = typeof c.detected === "number" ? c.detected : 0;
      const total = typeof c.total === "number" ? c.total : 68;
      let scanned = false;
      let solved = false;

      card.replaceChildren();

      const headRow = document.createElement("div");
      headRow.className = "lesson-interactive-head";

      const h1 = document.createElement("h1");
      h1.className = "lesson-screen__title";
      h1.textContent = screen.title;

      headRow.appendChild(h1);
      if (screen.cases.length > 1) {
        const badge = document.createElement("span");
        badge.className = "badge badge--accent tabular-nums";
        badge.textContent = t.vtCaseProgress
          .replace("{current}", String(caseIdx + 1))
          .replace("{total}", String(screen.cases.length));
        headRow.appendChild(badge);
      }

      // Минималистичная карточка VirusTotal
      const vtBox = document.createElement("div");
      vtBox.className = "vt-min";

      const topBar = document.createElement("div");
      topBar.className = "vt-min__bar";

      const brand = document.createElement("div");
      brand.className = "vt-min__brand";
      const wordmark = document.createElement("span");
      wordmark.className = "vt-min__wordmark";
      wordmark.setAttribute("translate", "no");
      wordmark.textContent = "VIRUSTOTAL";
      brand.append(createVtLogoSvg(), wordmark);

      const statusBadge = document.createElement("span");
      statusBadge.className = "vt-min__status vt-min__status--idle";
      statusBadge.textContent = t.vtStatusIdle;

      topBar.append(brand, statusBadge);

      // Состояние ДО сканирования: просто файл и одна понятная кнопка
      const idleView = document.createElement("div");
      idleView.className = "vt-min__idle";

      const idleFile = document.createElement("div");
      idleFile.className = "vt-min__fileblock";

      const fileIconWrap = document.createElement("span");
      fileIconWrap.className = "vt-min__fileicon";
      fileIconWrap.appendChild(createIcon("file", { size: 24 }));

      const fileCopy = document.createElement("div");
      fileCopy.className = "vt-min__filecopy";

      const fileNameEl = document.createElement("strong");
      fileNameEl.className = "vt-min__filename";
      fileNameEl.setAttribute("translate", "no");
      fileNameEl.textContent = c.fileName;

      const fileSubEl = document.createElement("span");
      fileSubEl.className = "vt-min__filesub";
      fileSubEl.textContent = c.fileSub || c.fileMeta || "";

      fileCopy.append(fileNameEl, fileSubEl);
      idleFile.append(fileIconWrap, fileCopy);

      const scanBtn = document.createElement("button");
      scanBtn.type = "button";
      scanBtn.className = "btn btn--primary vt-min__scanbtn";
      scanBtn.append(createIcon("search", { size: 17 }), document.createTextNode(t.vtScanBtn));

      idleView.append(idleFile, scanBtn);

      // Состояние ПОСЛЕ сканирования: круг с цифрой + 1 строка вывода + 3 коротких факта
      const resultView = document.createElement("div");
      resultView.className = "vt-min__result";
      resultView.hidden = true;

      const resultTop = document.createElement("div");
      resultTop.className = "vt-min__result-top";

      const donut = createVtDonutSvg(detected, total, c.scoreTone, true);

      const resultHead = document.createElement("div");
      resultHead.className = "vt-min__result-head";

      const resTitle = document.createElement("div");
      resTitle.className = `vt-min__verdict vt-min__verdict--${c.scoreTone || "clean"}`;
      resTitle.textContent = c.resultTitle || `${detected} / ${total}`;

      const resMeta = document.createElement("div");
      resMeta.className = "vt-min__resmeta";
      resMeta.setAttribute("translate", "no");
      resMeta.textContent = `${c.fileName} · ${c.fileSub || ""}`;

      resultHead.append(resTitle, resMeta);
      resultTop.append(donut, resultHead);

      const factsList = document.createElement("ul");
      factsList.className = "vt-min__facts";

      for (const row of c.summaryRows || []) {
        const li = document.createElement("li");
        li.className = `vt-min__fact vt-min__fact--${row.tone || "neutral"}`;

        const icName =
          row.tone === "danger"
            ? "xOctagon"
            : row.tone === "warn"
              ? "alertTriangle"
              : "checkCircle";

        const keyEl = document.createElement("span");
        keyEl.className = "vt-min__fact-key";
        keyEl.textContent = row.label;

        const valEl = document.createElement("span");
        valEl.className = "vt-min__fact-val";
        valEl.append(createIcon(icName, { size: 16 }), document.createTextNode(row.value));

        li.append(keyEl, valEl);
        factsList.appendChild(li);
      }

      resultView.append(resultTop, factsList);
      vtBox.append(topBar, idleView, resultView);

      // Блок выбора ответа ученика
      const verdictSection = document.createElement("div");
      verdictSection.className = "lesson-vt-verdict";
      verdictSection.hidden = true;

      const vPrompt = document.createElement("p");
      vPrompt.className = "lesson-quiz__prompt";
      vPrompt.textContent = t.vtVerdictPrompt;

      const choicesRow = document.createElement("div");
      choicesRow.className = "lesson-vt-choices";

      const feedbackBox = document.createElement("div");
      feedbackBox.className = "lesson-feedback";
      feedbackBox.setAttribute("aria-live", "polite");
      feedbackBox.hidden = true;

      for (const ch of c.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lesson-option lesson-vt-choice";
        btn.textContent = ch.label;

        btn.addEventListener("click", () => {
          if (solved) return;
          feedbackBox.hidden = false;

          if (ch.correct) {
            solved = true;
            btn.classList.add("is-correct");
            for (const other of choicesRow.querySelectorAll("button")) {
              other.disabled = true;
            }
            feedbackBox.className = "lesson-feedback lesson-feedback--safe";
            feedbackBox.replaceChildren(
              createIcon("checkCircle", { size: 18 }),
              document.createTextNode(c.feedbackCorrect)
            );

            if (caseIdx < screen.cases.length - 1) {
              nextCaseBtn.hidden = false;
              nextCaseBtn.focus();
            } else {
              nextStepBtn.hidden = false;
              nextStepBtn.disabled = false;
              nextStepBtn.focus();
            }
          } else {
            btn.classList.add("is-wrong");
            feedbackBox.className = "lesson-feedback lesson-feedback--warn";
            feedbackBox.replaceChildren(
              createIcon("alertTriangle", { size: 18 }),
              document.createTextNode(c.feedbackWrong)
            );
          }
        });

        choicesRow.appendChild(btn);
      }

      verdictSection.append(vPrompt, choicesRow, feedbackBox);

      scanBtn.addEventListener("click", () => {
        if (scanned) return;
        scanBtn.disabled = true;
        scanBtn.replaceChildren(
          createIcon("activity", { size: 17 }),
          document.createTextNode(t.vtScanning)
        );
        statusBadge.className = "vt-min__status vt-min__status--scanning";
        statusBadge.textContent = t.vtStatusScanning;

        activeTimer = setTimeout(() => {
          scanned = true;
          idleView.hidden = true;
          resultView.hidden = false;
          verdictSection.hidden = false;
          statusBadge.className = "vt-min__status vt-min__status--done";
          statusBadge.replaceChildren(
            createIcon("check", { size: 13 }),
            document.createTextNode(t.vtStatusDone)
          );
        }, 380);
      });

      card.append(headRow, vtBox, verdictSection);

      nextCaseBtn.hidden = true;
      nextStepBtn.hidden = true;
      nextStepBtn.disabled = true;

      const rightGroup = document.createElement("div");
      rightGroup.className = "lesson-navbar__right";
      rightGroup.append(nextCaseBtn, nextStepBtn);

      stage.replaceChildren(card);
      navBar.replaceChildren(buildPrevButton(), rightGroup);
    }

    nextCaseBtn.addEventListener("click", () => {
      caseIdx += 1;
      renderCase();
    });

    renderCase();
  }

  // --- 5. Экран "hotspot-inspect": реалистичный макет фейкового сайта ---
  function renderHotspotScreen(screen) {
    const totalTraps = screen.hotspots.filter((h) => h.trap).length;
    const foundOrder = [];
    const foundSet = new Set();

    const byKind = {};
    for (const hs of screen.hotspots) {
      byKind[hs.kind] = hs;
    }

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--hotspot";
    card.dataset.dir = navDirection;

    const headRow = document.createElement("div");
    headRow.className = "lesson-interactive-head";

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    const counter = document.createElement("span");
    counter.className = "badge badge--accent tabular-nums";

    headRow.append(h1, counter);

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "lesson-feedback lesson-feedback--neutral";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.append(
      createIcon("search", { size: 18 }),
      document.createTextNode(t.hotspotPromptDefault)
    );

    const nextBtn = buildNextButton();
    nextBtn.disabled = true;

    function updateCounter() {
      counter.textContent = t.hotspotCounter
        .replace("{found}", String(foundSet.size))
        .replace("{total}", String(totalTraps));
      const allFound = foundSet.size >= totalTraps;
      nextBtn.disabled = !allFound;
      if (allFound) counter.className = "badge badge--safe tabular-nums";
    }

    /**
     * Подключает клик-проверку к любому интерактивному элементу фейкового сайта.
     * @param {HTMLButtonElement} btn
     * @param {typeof screen.hotspots[number]} hs
     * @param {HTMLElement} tagSlot
     */
    function bindHotspot(btn, hs, tagSlot) {
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        if (hs.trap) {
          if (!foundSet.has(hs.id)) {
            foundSet.add(hs.id);
            foundOrder.push(hs.id);
          }
          const num = foundOrder.indexOf(hs.id) + 1;
          btn.classList.add("is-trap-found");
          btn.setAttribute("aria-pressed", "true");
          if (tagSlot) {
            tagSlot.hidden = false;
            tagSlot.className = "site-sim__stamp site-sim__stamp--trap";
            tagSlot.textContent = `Ловушка #${num}`;
          }
          const allFound = foundSet.size >= totalTraps;
          feedbackBox.className = `lesson-feedback ${allFound ? "lesson-feedback--safe" : "lesson-feedback--warn"}`;
          feedbackBox.replaceChildren(
            createIcon(allFound ? "checkCircle" : "alertTriangle", { size: 18 }),
            document.createTextNode(allFound ? screen.doneMessage : hs.explain)
          );
          updateCounter();
          if (allFound) nextBtn.focus();
        } else {
          btn.classList.add("is-checked-safe");
          btn.setAttribute("aria-pressed", "true");
          if (tagSlot) {
            tagSlot.hidden = false;
            tagSlot.className = "site-sim__stamp site-sim__stamp--safe";
            tagSlot.textContent = "Приманка";
          }
          feedbackBox.className = "lesson-feedback lesson-feedback--neutral";
          feedbackBox.replaceChildren(
            createIcon("info", { size: 18 }),
            document.createTextNode(hs.explain)
          );
        }
      });
    }

    // Реалистичное окно браузера с фейковым сайтом раздачи скинов
    const browser = document.createElement("div");
    browser.className = "site-sim";

    // 1) Верхняя панель браузера + кликабельная адресная строка
    const chromeBar = document.createElement("div");
    chromeBar.className = "site-sim__chrome";

    const dots = document.createElement("div");
    dots.className = "site-sim__dots";
    dots.setAttribute("aria-hidden", "true");
    for (const c of ["red", "amber", "green"]) {
      const d = document.createElement("span");
      d.className = `site-sim__dot site-sim__dot--${c}`;
      dots.appendChild(d);
    }

    const urlHs = byKind.urlbar || screen.hotspots[0];
    const urlBtn = document.createElement("button");
    urlBtn.className = "site-sim__urlbar";
    urlBtn.setAttribute("translate", "no");

    const notSec = document.createElement("span");
    notSec.className = "site-sim__notsecure";
    notSec.append(createIcon("alertTriangle", { size: 13 }), document.createTextNode("Не защищено"));

    const urlText = document.createElement("span");
    urlText.className = "site-sim__urltext";
    urlText.textContent = urlHs.label;

    const urlStamp = document.createElement("span");
    urlStamp.className = "site-sim__stamp";
    urlStamp.hidden = true;

    urlBtn.append(notSec, urlText, urlStamp);
    bindHotspot(urlBtn, urlHs, urlStamp);

    chromeBar.append(dots, urlBtn);

    // 2) Содержимое фейкового сайта CS2 Drop
    const page = document.createElement("div");
    page.className = "site-sim__page";

    // Шапка фейкового сайта (кликабельная)
    const navHs = byKind.topbar;
    if (navHs) {
      const siteNavBtn = document.createElement("button");
      siteNavBtn.className = "site-sim__sitenav";

      const siteLogo = document.createElement("span");
      siteLogo.className = "site-sim__logo";
      siteLogo.setAttribute("translate", "no");
      const logoDot = document.createElement("span");
      logoDot.className = "site-sim__logo-mark";
      logoDot.textContent = "CS2";
      const logoName = document.createElement("span");
      logoName.textContent = "DROP · STEAM PARTNERS";
      siteLogo.append(logoDot, logoName);

      const onlineWrap = document.createElement("span");
      onlineWrap.className = "site-sim__online";
      const liveDot = document.createElement("span");
      liveDot.className = "site-sim__livedot";
      const navStamp = document.createElement("span");
      navStamp.className = "site-sim__stamp";
      navStamp.hidden = true;
      onlineWrap.append(liveDot, document.createTextNode("1 428 онлайн"), navStamp);

      siteNavBtn.append(siteLogo, onlineWrap);
      bindHotspot(siteNavBtn, navHs, navStamp);
      page.appendChild(siteNavBtn);
    }

    // Главный экран фейкового сайта (2 колонки: контент + витрина ножа)
    const heroGrid = document.createElement("div");
    heroGrid.className = "site-sim__hero";

    const leftCol = document.createElement("div");
    leftCol.className = "site-sim__left";

    // Заголовок-приманка (кликабельный)
    const heroHs = byKind.hero || byKind.headline;
    const heroBtn = document.createElement("button");
    heroBtn.className = "site-sim__headline";

    const promoEyebrow = document.createElement("span");
    promoEyebrow.className = "site-sim__eyebrow";
    promoEyebrow.textContent = "★ ПОДАРОК ОТ ПАРТНЁРОВ";

    const promoTitle = document.createElement("span");
    promoTitle.className = "site-sim__h2";
    promoTitle.textContent = "Редкий нож CS2 бесплатно!";

    const promoSub = document.createElement("span");
    promoSub.className = "site-sim__sub";
    promoSub.textContent = "Выпал предмет за 18 500 ₽ — подтвердите аккаунт, чтобы забрать";

    const heroStamp = document.createElement("span");
    heroStamp.className = "site-sim__stamp";
    heroStamp.hidden = true;

    heroBtn.append(promoEyebrow, promoTitle, promoSub, heroStamp);
    if (heroHs) bindHotspot(heroBtn, heroHs, heroStamp);

    // Таймер спешки (кликабельный + реально тикает!)
    const timerHs = byKind.timer || byKind.pill;
    const timerBtn = document.createElement("button");
    timerBtn.className = "site-sim__timer";

    const timerTextWrap = document.createElement("span");
    timerTextWrap.className = "site-sim__timer-label";
    const timerClock = document.createElement("strong");
    timerClock.className = "site-sim__timer-val tabular-nums";
    let secLeft = 4 * 60 + 19;
    const formatClock = (sec) => {
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      return `${m}:${s}`;
    };
    timerClock.textContent = formatClock(secLeft);
    timerTextWrap.append(
      createIcon("clock", { size: 16 }),
      document.createTextNode("Успейте забрать! Осталось "),
      timerClock
    );

    const timerStamp = document.createElement("span");
    timerStamp.className = "site-sim__stamp";
    timerStamp.hidden = true;

    timerBtn.append(timerTextWrap, timerStamp);
    if (timerHs) bindHotspot(timerBtn, timerHs, timerStamp);

    activeInterval = setInterval(() => {
      secLeft = secLeft > 12 ? secLeft - 1 : 4 * 60 + 19;
      timerClock.textContent = formatClock(secLeft);
    }, 1000);

    // Кнопка входа через Steam Guard (кликабельная)
    const ctaHs = byKind.cta;
    const ctaBtn = document.createElement("button");
    ctaBtn.className = "site-sim__cta";

    const ctaInner = document.createElement("span");
    ctaInner.className = "site-sim__cta-inner";
    ctaInner.append(
      createIcon("lock", { size: 17 }),
      document.createTextNode(ctaHs ? ctaHs.label : "Войти через Steam и ввести код Steam Guard")
    );

    const ctaStamp = document.createElement("span");
    ctaStamp.className = "site-sim__stamp";
    ctaStamp.hidden = true;

    ctaBtn.append(ctaInner, ctaStamp);
    if (ctaHs) bindHotspot(ctaBtn, ctaHs, ctaStamp);

    leftCol.append(heroBtn, timerBtn, ctaBtn);

    // Правая витрина скина CS2 (тоже кликабельна — срабатывает как приманка hero)
    const skinCard = document.createElement("button");
    skinCard.className = "site-sim__skin";

    const skinRarity = document.createElement("span");
    skinRarity.className = "site-sim__skin-tag";
    skinRarity.textContent = "★ ТАЙНОЕ · ДРОП";

    const skinTitle = document.createElement("span");
    skinTitle.className = "site-sim__skin-name";
    skinTitle.textContent = "Керамбит | Градиент";

    const skinPrice = document.createElement("span");
    skinPrice.className = "site-sim__skin-price tabular-nums";
    skinPrice.textContent = "0 ₽ вместо 18 500 ₽";

    const skinStamp = document.createElement("span");
    skinStamp.className = "site-sim__stamp";
    skinStamp.hidden = true;

    skinCard.append(skinRarity, createKnifeSvg(), skinTitle, skinPrice, skinStamp);
    if (heroHs) bindHotspot(skinCard, heroHs, skinStamp);

    heroGrid.append(leftCol, skinCard);
    page.appendChild(heroGrid);
    browser.append(chromeBar, page);

    updateCounter();
    card.append(headRow, browser, feedbackBox);
    stage.replaceChildren(card);
    navBar.replaceChildren(buildPrevButton(), nextBtn);
  }

  // --- 6. Экран "quiz-select" ---
  function renderQuizSelectScreen(screen) {
    const isMulti = screen.mode === "multi";
    const selected = new Set();
    let checked = false;

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--quiz";
    card.dataset.dir = navDirection;

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    const prompt = document.createElement("p");
    prompt.className = "lesson-quiz__prompt";
    prompt.textContent = screen.prompt || (isMulti ? t.multiHint : t.singleHint);

    card.append(h1, prompt);

    const optionsWrap = document.createElement("div");
    optionsWrap.className =
      screen.options.length >= 6
        ? "lesson-options lesson-options--grid"
        : "lesson-options";
    optionsWrap.setAttribute("role", isMulti ? "group" : "radiogroup");
    optionsWrap.setAttribute("aria-label", screen.title);

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "lesson-feedback";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.hidden = true;

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "btn btn--primary lesson-nav-next";
    checkBtn.textContent = t.checkAnswer;
    checkBtn.disabled = true;

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "btn btn--secondary";
    retryBtn.textContent = t.tryAgain;
    retryBtn.hidden = true;

    const nextBtn = buildNextButton();
    nextBtn.hidden = true;

    const optionButtons = [];

    function syncOptionsUI() {
      for (const { opt, btn } of optionButtons) {
        const isSel = selected.has(opt.id);
        btn.classList.toggle("is-selected", isSel);
        btn.setAttribute(isMulti ? "aria-pressed" : "aria-checked", String(isSel));
        btn.disabled = checked;

        btn.classList.remove("is-correct", "is-wrong", "is-missed");
        if (checked) {
          if (opt.correct && isSel) btn.classList.add("is-correct");
          else if (!opt.correct && isSel) btn.classList.add("is-wrong");
          else if (opt.correct && !isSel) btn.classList.add("is-missed");
        }
      }
      checkBtn.disabled = checked || selected.size === 0;
    }

    for (const opt of screen.options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lesson-option";
      if (!isMulti) btn.setAttribute("role", "radio");

      const indicator = document.createElement("span");
      indicator.className = isMulti ? "lesson-option__check" : "lesson-option__radio";
      indicator.setAttribute("aria-hidden", "true");

      const label = document.createElement("span");
      label.className = "lesson-option__label";
      label.textContent = opt.label;

      btn.append(indicator, label);

      btn.addEventListener("click", () => {
        if (checked) return;
        if (isMulti) {
          if (selected.has(opt.id)) selected.delete(opt.id);
          else selected.add(opt.id);
        } else {
          selected.clear();
          selected.add(opt.id);
        }
        syncOptionsUI();
      });

      optionsWrap.appendChild(btn);
      optionButtons.push({ opt, btn });
    }

    checkBtn.addEventListener("click", () => {
      checked = true;
      const isPerfect = screen.options.every((opt) => Boolean(opt.correct) === selected.has(opt.id));

      feedbackBox.hidden = false;
      feedbackBox.className = `lesson-feedback ${isPerfect ? "lesson-feedback--safe" : "lesson-feedback--warn"}`;
      feedbackBox.replaceChildren(
        createIcon(isPerfect ? "checkCircle" : "alertTriangle", { size: 18 }),
        document.createTextNode(isPerfect ? screen.feedbackCorrect : screen.feedbackWrong)
      );

      checkBtn.hidden = true;
      retryBtn.hidden = isPerfect;
      nextBtn.hidden = false;
      syncOptionsUI();
      nextBtn.focus();
    });

    retryBtn.addEventListener("click", () => {
      checked = false;
      selected.clear();
      feedbackBox.hidden = true;
      checkBtn.hidden = false;
      retryBtn.hidden = true;
      nextBtn.hidden = true;
      syncOptionsUI();
      if (optionButtons[0]) optionButtons[0].btn.focus();
    });

    card.append(optionsWrap, feedbackBox);
    stage.replaceChildren(card);

    const rightGroup = document.createElement("div");
    rightGroup.className = "lesson-navbar__right";
    rightGroup.append(retryBtn, checkBtn, nextBtn);

    navBar.replaceChildren(buildPrevButton(), rightGroup);
    syncOptionsUI();
  }

  // --- 7. Экран "dialog": реалистичный чат в стиле Telegram ---
  function renderDialogScreen(screen) {
    let turnIdx = 0;
    let answeredCorrectly = false;

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--dialog";
    card.dataset.dir = navDirection;

    const headRow = document.createElement("div");
    headRow.className = "lesson-interactive-head";

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    headRow.append(h1);

    // Окно в стиле реального Telegram Desktop
    const tgApp = document.createElement("div");
    tgApp.className = "ltg-app";

    // Шапка чата Telegram
    const tgHeader = document.createElement("div");
    tgHeader.className = "ltg-app__header";

    const tgPeer = document.createElement("div");
    tgPeer.className = "ltg-app__peer";

    const tgAvatar = document.createElement("span");
    tgAvatar.className = "ltg-app__avatar";
    tgAvatar.textContent = (screen.speaker || "М").slice(0, 1);
    const tgOnlineDot = document.createElement("span");
    tgOnlineDot.className = "ltg-app__online-dot";
    tgAvatar.appendChild(tgOnlineDot);

    const tgPeerInfo = document.createElement("div");
    tgPeerInfo.className = "ltg-app__peer-info";
    const tgName = document.createElement("strong");
    tgName.className = "ltg-app__peer-name";
    tgName.textContent = screen.speaker || "Макс";
    const tgStatus = document.createElement("span");
    tgStatus.className = "ltg-app__peer-status";
    tgStatus.textContent = screen.speakerStatus || "в сети";
    tgPeerInfo.append(tgName, tgStatus);

    tgPeer.append(tgAvatar, tgPeerInfo);

    const tgHeaderRight = document.createElement("div");
    tgHeaderRight.className = "ltg-app__tools";

    const tgToolsIcons = document.createElement("span");
    tgToolsIcons.className = "ltg-app__tool-icons";
    tgToolsIcons.setAttribute("aria-hidden", "true");
    tgToolsIcons.append(
      createIcon("search", { size: 17 }),
      createIcon("phone", { size: 16 })
    );

    const turnMeta = document.createElement("span");
    turnMeta.className = "ltg-app__step tabular-nums";

    tgHeaderRight.append(tgToolsIcons, turnMeta);
    tgHeader.append(tgPeer, tgHeaderRight);

    // Лента сообщений Telegram (сообщения накапливаются по ходу диалога!)
    const msgFeed = document.createElement("div");
    msgFeed.className = "ltg-app__messages";

    const dayPill = document.createElement("div");
    dayPill.className = "ltg-app__day";
    dayPill.textContent = "Сегодня";
    msgFeed.appendChild(dayPill);

    // Нижняя панель быстрых ответов в стиле Telegram
    const composer = document.createElement("div");
    composer.className = "ltg-app__composer";

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "ltg-app__feedback";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.hidden = true;

    const composerHint = document.createElement("div");
    composerHint.className = "ltg-app__composer-hint";
    composerHint.textContent = t.dialogReplyPrompt || "Выберите ответ:";

    const choicesWrap = document.createElement("div");
    choicesWrap.className = "ltg-app__choices";

    composer.append(feedbackBox, composerHint, choicesWrap);
    tgApp.append(tgHeader, msgFeed, composer);

    const nextTurnBtn = document.createElement("button");
    nextTurnBtn.type = "button";
    nextTurnBtn.className = "btn btn--primary lesson-nav-next";
    nextTurnBtn.hidden = true;

    const finishDialogBtn = buildNextButton();
    finishDialogBtn.hidden = true;

    function scrollFeedToBottom() {
      requestAnimationFrame(() => {
        msgFeed.scrollTop = msgFeed.scrollHeight;
      });
    }

    function appendIncomingMessage(turn) {
      const row = document.createElement("div");
      row.className = "ltg-msg ltg-msg--in";

      const bubble = document.createElement("div");
      bubble.className = "ltg-msg__bubble";

      const textEl = document.createElement("p");
      textEl.className = "ltg-msg__text";
      textEl.textContent = turn.prompt;
      bubble.appendChild(textEl);

      if (turn.link) {
        const linkEl = document.createElement("span");
        linkEl.className = "ltg-msg__link";
        linkEl.setAttribute("translate", "no");
        linkEl.textContent = turn.link;
        bubble.appendChild(linkEl);
      }

      if (turn.qrCard) {
        const qrAttach = document.createElement("div");
        qrAttach.className = "ltg-msg__qr";
        const qrWrap = document.createElement("span");
        qrWrap.className = "ltg-msg__qr-img";
        qrWrap.appendChild(createQrSvg(62));
        const qrMeta = document.createElement("div");
        qrMeta.className = "ltg-msg__qr-meta";
        const qrTitle = document.createElement("strong");
        qrTitle.textContent = "QR-код входа Discord";
        const qrSub = document.createElement("span");
        qrSub.textContent = "Наведите камеру в приложении";
        qrMeta.append(qrTitle, qrSub);
        qrAttach.append(qrWrap, qrMeta);
        bubble.appendChild(qrAttach);
      }

      const meta = document.createElement("span");
      meta.className = "ltg-msg__meta tabular-nums";
      meta.textContent = turn.time || "18:14";
      bubble.appendChild(meta);

      row.appendChild(bubble);
      msgFeed.appendChild(row);
      scrollFeedToBottom();
    }

    function appendOutgoingMessage(text, time) {
      const row = document.createElement("div");
      row.className = "ltg-msg ltg-msg--out";

      const bubble = document.createElement("div");
      bubble.className = "ltg-msg__bubble";

      const textEl = document.createElement("p");
      textEl.className = "ltg-msg__text";
      textEl.textContent = text;

      const meta = document.createElement("span");
      meta.className = "ltg-msg__meta tabular-nums";
      meta.textContent = `${time || "18:14"} ✓✓`;

      bubble.append(textEl, meta);
      row.appendChild(bubble);
      msgFeed.appendChild(row);
      scrollFeedToBottom();
    }

    function renderTurn() {
      answeredCorrectly = false;
      const turn = screen.turns[turnIdx];
      turnMeta.textContent = t.dialogStepLabel
        .replace("{current}", String(turnIdx + 1))
        .replace("{total}", String(screen.turns.length));

      appendIncomingMessage(turn);

      feedbackBox.hidden = true;
      nextTurnBtn.hidden = true;
      finishDialogBtn.hidden = true;

      choicesWrap.replaceChildren();
      for (const choice of turn.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ltg-reply-btn";

        const label = document.createElement("span");
        label.className = "ltg-reply-btn__text";
        label.textContent = choice.text;

        const sendIc = createIcon("send", { size: 15, className: "ltg-reply-btn__icon" });
        btn.append(label, sendIc);

        btn.addEventListener("click", () => {
          if (answeredCorrectly) return;
          feedbackBox.hidden = false;

          if (choice.correct) {
            answeredCorrectly = true;
            btn.classList.add("is-correct");
            appendOutgoingMessage(choice.text, turn.time);

            feedbackBox.className = "ltg-app__feedback ltg-app__feedback--safe";
            feedbackBox.replaceChildren(
              createIcon("checkCircle", { size: 16 }),
              document.createTextNode(choice.reply)
            );

            for (const other of choicesWrap.querySelectorAll("button")) {
              other.disabled = true;
            }

            if (turnIdx < screen.turns.length - 1) {
              nextTurnBtn.textContent = t.dialogCorrectNext;
              nextTurnBtn.hidden = false;
              nextTurnBtn.focus();
            } else {
              finishDialogBtn.hidden = false;
              finishDialogBtn.focus();
            }
          } else {
            btn.classList.add("is-wrong");
            feedbackBox.className = "ltg-app__feedback ltg-app__feedback--warn";
            feedbackBox.replaceChildren(
              createIcon("alertTriangle", { size: 16 }),
              document.createTextNode(choice.reply)
            );
          }
        });

        choicesWrap.appendChild(btn);
      }
    }

    nextTurnBtn.addEventListener("click", () => {
      turnIdx += 1;
      renderTurn();
    });

    card.append(headRow, tgApp);
    stage.replaceChildren(card);

    const rightGroup = document.createElement("div");
    rightGroup.className = "lesson-navbar__right";
    rightGroup.append(nextTurnBtn, finishDialogBtn);

    navBar.replaceChildren(buildPrevButton(), rightGroup);
    renderTurn();
  }

  // --- 8. Экран "quiz-order" ---
  function renderQuizOrderScreen(screen) {
    let items = screen.items.map((item) => ({ ...item }));
    let checked = false;

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--order";
    card.dataset.dir = navDirection;

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    const prompt = document.createElement("p");
    prompt.className = "lesson-quiz__prompt";
    prompt.textContent = t.orderHint;

    const listEl = document.createElement("ol");
    listEl.className = "lesson-order-list";

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "lesson-feedback";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.hidden = true;

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "btn btn--primary lesson-nav-next";
    checkBtn.textContent = t.checkAnswer;

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "btn btn--secondary";
    retryBtn.textContent = t.tryAgain;
    retryBtn.hidden = true;

    const nextBtn = buildNextButton();
    nextBtn.hidden = true;

    function renderList() {
      listEl.replaceChildren();
      items.forEach((item, index) => {
        const li = document.createElement("li");
        li.className = "lesson-order-item";

        if (checked) {
          const isRightPos = item.order === index + 1;
          li.classList.add(isRightPos ? "is-correct" : "is-wrong");
        }

        const num = document.createElement("span");
        num.className = "lesson-order-item__num tabular-nums";
        num.textContent = String(index + 1);

        const text = document.createElement("span");
        text.className = "lesson-order-item__text";
        text.textContent = item.text;

        const controls = document.createElement("div");
        controls.className = "lesson-order-item__controls";

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "lesson-order-btn";
        upBtn.setAttribute("aria-label", `${t.moveUp}: ${item.text}`);
        upBtn.disabled = checked || index === 0;
        upBtn.appendChild(createIcon("arrowUp", { size: 15 }));
        upBtn.addEventListener("click", () => {
          [items[index - 1], items[index]] = [items[index], items[index - 1]];
          renderList();
        });

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "lesson-order-btn";
        downBtn.setAttribute("aria-label", `${t.moveDown}: ${item.text}`);
        downBtn.disabled = checked || index === items.length - 1;
        downBtn.appendChild(createIcon("arrowDown", { size: 15 }));
        downBtn.addEventListener("click", () => {
          [items[index + 1], items[index]] = [items[index], items[index + 1]];
          renderList();
        });

        controls.append(upBtn, downBtn);
        li.append(num, text, controls);
        listEl.appendChild(li);
      });
    }

    checkBtn.addEventListener("click", () => {
      checked = true;
      const isPerfect = items.every((item, idx) => item.order === idx + 1);

      feedbackBox.hidden = false;
      feedbackBox.className = `lesson-feedback ${isPerfect ? "lesson-feedback--safe" : "lesson-feedback--warn"}`;
      feedbackBox.replaceChildren(
        createIcon(isPerfect ? "checkCircle" : "alertTriangle", { size: 18 }),
        document.createTextNode(isPerfect ? screen.feedbackCorrect : screen.feedbackWrong)
      );

      checkBtn.hidden = true;
      retryBtn.hidden = isPerfect;
      nextBtn.hidden = false;
      renderList();
      nextBtn.focus();
    });

    retryBtn.addEventListener("click", () => {
      checked = false;
      feedbackBox.hidden = true;
      checkBtn.hidden = false;
      retryBtn.hidden = true;
      nextBtn.hidden = true;
      renderList();
    });

    card.append(h1, prompt, listEl, feedbackBox);
    stage.replaceChildren(card);

    const rightGroup = document.createElement("div");
    rightGroup.className = "lesson-navbar__right";
    rightGroup.append(retryBtn, checkBtn, nextBtn);

    navBar.replaceChildren(buildPrevButton(), rightGroup);
    renderList();
  }

  // --- 9. Экран "summary" с лёгким салютом искр ---
  function renderSummaryScreen(screen) {
    if (!completionResult) {
      completionResult = completeLessonInStorage(lesson.id);
    }

    const card = document.createElement("article");
    card.className = "card lesson-screen lesson-screen--summary";
    card.dataset.dir = navDirection;

    const head = document.createElement("div");
    head.className = "lesson-summary__head";

    const iconBox = document.createElement("span");
    iconBox.className = "lesson-summary__icon";
    iconBox.appendChild(createIcon("shieldCheck", { size: 28 }));

    // Лёгкий CSS-всплеск искр при завершении урока (отключается при reduced-motion)
    const sparks = document.createElement("span");
    sparks.className = "lesson-sparks";
    sparks.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 8; i += 1) {
      const sp = document.createElement("span");
      sp.className = "lesson-sparks__dot";
      sp.style.setProperty("--angle", `${i * 45}deg`);
      sparks.appendChild(sp);
    }
    iconBox.appendChild(sparks);

    const headCopy = document.createElement("div");
    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = t.summaryHeading;

    const rewardRow = document.createElement("div");
    rewardRow.className = "lesson-summary__rewards";

    const xpBadge = document.createElement("span");
    xpBadge.className = completionResult.earnedXp > 0 ? "badge badge--safe tabular-nums" : "badge badge--neutral";
    xpBadge.append(
      createIcon("award", { size: 14 }),
      document.createTextNode(
        completionResult.earnedXp > 0
          ? t.summaryEarnedXp.replace("{xp}", String(completionResult.earnedXp))
          : t.summaryRepeatNote
      )
    );
    rewardRow.appendChild(xpBadge);

    for (const badge of completionResult.newBadges) {
      const bEl = document.createElement("span");
      bEl.className = "badge badge--accent";
      bEl.append(
        createIcon("sparkles", { size: 14 }),
        document.createTextNode(t.summaryBadgeEarned.replace("{title}", badge.title))
      );
      rewardRow.appendChild(bEl);
    }

    headCopy.append(h1, rewardRow);
    head.append(iconBox, headCopy);

    const list = document.createElement("ol");
    list.className = "lesson-summary__list";

    for (const point of screen.points) {
      const li = document.createElement("li");
      li.className = "lesson-summary__item";
      li.append(createIcon("checkCircle", { size: 18, className: "lesson-summary__check" }));
      const span = document.createElement("span");
      span.textContent = point;
      li.appendChild(span);
      list.appendChild(li);
    }

    card.append(head, list);
    stage.replaceChildren(card);

    const backListBtn = document.createElement("a");
    backListBtn.className = "btn btn--secondary";
    backListBtn.href = "#/lessons";
    backListBtn.textContent = t.backToList;

    const nextLesson = LESSONS.find((l) => l.id === lesson.id + 1);
    const primaryLink = document.createElement("a");
    primaryLink.className = "btn btn--primary";
    if (nextLesson) {
      primaryLink.href = `#/lesson?id=${nextLesson.id}`;
      primaryLink.textContent = t.nextLessonCta;
    } else {
      primaryLink.href = "#/test";
      primaryLink.textContent = t.goToFinalTest;
    }

    navBar.replaceChildren(backListBtn, primaryLink);
  }

  function renderScreen() {
    clearActiveTimer();
    const total = lesson.screens.length;
    const screen = lesson.screens[screenIdx];

    stepCounter.textContent = `${screenIdx + 1} / ${total}`;
    progressFill.style.width = `${Math.round(((screenIdx + 1) / total) * 100)}%`;

    if (screen.type === "story") {
      renderStoryScreen(screen);
    } else if (screen.type === "cards") {
      renderCardsScreen(screen);
    } else if (screen.type === "xray-url") {
      renderXrayUrlScreen(screen);
    } else if (screen.type === "vt-sim") {
      renderVtSimScreen(screen);
    } else if (screen.type === "hotspot-inspect") {
      renderHotspotScreen(screen);
    } else if (screen.type === "quiz-select") {
      renderQuizSelectScreen(screen);
    } else if (screen.type === "dialog") {
      renderDialogScreen(screen);
    } else if (screen.type === "quiz-order") {
      renderQuizOrderScreen(screen);
    } else if (screen.type === "summary") {
      renderSummaryScreen(screen);
    }
  }

  renderScreen();

  return () => {
    clearActiveTimer();
    document.body.classList.remove("is-lesson-mode");
  };
}
