/**
 * Точка входа единого веб-приложения SafeCheck Academy (index.html).
 * Инициализирует общую раскладку и связывает все разделы через клиентский hash-роутер.
 */

import { getUI } from "../data/ui.js";
import { initAmbientBackground } from "./ambient.js";
import { mountHome } from "./home.js";
import { renderLabPage } from "./lab.js";
import { initLayout } from "./layout.js";
import { mountLessonPlayer, mountLessonsList } from "./lessons.js";
import { renderProfilePage } from "./profile.js";
import { renderAdminPage } from "./resultsSync.js";
import { startRouter } from "./router.js";
import { enhanceHomeHeroAndScroll, initSmoothWheelScroll } from "./scrollFx.js";
import { mountSimulator } from "./sim/os.js";

function createPlaceholderMount(pageKey) {
  return (container) => {
    const t = getUI();
    const content = t.placeholder.pages[pageKey];

    const section = document.createElement("section");
    section.className = "stub-section";
    section.setAttribute("aria-labelledby", "stub-heading");

    const wrap = document.createElement("div");
    wrap.className = "container";

    const card = document.createElement("div");
    card.className = "card stub-card";

    const heading = document.createElement("h1");
    heading.id = "stub-heading";
    heading.textContent = content.heading;

    const text = document.createElement("p");
    text.className = "stub-card__lead";
    text.textContent = content.text;

    const actions = document.createElement("div");
    actions.className = "stub-card__actions";

    const backLink = document.createElement("a");
    backLink.className = "btn btn--secondary";
    backLink.href = t.placeholder.backHomeHref;
    backLink.textContent = t.placeholder.backHome;

    actions.appendChild(backLink);
    card.append(heading, text, actions);
    wrap.appendChild(card);
    section.appendChild(wrap);
    container.replaceChildren(section);
  };
}

function bootstrap() {
  initAmbientBackground();
  initLayout();
  initSmoothWheelScroll();

  const mainContainer = document.getElementById("main-content");
  if (!mainContainer) return;

  const t = getUI();

  startRouter(mainContainer, {
    home: {
      title: t.titles.home,
      mount: (container, params) => {
        const homeCleanup = mountHome(container, params);
        const fxCleanup = enhanceHomeHeroAndScroll(container);
        return () => {
          if (typeof fxCleanup === "function") fxCleanup();
          if (typeof homeCleanup === "function") homeCleanup();
        };
      },
    },
    lab: {
      title: t.titles.lab,
      mount: renderLabPage,
    },
    lessons: {
      title: t.titles.lessons,
      mount: mountLessonsList,
    },
    lesson: {
      title: t.titles.lesson,
      mount: mountLessonPlayer,
    },
    test: {
      title: t.titles.test,
      mount: mountSimulator,
    },
    profile: {
      title: t.titles.profile,
      mount: renderProfilePage,
    },
    admin: {
      title: "Журнал оценок — SafeCheck Academy",
      mount: renderAdminPage,
    },
    about: {
      title: t.titles.about,
      mount: createPlaceholderMount("about"),
    },
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
