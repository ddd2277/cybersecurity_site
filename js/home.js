/**
 * Главная страница SafeCheck Academy (#/).
 * Современный визуальный дизайн для школьников:
 * - асимметричный первый экран с интерактивной 3D-иллюстрацией и кликабельными точками;
 * - 3 иллюстрированные интерактивные карточки разделов («Проверяй», «Учись», «Пройди тест»);
 * - одноразовый ИИ-помощник запускается строго при первом заходе.
 */

import { getUI } from "../data/ui.js";
import { createIcon } from "./icons.js";
import { initOnboarding } from "./onboarding.js";

/**
 * Монтирует главную страницу в контейнер `<main>`.
 * @param {HTMLElement} container
 * @returns {() => void} Функция очистки при переходе на другой раздел
 */
export function mountHome(container) {
  const t = getUI();
  const art = t.home.heroArtwork;

  const section = document.createElement("section");
  section.className = "home-section";
  section.setAttribute("aria-labelledby", "home-heading");

  const inner = document.createElement("div");
  inner.className = "container";

  // --- 1. Первый экран: текст слева + интерактивная 3D-сцена справа ---
  const heroGrid = document.createElement("div");
  heroGrid.className = "home-hero-grid";

  const hero = document.createElement("div");
  hero.className = "home-hero";

  const heading = document.createElement("h1");
  heading.id = "home-heading";
  heading.className = "home-hero__title";
  heading.textContent = t.home.heroHeading;

  const lead = document.createElement("p");
  lead.id = "home-lead";
  lead.className = "home-hero__lead";
  lead.textContent = t.home.heroLead;

  const actions = document.createElement("div");
  actions.className = "home-hero__actions";

  const primaryCta = document.createElement("a");
  primaryCta.id = "home-primary-cta";
  primaryCta.className = "btn btn--primary btn--hero";
  primaryCta.href = t.home.primaryCtaHref;
  primaryCta.textContent = t.home.primaryCta;

  const secondaryCta = document.createElement("a");
  secondaryCta.id = "home-secondary-cta";
  secondaryCta.className = "btn btn--secondary btn--hero";
  secondaryCta.href = t.home.secondaryCtaHref;
  secondaryCta.textContent = t.home.secondaryCta;

  actions.append(primaryCta, secondaryCta);
  hero.append(heading, lead, actions);

  // Правая интерактивная 3D-сцена с кликабельными точками
  const visualStage = document.createElement("div");
  visualStage.className = "hero-visual";

  const mediaFrame = document.createElement("div");
  mediaFrame.className = "hero-visual__frame";

  const img = document.createElement("img");
  img.className = "hero-visual__img";
  img.src = art.src;
  img.width = art.width;
  img.height = art.height;
  img.alt = art.alt;
  img.fetchPriority = "high";
  img.decoding = "async";

  mediaFrame.appendChild(img);

  // Интерактивные метки прямо поверх 3D-иллюстрации
  let activeHotspotId = art.hotspots[0].id;
  /** @type {Array<{ hs: any, btn: HTMLButtonElement }>} */
  const hotspotButtons = [];

  const captionBar = document.createElement("div");
  captionBar.className = "hero-visual__caption";
  captionBar.setAttribute("aria-live", "polite");

  const captionIcon = document.createElement("span");
  captionIcon.className = "hero-visual__caption-icon";

  const captionBody = document.createElement("div");
  captionBody.className = "hero-visual__caption-body";
  const captionTitle = document.createElement("strong");
  captionTitle.className = "hero-visual__caption-title";
  const captionText = document.createElement("p");
  captionText.className = "hero-visual__caption-text";
  captionBody.append(captionTitle, captionText);
  captionBar.append(captionIcon, captionBody);

  function selectHotspot(id) {
    activeHotspotId = id;
    const current = art.hotspots.find((h) => h.id === id) || art.hotspots[0];

    for (const { hs, btn } of hotspotButtons) {
      const isAct = hs.id === current.id;
      btn.classList.toggle("is-active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
    }

    captionBar.className = `hero-visual__caption hero-visual__caption--${current.tone}`;
    captionIcon.replaceChildren(createIcon(current.icon, { size: 17 }));
    captionTitle.textContent = current.label;
    captionText.textContent = current.detail;
  }

  for (const hs of art.hotspots) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hero-pin hero-pin--${hs.tone}`;
    btn.style.left = hs.x;
    btn.style.top = hs.y;
    btn.setAttribute("aria-pressed", "false");

    const dot = document.createElement("span");
    dot.className = "hero-pin__pulse";
    dot.setAttribute("aria-hidden", "true");

    const labelSpan = document.createElement("span");
    labelSpan.className = "hero-pin__label";
    labelSpan.textContent = hs.label;

    btn.append(dot, createIcon(hs.icon, { size: 14 }), labelSpan);
    btn.addEventListener("click", () => selectHotspot(hs.id));

    hotspotButtons.push({ hs, btn });
    mediaFrame.appendChild(btn);
  }

  selectHotspot(activeHotspotId);
  visualStage.append(mediaFrame, captionBar);
  heroGrid.append(hero, visualStage);

  // --- 2. Ниже: 3 иллюстрированные интерактивные карточки с текстом ---
  const pillars = document.createElement("section");
  pillars.id = "home-pillars";
  pillars.className = "home-visual-pillars";
  pillars.setAttribute("aria-label", t.home.pillarsLabel);

  for (const pillar of t.home.pillars) {
    const card = document.createElement("a");
    card.className = `visual-tile visual-tile--${pillar.tone}`;
    card.href = pillar.href;
    card.dataset.pillarId = pillar.id;

    const media = document.createElement("div");
    media.className = "visual-tile__media";

    const pImg = document.createElement("img");
    pImg.className = "visual-tile__img";
    pImg.src = pillar.image;
    pImg.width = pillar.width;
    pImg.height = pillar.height;
    pImg.alt = pillar.alt;
    pImg.loading = "lazy";
    pImg.decoding = "async";

    const tag = document.createElement("span");
    tag.className = "visual-tile__tag";
    tag.append(createIcon(pillar.icon, { size: 13 }), document.createTextNode(pillar.tag));

    media.append(pImg, tag);

    const body = document.createElement("div");
    body.className = "visual-tile__body";

    const title = document.createElement("h2");
    title.className = "visual-tile__title";
    title.textContent = pillar.title;

    const text = document.createElement("p");
    text.className = "visual-tile__text";
    text.textContent = pillar.text;

    const cue = document.createElement("span");
    cue.className = "visual-tile__cue";
    cue.append(document.createTextNode(pillar.hoverHint), createIcon("chevronRight", { size: 16 }));

    body.append(title, text, cue);
    card.append(media, body);
    pillars.appendChild(card);
  }

  inner.append(heroGrid, pillars);
  section.appendChild(inner);
  container.replaceChildren(section);

  const cleanupOnboarding = initOnboarding();

  return () => {
    if (typeof cleanupOnboarding === "function") {
      cleanupOnboarding();
    }
  };
}
