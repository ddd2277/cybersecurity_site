/**
 * Тексты интерфейса SafeCheck Academy.
 * Все видимые строки вынесены сюда, чтобы позже можно было добавить английский язык
 * (достаточно добавить ключ `en` с аналогичной структурой).
 */

/** @typedef {"ru"} LangCode */

export const DEFAULT_LANG = "ru";

export const UI = {
  ru: {
    brand: {
      name: "SafeCheck Academy",
      tagline: "Кибербезопасность простыми словами",
    },

    titles: {
      home: "SafeCheck Academy — учитесь распознавать мошенников в интернете",
      lab: "Лаборатория — SafeCheck Academy",
      lessons: "Уроки — SafeCheck Academy",
      lesson: "Урок — SafeCheck Academy",
      test: "Финальный тест — SafeCheck Academy",
      profile: "Профиль — SafeCheck Academy",
      about: "О проекте и конфиденциальность — SafeCheck Academy",
    },

    a11y: {
      skipToContent: "Перейти к содержимому",
      mainNav: "Основная навигация",
      mobileNav: "Мобильное меню",
      openMenu: "Открыть меню",
      closeMenu: "Закрыть меню",
      homeLink: "SafeCheck Academy — на главную",
      themeSwitchToDark: "Включить тёмную тему",
      themeSwitchToLight: "Включить светлую тему",
    },

    nav: [
      { id: "lab", label: "Лаборатория", href: "#/lab" },
      { id: "lessons", label: "Уроки", href: "#/lessons" },
      { id: "test", label: "Тест", href: "#/test" },
      { id: "profile", label: "Профиль", href: "#/profile" },
    ],

    footer: {
      privacyNote: "Все проверки выполняются в вашем браузере и никуда не отправляются.",
      aboutLink: "О проекте и конфиденциальность",
      aboutHref: "#/about",
      themeLight: "Светлая тема",
      themeDark: "Тёмная тема",
    },

    home: {
      title: "SafeCheck Academy — учитесь распознавать мошенников в интернете",
      description:
        "Проверяйте подозрительные ссылки и файлы в браузере, пройдите 6 интерактивных уроков и сдайте тест в симуляции Windows 11.",
      heroHeading: "Научитесь распознавать мошенников в интернете",
      heroLead:
        "Проверяйте подозрительные ссылки и файлы прямо в браузере, пройдите 6 интерактивных уроков и закрепите навык в симуляции Windows 11.",
      primaryCta: "Начать обучение",
      primaryCtaHref: "#/lessons",
      secondaryCta: "Проверить ссылку или файл",
      secondaryCtaHref: "#/lab",
      heroArtwork: {
        src: "assets/img/hero-shield.webp",
        width: 1200,
        height: 896,
        alt: "3D-щит SafeCheck Academy, отражающий фишинговые крючки и защищающий окна браузера",
        hintLabel: "Нажми на метки на картинке",
        hotspots: [
          {
            id: "phish",
            x: "22%",
            y: "34%",
            tone: "danger",
            icon: "alertTriangle",
            label: "Фишинг-крючки",
            detail: "Учимся за 2 секунды замечать поддельные домены вроде disc0rd.xyz и ловушки с «бесплатным Nitro».",
          },
          {
            id: "vt",
            x: "76%",
            y: "28%",
            tone: "accent",
            icon: "search",
            label: "Проверка файлов",
            detail: "Покажем, как безопасно проверять подозрительные файлы в VirusTotal и замечать опасные ссылки.",
          },
          {
            id: "safe",
            x: "74%",
            y: "76%",
            tone: "safe",
            icon: "shieldCheck",
            label: "Тренажёр Windows 11",
            detail: "В конце курса тебя ждёт интерактивный рабочий стол с Discord, файлами и сканером SafeCheck.",
          },
        ],
      },
      pillarsLabel: "Как устроен сайт",
      pillars: [
        {
          id: "check",
          icon: "search",
          tone: "sky",
          tag: "Прямо в браузере",
          title: "Проверяй",
          text: "Вставьте ссылку или файл — получите понятный вердикт без отправки данных.",
          hoverHint: "Открыть лабораторию",
          image: "assets/img/pillar-lab.webp",
          width: 960,
          height: 645,
          alt: "3D-лупа сканирует ссылку и папку с файлом, показывая зелёную галочку проверки",
          href: "#/lab",
        },
        {
          id: "learn",
          icon: "bookOpen",
          tone: "violet",
          tag: "6 миссий · XP и бейджи",
          title: "Учись",
          text: "Рентген ссылок, тренажёр VirusTotal, охота за фейками и живой чат.",
          hoverHint: "Выбрать миссию",
          image: "assets/img/pillar-lessons.webp",
          width: 960,
          height: 536,
          alt: "Интерактивный планшет и карточки уроков, ведущие вверх к золотой звезде",
          href: "#/lessons",
        },
        {
          id: "test",
          icon: "monitor",
          tone: "cobalt",
          tag: "Симуляция ОС",
          title: "Пройди тест",
          text: "Сразись с вымышленными атаками на интерактивном рабочем столе Windows 11.",
          hoverHint: "Запустить симуляцию",
          image: "assets/img/pillar-sim.webp",
          width: 960,
          height: 536,
          alt: "Монитор с симуляцией Windows 11, окнами приложений и защитным 3D-щитом",
          href: "#/test",
        },
      ],
    },

    verdict: {
      levels: {
        safe: {
          label: "Выглядит безопасно",
          icon: "shieldCheck",
        },
        warn: {
          label: "Есть подозрения",
          icon: "shieldAlert",
        },
        danger: {
          label: "Опасно: не открывайте",
          icon: "shieldX",
        },
      },
      reasonsHeading: "Почему такой вывод",
      adviceHeading: "Что делать",
      detailsToggle: "Технические детали",
      disclaimer:
        "Это быстрая проверка по внешним признакам. Она не заменяет антивирус и не гарантирует безопасность.",
    },

    placeholder: {
      backHome: "Вернуться на главную",
      backHomeHref: "#/",
      pages: {
        lab: {
          heading: "Лаборатория проверки",
          text: "Здесь появится проверка ссылок и файлов прямо в браузере. Раздел будет собран на этапе 7.",
        },
        lessons: {
          heading: "8 уроков по кибербезопасности",
          text: "Здесь появится дорожка из 8 коротких уроков. Раздел будет собран на этапе 6.",
        },
        lesson: {
          heading: "Экран урока",
          text: "Интерактивный движок уроков появится на этапе 6.",
        },
        test: {
          heading: "Финальный тест: симуляция Windows 11",
          text: "Оболочка Windows 11 и сценарии атак появятся на этапах 3–5.",
        },
        profile: {
          heading: "Ваш профиль",
          text: "Статистика, бейджи, настройки и сертификат появятся на этапе 8.",
        },
        about: {
          heading: "О проекте и конфиденциальность",
          text: "SafeCheck Academy работает полностью в вашем браузере. Прогресс хранится локально в localStorage, а проверяемые ссылки и файлы никуда не отправляются.",
        },
      },
    },
  },
};

/**
 * Возвращает словарь текстов для указанного языка (по умолчанию — русский).
 * @param {string} [lang]
 */
export function getUI(lang = DEFAULT_LANG) {
  return UI[lang] || UI[DEFAULT_LANG];
}
