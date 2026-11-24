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

  function clearActiveTimer() {
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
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

  // --- 1. Экран "story": 3D-иллюстрация с интерактивной подсказкой + раскрываемый термин ---
  function renderStoryScreen(screen) {
    const card = document.createElement("article");
    card.className = `card lesson-screen lesson-screen--story ${lesson.cover ? "has-visual" : ""}`;
    card.dataset.dir = navDirection;

    const textCol = document.createElement("div");
    textCol.className = "lesson-story-copy";

    const h1 = document.createElement("h1");
    h1.className = "lesson-screen__title";
    h1.textContent = screen.title;

    const text = document.createElement("p");
    text.className = "lesson-screen__text";
    text.textContent = screen.text;

    textCol.append(h1, text);

    if (screen.snippet) {
      const box = document.createElement("div");
      box.className = "lesson-snippet";

      if (screen.snippet.author) {
        const auth = document.createElement("div");
        auth.className = "lesson-snippet__author";
        auth.textContent = screen.snippet.author;
        box.appendChild(auth);
      }

      const val = document.createElement("div");
      val.className =
        screen.snippet.kind === "url" || screen.snippet.kind === "file"
          ? "lesson-snippet__code"
          : "lesson-snippet__quote";
      val.textContent = screen.snippet.value;
      box.appendChild(val);

      if (screen.snippet.caption) {
        const cap = document.createElement("p");
        cap.className = "lesson-snippet__caption";
        cap.textContent = screen.snippet.caption;
        box.appendChild(cap);
      }

      textCol.appendChild(box);
    }

    // Интерактивный термин: кнопка-карточка с подсветкой и раскрытием
    if (screen.term) {
      let termOpen = true;
      const termBtn = document.createElement("button");
      termBtn.type = "button";
      termBtn.className = "lesson-term-btn is-open";
      termBtn.setAttribute("aria-expanded", "true");

      const termTop = document.createElement("span");
      termTop.className = "lesson-term-btn__head";
      termTop.append(
        createIcon("sparkles", { size: 15, className: "lesson-term__icon" }),
        document.createTextNode(screen.term.word),
        createIcon("chevronDown", { size: 15, className: "lesson-term-btn__chev" })
      );

      const termExp = document.createElement("span");
      termExp.className = "lesson-term-btn__body";
      termExp.textContent = screen.term.explanation;

      termBtn.append(termTop, termExp);
      termBtn.addEventListener("click", () => {
        termOpen = !termOpen;
        termBtn.classList.toggle("is-open", termOpen);
        termBtn.setAttribute("aria-expanded", String(termOpen));
        termExp.hidden = !termOpen;
      });
      textCol.appendChild(termBtn);
    }

    card.appendChild(textCol);

    // Визуальная 3D-картинка с интерактивной подсказкой по клику
    if (lesson.cover) {
      const artCol = document.createElement("div");
      artCol.className = `lesson-story-art lesson-story-art--${lesson.tone || "cobalt"}`;

      const img = document.createElement("img");
      img.className = "lesson-story-art__img";
      img.src = lesson.cover.src;
      img.width = lesson.cover.width;
      img.height = lesson.cover.height;
      img.alt = lesson.cover.alt;
      img.decoding = "async";

      let captionShown = false;
      const tipBtn = document.createElement("button");
      tipBtn.type = "button";
      tipBtn.className = "lesson-story-art__tip";
      tipBtn.setAttribute("aria-pressed", "false");
      tipBtn.append(
        createIcon("sparkles", { size: 14 }),
        document.createTextNode(lesson.cover.caption)
      );

      tipBtn.addEventListener("click", () => {
        captionShown = !captionShown;
        tipBtn.classList.toggle("is-highlighted", captionShown);
        tipBtn.setAttribute("aria-pressed", String(captionShown));
      });

      artCol.append(img, tipBtn);
      card.appendChild(artCol);
    }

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

  // --- 4. Экран "vt-sim" ---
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
      let scanned = false;
      let activeTab = "detection";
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

      const fileCard = document.createElement("div");
      fileCard.className = "lesson-vt-box";

      const vtHeader = document.createElement("div");
      vtHeader.className = "lesson-vt-header";

      const scoreBadge = document.createElement("span");
      scoreBadge.className = "lesson-vt-score tabular-nums";
      scoreBadge.textContent = "—";

      const fileInfo = document.createElement("div");
      fileInfo.className = "lesson-vt-fileinfo";
      const fName = document.createElement("div");
      fName.className = "lesson-vt-filename";
      fName.textContent = c.fileName;
      const fMeta = document.createElement("div");
      fMeta.className = "lesson-vt-filemeta";
      fMeta.textContent = c.fileMeta;
      fileInfo.append(fName, fMeta);

      const scanBtn = document.createElement("button");
      scanBtn.type = "button";
      scanBtn.className = "btn btn--primary btn--sm";
      scanBtn.textContent = t.vtScanBtn;

      vtHeader.append(scoreBadge, fileInfo, scanBtn);

      const vtBody = document.createElement("div");
      vtBody.className = "lesson-vt-body";
      vtBody.hidden = true;

      const tabBar = document.createElement("div");
      tabBar.className = "lesson-vt-tabs";
      tabBar.setAttribute("role", "tablist");

      const tabDefs = [
        { id: "detection", label: "Антивирусы" },
        { id: "details", label: "Детали" },
        { id: "behavior", label: "Поведение" },
      ];

      const tabPanel = document.createElement("ul");
      tabPanel.className = "lesson-vt-list";
      tabPanel.setAttribute("role", "tabpanel");

      const tabButtons = [];

      function renderTabContent() {
        tabButtons.forEach((b, idx) => {
          const isSel = tabDefs[idx].id === activeTab;
          b.classList.toggle("is-active", isSel);
          b.setAttribute("aria-selected", String(isSel));
        });

        tabPanel.replaceChildren();
        const rows = c.tabs[activeTab] || [];
        for (const row of rows) {
          const li = document.createElement("li");
          li.className = `lesson-vt-row lesson-vt-row--${row.severity}`;
          const iconName =
            row.severity === "danger"
              ? "xOctagon"
              : row.severity === "warn"
                ? "alertTriangle"
                : "info";
          li.append(createIcon(iconName, { size: 15 }), document.createTextNode(row.text));
          tabPanel.appendChild(li);
        }
      }

      for (const def of tabDefs) {
        const tb = document.createElement("button");
        tb.type = "button";
        tb.className = "lesson-vt-tab";
        tb.setAttribute("role", "tab");
        tb.textContent = def.label;
        tb.addEventListener("click", () => {
          activeTab = def.id;
          renderTabContent();
        });
        tabButtons.push(tb);
        tabBar.appendChild(tb);
      }

      vtBody.append(tabBar, tabPanel);
      fileCard.append(vtHeader, vtBody);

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
              createIcon("checkCircle", { size: 17 }),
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
              createIcon("alertTriangle", { size: 17 }),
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
        scanBtn.textContent = t.vtScanning;

        activeTimer = setTimeout(() => {
          scanned = true;
          scanBtn.hidden = true;
          scoreBadge.textContent = c.scoreText;
          scoreBadge.classList.add(`lesson-vt-score--${c.scoreTone}`);
          vtBody.hidden = false;
          verdictSection.hidden = false;
          renderTabContent();
        }, 450);
      });

      card.append(headRow, fileCard, verdictSection);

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

  // --- 5. Экран "hotspot-inspect" ---
  function renderHotspotScreen(screen) {
    const totalTraps = screen.hotspots.filter((h) => h.trap).length;
    const found = new Set();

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

    const prompt = document.createElement("p");
    prompt.className = "lesson-quiz__prompt";
    prompt.textContent = screen.prompt;

    const browserFrame = document.createElement("div");
    browserFrame.className = "lesson-hotspot-frame";

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "lesson-feedback lesson-feedback--neutral";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.append(createIcon("search", { size: 17 }), document.createTextNode(t.hotspotPromptDefault));

    const nextBtn = buildNextButton();
    nextBtn.disabled = true;

    function updateCounter() {
      counter.textContent = t.hotspotCounter
        .replace("{found}", String(found.size))
        .replace("{total}", String(totalTraps));
      const allFound = found.size >= totalTraps;
      nextBtn.disabled = !allFound;
      if (allFound) counter.className = "badge badge--safe tabular-nums";
    }

    for (const hs of screen.hotspots) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `lesson-hotspot lesson-hotspot--${hs.kind}`;
      btn.setAttribute("aria-pressed", "false");

      if (hs.kind === "urlbar") {
        btn.setAttribute("translate", "no");
        btn.append(createIcon("globe", { size: 14 }), document.createTextNode(hs.label));
      } else if (hs.kind === "pill") {
        btn.append(createIcon("clock", { size: 14 }), document.createTextNode(hs.label));
      } else if (hs.kind === "cta") {
        btn.append(createIcon("lock", { size: 15 }), document.createTextNode(hs.label));
      } else {
        btn.textContent = hs.label;
      }

      btn.addEventListener("click", () => {
        if (hs.trap) {
          found.add(hs.id);
          btn.classList.add("is-trap-found");
          btn.setAttribute("aria-pressed", "true");
          const allFound = found.size >= totalTraps;
          feedbackBox.className = `lesson-feedback ${allFound ? "lesson-feedback--safe" : "lesson-feedback--warn"}`;
          feedbackBox.replaceChildren(
            createIcon(allFound ? "checkCircle" : "alertTriangle", { size: 18 }),
            document.createTextNode(allFound ? screen.doneMessage : hs.explain)
          );
          updateCounter();
          if (allFound) nextBtn.focus();
        } else {
          btn.classList.add("is-checked-safe");
          feedbackBox.className = "lesson-feedback lesson-feedback--neutral";
          feedbackBox.replaceChildren(
            createIcon("info", { size: 18 }),
            document.createTextNode(hs.explain)
          );
        }
      });

      browserFrame.appendChild(btn);
    }

    updateCounter();
    card.append(headRow, prompt, browserFrame, feedbackBox);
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

  // --- 7. Экран "dialog" ---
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

    const turnMeta = document.createElement("span");
    turnMeta.className = "badge badge--neutral tabular-nums";

    headRow.append(h1, turnMeta);

    const chatBubble = document.createElement("div");
    chatBubble.className = "lesson-dialog__chatcard";

    const speakerRow = document.createElement("div");
    speakerRow.className = "lesson-dialog__speaker";
    const av = document.createElement("span");
    av.className = "lesson-dialog__avatar";
    av.textContent = screen.speaker.slice(0, 1);
    const spName = document.createElement("span");
    spName.textContent = screen.speaker;
    speakerRow.append(av, spName);

    const bubbleText = document.createElement("p");
    bubbleText.className = "lesson-dialog__bubble-text";

    chatBubble.append(speakerRow, bubbleText);

    const choicesWrap = document.createElement("div");
    choicesWrap.className = "lesson-dialog__choices";

    const feedbackBox = document.createElement("div");
    feedbackBox.className = "lesson-feedback";
    feedbackBox.setAttribute("aria-live", "polite");
    feedbackBox.hidden = true;

    const nextTurnBtn = document.createElement("button");
    nextTurnBtn.type = "button";
    nextTurnBtn.className = "btn btn--primary lesson-nav-next";
    nextTurnBtn.hidden = true;

    const finishDialogBtn = buildNextButton();
    finishDialogBtn.hidden = true;

    function renderTurn() {
      answeredCorrectly = false;
      const turn = screen.turns[turnIdx];
      turnMeta.textContent = t.dialogStepLabel
        .replace("{current}", String(turnIdx + 1))
        .replace("{total}", String(screen.turns.length));

      bubbleText.textContent = turn.prompt;
      feedbackBox.hidden = true;
      nextTurnBtn.hidden = true;
      finishDialogBtn.hidden = true;

      choicesWrap.replaceChildren();
      for (const choice of turn.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lesson-option lesson-dialog__choice";
        btn.textContent = choice.text;

        btn.addEventListener("click", () => {
          if (answeredCorrectly) return;
          feedbackBox.hidden = false;

          if (choice.correct) {
            answeredCorrectly = true;
            btn.classList.add("is-correct");
            feedbackBox.className = "lesson-feedback lesson-feedback--safe";
            feedbackBox.replaceChildren(
              createIcon("checkCircle", { size: 18 }),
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
            feedbackBox.className = "lesson-feedback lesson-feedback--warn";
            feedbackBox.replaceChildren(
              createIcon("alertTriangle", { size: 18 }),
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

    card.append(headRow, chatBubble, choicesWrap, feedbackBox);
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
