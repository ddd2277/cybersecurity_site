/**
 * Приложение SafeCheck внутри симуляции Windows 11.
 *
 * Работает по заранее описанным «паспортам» вымышленных файлов и ссылок (data/files.js).
 * Поддерживает:
 * - многослойную проверку файлов с честными таймерами (игровое время идёт параллельно):
 *   1) Быстрый осмотр — бесплатно, 2 с;
 *   2) Репутация по хешу — 10 с, лимит 6 за игру;
 *   3) Разрешения APK — 15 с (только для .apk);
 *   4) Песочница (лог поведения) — 40 с, лимит 3 за игру.
 * - проверку ссылок (2 с): цепочка редиректов, возраст домена, сходство с брендами
 *   и безопасный предпросмотр макета страницы;
 * - честные «серые зоны» и напоминание: вердикт сканера — подсказка, а не истина.
 */

import { SIM_FILES, SIM_LINKS } from "../../data/files.js";
import { getSimUI } from "../../data/sim-ui.js";
import { createIcon } from "../icons.js";

const REPUTATION_LIMIT = 6;
const SANDBOX_LIMIT = 3;

const LAYER_DURATIONS = {
  quick: 2,
  reputation: 10,
  permissions: 15,
  sandbox: 40,
  link: 2,
};

/**
 * Создаёт контроллер приложения SafeCheck и регистрирует его в оболочке ОС.
 * @param {{
 *   os: any,
 *   score: ReturnType<import("./score.js").createScoreEngine>
 * }} deps
 */
export function createSafeCheckApp({ os, score }) {
  const t = getSimUI().safecheck;

  let reputationLeft = REPUTATION_LIMIT;
  let sandboxLeft = SANDBOX_LIMIT;

  /** @type {Array<{ key: string, kind: "file" | "link", id: string, name: string }>} */
  const queue = [];
  let selectedKey = null;

  /** Завершённые слои проверки по ключу объекта: Set<string> */
  /** @type {Map<string, Set<string>>} */
  const completedLayers = new Map();

  /** Активные идущие проверки (работают в фоне, пока игрок делает другие дела) */
  /** @type {Map<string, { layer: string, totalSec: number, remainingSec: number, intervalId: number }>} */
  const activeScans = new Map();

  /** @type {HTMLElement | null} */
  let rootEl = null;

  /**
   * Ищет паспорт файла или ссылки в data/files.js (или создаёт безопасный базовый для системных файлов).
   */
  function resolvePassport(kind, target) {
    if (kind === "link") {
      const id = typeof target === "string" ? target : target?.id;
      if (id && SIM_LINKS[id]) return SIM_LINKS[id];
      const byUrl = Object.values(SIM_LINKS).find((l) => l.url === target?.url);
      return byUrl || null;
    }

    const id = typeof target === "string" ? target : target?.id;
    if (id && SIM_FILES[id]) return SIM_FILES[id];
    const byName = Object.values(SIM_FILES).find((f) => f.name === target?.name);
    return byName || null;
  }

  /**
   * Добавляет объект в очередь SafeCheck и выбирает его.
   */
  function enqueueObject(kind, target) {
    const passport = resolvePassport(kind, target);
    if (!passport) return null;

    const key = `${kind}:${passport.id}`;
    if (!queue.some((item) => item.key === key)) {
      queue.unshift({
        key,
        kind,
        id: passport.id,
        name: kind === "link" ? passport.url : passport.name,
      });
    }
    if (!completedLayers.has(key)) {
      completedLayers.set(key, new Set());
    }
    selectedKey = key;
    return { key, passport };
  }

  /**
   * Запускает слой проверки с реальным обратным отсчётом (в секундах).
   */
  function startLayerScan(key, kind, passport, layer) {
    const doneSet = completedLayers.get(key) || new Set();
    completedLayers.set(key, doneSet);

    if (doneSet.has(layer)) return;
    const scanKey = `${key}::${layer}`;
    if (activeScans.has(scanKey)) return;

    if (layer === "reputation") {
      if (reputationLeft <= 0) return;
      reputationLeft -= 1;
    } else if (layer === "sandbox") {
      if (sandboxLeft <= 0) return;
      sandboxLeft -= 1;
    }

    const durationSec = LAYER_DURATIONS[layer] || 2;
    const isObviouslyBenign = !passport.malicious && passport.id === "desktop-readme";
    score.recordScan(
      passport.id,
      layer === "link" ? "quick" : /** @type {any} */ (layer),
      isObviouslyBenign
    );

    const stateObj = {
      layer,
      totalSec: durationSec,
      remainingSec: durationSec,
      intervalId: 0,
    };

    const startTime = Date.now();
    stateObj.intervalId = window.setInterval(() => {
      const passed = (Date.now() - startTime) / 1000;
      const left = Math.max(0, durationSec - passed);
      stateObj.remainingSec = left;

      if (left <= 0.05) {
        clearInterval(stateObj.intervalId);
        activeScans.delete(scanKey);
        doneSet.add(layer);

        const layerTitle =
          layer === "link"
            ? t.linkTypeBadge
            : t.layers[layer]?.title || layer;
        const displayName = kind === "link" ? passport.url : passport.name;

        os.notify({
          app: "SafeCheck",
          title: t.scanDoneToastTitle,
          message: t.scanDoneToastBody
            .replace("{name}", displayName)
            .replace("{layer}", layerTitle),
          icon: "shieldCheck",
          onClick: () => {
            selectedKey = key;
            os.openApp("safecheck");
          },
        });
      }

      render();
    }, 200);

    activeScans.set(scanKey, stateObj);
    render();
  }

  /**
   * Определяет подсказочный уровень вердикта на основе уже раскрытых признаков.
   * @param {Array<import("../../data/files.js").Clue>} clues
   */
  function computeVisibleLevel(clues) {
    if (clues.some((c) => c.severity === "danger")) return "danger";
    if (clues.some((c) => c.severity === "warn")) return "warn";
    return "safe";
  }

  /**
   * Рендерит список признаков с иконками (цвет всегда дублируется иконкой и текстом).
   * @param {Array<import("../../data/files.js").Clue>} clues
   */
  function buildClueList(clues) {
    const ul = document.createElement("ul");
    ul.className = "sc-clues";
    for (const clue of clues) {
      const li = document.createElement("li");
      li.className = `sc-clues__item sc-clues__item--${clue.severity}`;
      const iconName =
        clue.severity === "danger"
          ? "xOctagon"
          : clue.severity === "warn"
            ? "alertTriangle"
            : "info";
      li.append(createIcon(iconName, { size: 15, className: "sc-clues__icon" }));
      const span = document.createElement("span");
      span.textContent = clue.text;
      li.appendChild(span);
      ul.appendChild(li);
    }
    return ul;
  }

  /**
   * Рисует заранее подготовленный безопасный макет веб-страницы (для проверки ссылок).
   * @param {import("../../data/files.js").SimLink["preview"]} preview
   */
  function buildLinkPreviewMock(preview) {
    const box = document.createElement("div");
    box.className = `sc-preview-mock sc-preview-mock--${preview.kind}`;

    const bar = document.createElement("div");
    bar.className = "sc-preview-mock__bar";
    bar.append(createIcon("lock", { size: 12 }));
    const urlText = document.createElement("span");
    urlText.className = "sc-preview-mock__url";
    urlText.setAttribute("translate", "no");
    urlText.textContent = preview.addressBar;
    bar.appendChild(urlText);

    const canvas = document.createElement("div");
    canvas.className = "sc-preview-mock__canvas";

    const headline = document.createElement("div");
    headline.className = "sc-preview-mock__headline";
    headline.textContent = preview.headline;

    const sub = document.createElement("p");
    sub.className = "sc-preview-mock__sub";
    sub.textContent = preview.subline;

    canvas.append(headline, sub);

    if (Array.isArray(preview.fields) && preview.fields.length > 0) {
      const fieldsWrap = document.createElement("div");
      fieldsWrap.className = "sc-preview-mock__fields";
      for (const field of preview.fields) {
        const fakeField = document.createElement("div");
        fakeField.className = "sc-preview-mock__field";
        fakeField.textContent = field;
        fieldsWrap.appendChild(fakeField);
      }
      if (preview.buttonText) {
        const fakeBtn = document.createElement("div");
        fakeBtn.className = "sc-preview-mock__btn";
        fakeBtn.textContent = preview.buttonText;
        fieldsWrap.appendChild(fakeBtn);
      }
      canvas.appendChild(fieldsWrap);
    }

    if (preview.note) {
      const note = document.createElement("p");
      note.className = "sc-preview-mock__note";
      note.textContent = preview.note;
      canvas.appendChild(note);
    }

    box.append(bar, canvas);
    return box;
  }

  /**
   * Отрисовывает правую область для выбранного файла (4 слоя сканирования).
   */
  function renderFileInspector(mainPane, key, file) {
    const doneSet = completedLayers.get(key) || new Set();

    // Шапка паспорта файла
    const head = document.createElement("div");
    head.className = "sc-target-head";

    const badge = document.createElement("span");
    badge.className = "badge badge--neutral";
    badge.append(createIcon("file", { size: 13 }), document.createTextNode(t.fileTypeBadge));

    const nameEl = document.createElement("h2");
    nameEl.className = "sc-target-head__name";
    nameEl.textContent = file.name;

    head.append(badge, nameEl);

    const metaGrid = document.createElement("dl");
    metaGrid.className = "sc-meta-grid";
    const metaRows = [
      [t.metaType, doneSet.has("quick") ? file.realType : "Запустите «Быстрый осмотр»"],
      [t.metaSize, `${file.sizeKb} КБ`],
      [t.metaSender, file.sender ? file.sender.name : "Локальный файл"],
    ];
    for (const [label, val] of metaRows) {
      const row = document.createElement("div");
      row.className = "sc-meta-grid__item";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = val;
      row.append(dt, dd);
      metaGrid.appendChild(row);
    }

    // Собираем уже раскрытые признаки для сводного индикатора
    const revealedClues = [];
    for (const layerName of ["quick", "reputation", "permissions", "sandbox"]) {
      if (doneSet.has(layerName) && Array.isArray(file.checks[layerName])) {
        revealedClues.push(...file.checks[layerName]);
      }
    }

    mainPane.append(head, metaGrid);

    if (revealedClues.length > 0) {
      const level = computeVisibleLevel(revealedClues);
      const summary = document.createElement("div");
      summary.className = `sc-verdict-banner sc-verdict-banner--${level}`;
      const iconName =
        level === "danger" ? "shieldX" : level === "warn" ? "shieldAlert" : "shieldCheck";
      summary.append(
        createIcon(iconName, { size: 20 }),
        document.createTextNode(t.verdictLabels[level])
      );
      mainPane.appendChild(summary);
    }

    // Карточки 4 слоёв проверки
    const layersTitle = document.createElement("h3");
    layersTitle.className = "sc-section-title";
    layersTitle.textContent = t.layersHeading;
    mainPane.appendChild(layersTitle);

    const layersWrap = document.createElement("div");
    layersWrap.className = "sc-layers";

    const layerDefs = [
      { id: "quick", available: true, limitLeft: Infinity, limitMax: Infinity },
      { id: "reputation", available: true, limitLeft: reputationLeft, limitMax: REPUTATION_LIMIT },
      {
        id: "permissions",
        available: Array.isArray(file.checks.permissions) && file.checks.permissions.length > 0,
        limitLeft: Infinity,
        limitMax: Infinity,
      },
      { id: "sandbox", available: Boolean(file.checks.sandbox), limitLeft: sandboxLeft, limitMax: SANDBOX_LIMIT },
    ];

    for (const def of layerDefs) {
      const copy = t.layers[def.id];
      const isDone = doneSet.has(def.id);
      const running = activeScans.get(`${key}::${def.id}`);

      const card = document.createElement("section");
      card.className = "sc-layer-card";
      if (isDone) card.classList.add("is-done");

      const top = document.createElement("div");
      top.className = "sc-layer-card__top";

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.className = "sc-layer-card__title";
      title.textContent = copy.title;

      const meta = document.createElement("div");
      meta.className = "sc-layer-card__meta tabular-nums";
      meta.textContent = copy.meta
        .replace("{left}", String(def.limitLeft))
        .replace("{max}", String(def.limitMax));

      const desc = document.createElement("p");
      desc.className = "sc-layer-card__desc";
      desc.textContent = copy.desc;

      info.append(title, meta, desc);

      const actionWrap = document.createElement("div");
      actionWrap.className = "sc-layer-card__action";

      if (!def.available) {
        const na = document.createElement("span");
        na.className = "badge badge--neutral";
        na.textContent = copy.notApplicable || "Недоступно";
        actionWrap.appendChild(na);
      } else if (isDone) {
        const done = document.createElement("span");
        done.className = "badge badge--safe";
        done.append(createIcon("check", { size: 13 }), document.createTextNode(t.doneBadge));
        actionWrap.appendChild(done);
      } else if (running) {
        const badgeRun = document.createElement("span");
        badgeRun.className = "badge badge--neutral tabular-nums";
        badgeRun.textContent = `${Math.ceil(running.remainingSec)} с`;
        actionWrap.appendChild(badgeRun);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = def.id === "quick" ? "btn btn--primary btn--sm" : "btn btn--secondary btn--sm";
        const exhausted = def.limitLeft <= 0;
        btn.disabled = exhausted;
        btn.textContent = exhausted ? t.limitReached : copy.button;
        btn.addEventListener("click", () => startLayerScan(key, "file", file, def.id));
        actionWrap.appendChild(btn);
      }

      top.append(info, actionWrap);
      card.appendChild(top);

      // Честный индикатор прогресса, пока идёт сканирование
      if (running) {
        const pct = Math.min(
          100,
          Math.max(4, Math.round(((running.totalSec - running.remainingSec) / running.totalSec) * 100))
        );
        const progWrap = document.createElement("div");
        progWrap.className = "sc-progress";
        const progLabel = document.createElement("div");
        progLabel.className = "sc-progress__label tabular-nums";
        progLabel.textContent = t.scanningLabel.replace("{sec}", String(Math.ceil(running.remainingSec)));
        const track = document.createElement("div");
        track.className = "sc-progress__track";
        const fill = document.createElement("div");
        fill.className = "sc-progress__fill";
        fill.style.width = `${pct}%`;
        track.appendChild(fill);
        progWrap.append(progLabel, track);
        card.appendChild(progWrap);
      }

      // Результаты слоя после завершения
      if (isDone && Array.isArray(file.checks[def.id])) {
        card.appendChild(buildClueList(file.checks[def.id]));
      }

      layersWrap.appendChild(card);
    }

    mainPane.appendChild(layersWrap);
  }

  /**
   * Отрисовывает правую область для выбранной ссылки (редиректы, возраст домена, макет).
   */
  function renderLinkInspector(mainPane, key, link) {
    const doneSet = completedLayers.get(key) || new Set();
    const isDone = doneSet.has("link");
    const running = activeScans.get(`${key}::link`);

    const head = document.createElement("div");
    head.className = "sc-target-head";

    const badge = document.createElement("span");
    badge.className = "badge badge--neutral";
    badge.append(createIcon("link", { size: 13 }), document.createTextNode(t.linkTypeBadge));

    const urlEl = document.createElement("h2");
    urlEl.className = "sc-target-head__name sc-target-head__url";
    urlEl.setAttribute("translate", "no");
    urlEl.textContent = link.url;

    head.append(badge, urlEl);
    mainPane.appendChild(head);

    if (!isDone && !running) {
      const ctaWrap = document.createElement("div");
      ctaWrap.className = "sc-link-start";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--primary btn--sm";
      btn.textContent = t.linkCheckButton;
      btn.addEventListener("click", () => startLayerScan(key, "link", link, "link"));
      ctaWrap.appendChild(btn);
      mainPane.appendChild(ctaWrap);
      return;
    }

    if (running) {
      const pct = Math.min(
        100,
        Math.max(10, Math.round(((running.totalSec - running.remainingSec) / running.totalSec) * 100))
      );
      const progWrap = document.createElement("div");
      progWrap.className = "sc-progress";
      const progLabel = document.createElement("div");
      progLabel.className = "sc-progress__label";
      progLabel.textContent = t.linkScanning;
      const track = document.createElement("div");
      track.className = "sc-progress__track";
      const fill = document.createElement("div");
      fill.className = "sc-progress__fill";
      fill.style.width = `${pct}%`;
      track.appendChild(fill);
      progWrap.append(progLabel, track);
      mainPane.appendChild(progWrap);
      return;
    }

    // Итоги проверки ссылки
    const level = link.verdictHint || computeVisibleLevel(link.clues);
    const summary = document.createElement("div");
    summary.className = `sc-verdict-banner sc-verdict-banner--${level}`;
    const iconName =
      level === "danger" ? "shieldX" : level === "warn" ? "shieldAlert" : "shieldCheck";
    summary.append(
      createIcon(iconName, { size: 20 }),
      document.createTextNode(t.verdictLabels[level])
    );
    mainPane.appendChild(summary);

    // Признаки
    const cluesTitle = document.createElement("h3");
    cluesTitle.className = "sc-section-title";
    cluesTitle.textContent = t.linkSections.clues;
    mainPane.append(cluesTitle, buildClueList(link.clues));

    // Цепочка редиректов, возраст домена, сходство с брендами
    const infoList = document.createElement("dl");
    infoList.className = "sc-meta-grid sc-meta-grid--wide";

    const rows = [
      [t.linkSections.redirects, link.redirects.join(" → ")],
      [t.linkSections.domainAge, link.domainAge],
      [t.linkSections.brandMatch, link.brandMatch],
    ];
    for (const [label, val] of rows) {
      const row = document.createElement("div");
      row.className = "sc-meta-grid__item";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = val;
      row.append(dt, dd);
      infoList.appendChild(row);
    }
    mainPane.appendChild(infoList);

    // Предпросмотр страницы (заранее нарисованный макет)
    const previewTitle = document.createElement("h3");
    previewTitle.className = "sc-section-title";
    previewTitle.textContent = t.linkSections.preview;
    mainPane.append(previewTitle, buildLinkPreviewMock(link.preview));
  }

  /**
   * Полностью перерисовывает содержимое окна SafeCheck, если оно открыто.
   */
  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    // Левая колонка: список проверяемых объектов и лимиты
    const sidebar = document.createElement("aside");
    sidebar.className = "sc-sidebar";

    const sideHead = document.createElement("div");
    sideHead.className = "sc-sidebar__head";
    sideHead.textContent = t.queueHeading;

    const limits = document.createElement("div");
    limits.className = "sc-limits tabular-nums";
    limits.textContent = `Хеш: ${reputationLeft}/${REPUTATION_LIMIT} · Песочница: ${sandboxLeft}/${SANDBOX_LIMIT}`;

    const listEl = document.createElement("div");
    listEl.className = "sc-queue";

    if (queue.length === 0) {
      const empty = document.createElement("p");
      empty.className = "sc-queue__empty";
      empty.textContent = t.queueEmpty;
      listEl.appendChild(empty);
    } else {
      for (const item of queue) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sc-queue__item";
        btn.title = item.name;
        if (item.key === selectedKey) btn.classList.add("is-active");

        const iconEl = createIcon(item.kind === "link" ? "link" : "file", { size: 15 });
        const labelEl = document.createElement("span");
        labelEl.className = "sc-queue__name";
        labelEl.textContent = item.name;

        btn.append(iconEl, labelEl);
        btn.addEventListener("click", () => {
          selectedKey = item.key;
          render();
        });
        listEl.appendChild(btn);
      }
    }

    sidebar.append(sideHead, limits, listEl);

    // Правая колонка: выбранный объект и слои проверки
    const mainPane = document.createElement("div");
    mainPane.className = "sc-main";

    const disclaimer = document.createElement("div");
    disclaimer.className = "sc-disclaimer";
    disclaimer.append(
      createIcon("info", { size: 15 }),
      document.createTextNode(t.disclaimer)
    );
    mainPane.appendChild(disclaimer);

    const activeItem = queue.find((item) => item.key === selectedKey);
    if (!activeItem) {
      const emptyState = document.createElement("div");
      emptyState.className = "sc-empty";
      const emptyIcon = document.createElement("span");
      emptyIcon.className = "sc-empty__icon";
      emptyIcon.appendChild(createIcon("shieldCheck", { size: 28 }));
      const emptyTitle = document.createElement("h2");
      emptyTitle.className = "sc-empty__title";
      emptyTitle.textContent = t.selectPromptTitle;
      const emptyBody = document.createElement("p");
      emptyBody.className = "sc-empty__body";
      emptyBody.textContent = t.selectPromptBody;
      emptyState.append(emptyIcon, emptyTitle, emptyBody);
      mainPane.appendChild(emptyState);
    } else if (activeItem.kind === "file") {
      const passport = SIM_FILES[activeItem.id];
      if (passport) renderFileInspector(mainPane, activeItem.key, passport);
    } else {
      const passport = SIM_LINKS[activeItem.id];
      if (passport) renderLinkInspector(mainPane, activeItem.key, passport);
    }

    rootEl.append(sidebar, mainPane);
  }

  /**
   * Открывает окно SafeCheck (при передаче объекта сразу добавляет его и запускает
   * быструю 2-секундную проверку ссылки или показывает слои проверки файла).
   */
  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;

    let added = null;
    if (payload?.kind && payload?.target) {
      added = enqueueObject(payload.kind, payload.target);
    }

    const existing = wm.getWindow("app-safecheck");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
    } else {
      rootEl = document.createElement("div");
      rootEl.className = "sc-app";
      render();

      wm.openWindow({
        id: "app-safecheck",
        appId: "safecheck",
        title: t.windowTitle,
        icon: "shieldCheck",
        iconColor: "blue",
        width: 760,
        height: 520,
        minWidth: 520,
        minHeight: 360,
        content: rootEl,
        onClose: () => {
          rootEl = null;
        },
      });
    }

    // Для ссылки при передаче через ПКМ сразу запускаем бесплатную 2-секундную проверку
    if (added && payload.kind === "link") {
      startLayerScan(added.key, "link", added.passport, "link");
    }
  }

  function destroy() {
    for (const scan of activeScans.values()) {
      clearInterval(scan.intervalId);
    }
    activeScans.clear();
    rootEl = null;
  }

  os.registerApp("safecheck", (_api, payload) => open(payload));

  return {
    open,
    destroy,
  };
}
