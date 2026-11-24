/**
 * Данные и тексты одноразового онбординга (ИИ-помощник) для SafeCheck Academy.
 * Все строки вынесены в отдельный модуль для последующего добавления английского языка.
 */

export const DEFAULT_LANG = "ru";

export const ONBOARDING_DATA = {
  ru: {
    assistantName: "ИИ-помощник",
    dialogLabel: "Обзор сайта от ИИ-помощника",
    skipLabel: "Пропустить",
    nextLabel: "Далее",
    finishLabel: "Начать обучение",
    stepCounterTemplate: "{current} из {total}",

    preview: {
      panelTitle: "Мини-превью Лаборатории",
      linkLabel: "Проверка подозрительной ссылки",
      linkPlaceholder: "Вставьте ссылку, например https://example.com…",
      linkSampleValue: "http://disc0rd-nitro-gift.xyz/claim",
      linkButton: "Проверить",
      fileLabel: "Проверка файла на устройстве",
      fileDropTitle: "Перетащите файл сюда",
      fileDropHint: "или выберите на устройстве — файл никуда не отправляется",
      fileSampleChip: "photo_video.apk · 4,2 МБ",
    },

    demoVerdict: {
      level: "danger",
      title: "Опасно: не открывайте",
      targetLabel: "Тестовая ссылка",
      targetUrl: "http://disc0rd-nitro-gift.xyz/claim",
      reasonsHeading: "3 главные причины",
      reasons: [
        {
          severity: "danger",
          text: "Домен похож на discord.com, но вместо буквы «o» стоит цифра «0».",
        },
        {
          severity: "danger",
          text: "Адрес использует подозрительную зону .xyz и слова-приманки «nitro» и «gift».",
        },
        {
          severity: "warn",
          text: "Сайт работает по http без шифрования — введённые данные легко перехватить.",
        },
      ],
      adviceHeading: "Что делать",
      advice:
        "Не открывайте ссылку и не вводите пароль от аккаунта. Если её прислал знакомый, уточните в другом чате — его могли взломать.",
      detailsToggle: "Подробнее",
      details: [
        { label: "Протокол", value: "HTTP (соединение не защищено)" },
        { label: "Похожий бренд", value: "discord.com (подмена символа 0 → o)" },
        { label: "Доменная зона", value: ".xyz (часто встречается в фишинге)" },
        { label: "Приманки в адресе", value: "nitro, gift, claim" },
      ],
    },

    steps: [
      {
        id: "welcome",
        mode: "center",
        message:
          "Здравствуйте! Это SafeCheck Academy: здесь учатся распознавать мошенничество и проверять ссылки и файлы. Покажу, как всё устроено.",
      },
      {
        id: "link-preview",
        mode: "preview-link",
        message:
          "Вставьте сюда любую подозрительную ссылку, и вы получите понятный вердикт.",
      },
      {
        id: "file-preview",
        mode: "preview-file",
        message:
          "Сюда можно перетащить файл. Он никуда не отправляется: проверяется только его отпечаток и тип.",
      },
      {
        id: "verdict-demo",
        mode: "preview-verdict",
        message:
          "Так читается вердикт: крупный вывод, 3 простые причины и советы. Нажмите «Подробнее», чтобы посмотреть технические признаки.",
      },
      {
        id: "next-path",
        mode: "nav-lessons-test",
        message:
          "Пройдите 6 интерактивных уроков, затем проверьте себя в симуляции Windows 11. Удачи!",
        isFinal: true,
      },
    ],
  },
};

/**
 * Возвращает данные онбординга для указанного языка.
 * @param {string} [lang]
 */
export function getOnboardingData(lang = DEFAULT_LANG) {
  return ONBOARDING_DATA[lang] || ONBOARDING_DATA[DEFAULT_LANG];
}
