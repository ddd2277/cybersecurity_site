/**
 * Тексты интерфейса для симуляции рабочего стола Windows 11 (#/test).
 * Все строки вынесены сюда для последующего добавления английского языка.
 */

export const DEFAULT_LANG = "ru";

export const SIM_UI = {
  ru: {
    intro: {
      heading: "Финальный тест: симуляция Windows 11",
      subtitle: "Длительность сессии — 9 минут. Все приложения, файлы, ссылки и угрозы полностью вымышленные.",
      rules: [
        "В Discord, Telegram, Почту, Проводник и Microsoft Edge будут приходить сообщения и файлы — часть из них опасна, часть обычная и рабочая.",
        "Нажимайте правой кнопкой мыши по файлам и ссылкам, чтобы проверить их в SafeCheck, посмотреть свойства или включить показ расширений.",
        "Если вирус всё же попал на ПК — изолируйте сеть в Параметрах, снимите процесс в Диспетчере задач, очистите ПК в Защитнике Windows и смените пароли!",
      ],
      startButton: "Запустить Windows 11",
      backToLessons: "К урокам",
      lessonsProgressNote: "Пройдено уроков: {done} из 6. Вы можете запустить тренажёр прямо сейчас.",
    },

    hud: {
      regionLabel: "Показатели симуляции",
      securityLabel: "Безопасность ПК",
      accountsLabel: "Аккаунты",
      timeLabel: "Осталось",
      balanceLabel: "Осторожность",
      finishButton: "Завершить и итоги",
      exitButton: "Выйти",
      accounts: {
        discord: "Discord",
        mail: "Почта",
        bank: "Банк",
      },
      accountStates: {
        ok: "в порядке",
        risk: "под угрозой",
        compromised: "взломан",
      },
    },

    window: {
      minimize: "Свернуть",
      maximize: "Развернуть",
      restore: "Восстановить размер",
      close: "Закрыть",
    },

    taskbar: {
      label: "Панель задач Windows 11",
      startButton: "Пуск",
      searchPlaceholder: "Поиск",
      weatherTemp: "14°C",
      weatherDesc: "Облачно",
      soundOn: "Звук уведомлений включён",
      soundOff: "Звук уведомлений выключен",
      networkOnline: "Wi-Fi: Подключено",
      networkOffline: "Сеть отключена (Изоляция)",
      notifications: "Центр уведомлений и календарь",
      quickSettings: "Быстрые параметры: Сеть, Звук, Питание",
      showDesktop: "Свернуть все окна",
    },

    startMenu: {
      label: "Меню Пуск",
      searchPlaceholder: "Поиск приложений, файлов и параметров…",
      searchLabel: "Поиск приложений в меню Пуск",
      pinnedHeading: "Закреплённые",
      recommendedHeading: "Рекомендуем",
      emptySearch: "Ничего не найдено",
      defaultUser: "Ученик SafeCheck",
      finishSession: "Завершить тест",
    },

    notifications: {
      heading: "Уведомления",
      clearAll: "Очистить всё",
      empty: "Новых уведомлений пока нет.",
      dismissToast: "Закрыть уведомление",
      welcomeTitle: "Windows 11 готова к работе",
      welcomeBody:
        "Открывайте Discord, Telegram, Почту, Edge и Проводник. ПКМ по файлам и ссылкам запускает SafeCheck.",
    },

    contextMenu: {
      label: "Контекстное меню",
      open: "Открыть",
      scan: "Проверить в SafeCheck",
      delete: "Удалить в корзину",
      properties: "Свойства",
      deletedToastTitle: "Перемещено в Корзину",
      deletedToastBody: "«{name}» перемещён в Корзину Windows.",
    },

    properties: {
      windowTitle: "Свойства: {name}",
      tabs: {
        general: "Общие",
        details: "Подробно",
        signature: "Цифровые подписи",
      },
      fields: {
        name: "Полное имя файла",
        realType: "Реальный тип файла",
        size: "Размер",
        location: "Расположение",
        source: "Источник",
        signer: "Подпись издателя",
        markOfWeb: "Безопасность",
      },
      markOfWebNote:
        "Осторожно: этот файл получен из интернета и может быть заблокирован для защиты ПК (Mark-of-the-Web).",
      localNote: "Файл создан локально в рамках учебной сессии.",
      noSignature: "Цифровая подпись отсутствует — автор файла не подтверждён.",
      trustedSignature: "Подпись действительна: {signer}",
      closeButton: "Закрыть",
    },

    apps: {
      recycle: {
        id: "recycle",
        name: "Корзина",
        icon: "recycle",
        color: "sky",
        pinned: false,
        onDesktop: true,
      },
      explorer: {
        id: "explorer",
        name: "Проводник",
        icon: "explorer",
        color: "amber",
        pinned: true,
        onDesktop: true,
      },
      browser: {
        id: "browser",
        name: "Microsoft Edge",
        icon: "browser",
        color: "sky",
        pinned: true,
        onDesktop: true,
      },
      discord: {
        id: "discord",
        name: "Discord",
        icon: "discord",
        color: "indigo",
        pinned: true,
        onDesktop: true,
      },
      messenger: {
        id: "messenger",
        name: "Telegram",
        icon: "messenger",
        color: "cyan",
        pinned: true,
        onDesktop: true,
      },
      mail: {
        id: "mail",
        name: "Почта",
        icon: "mail",
        color: "blue",
        pinned: true,
        onDesktop: true,
      },
      safecheck: {
        id: "safecheck",
        name: "SafeCheck",
        icon: "safecheck",
        color: "blue",
        pinned: true,
        onDesktop: true,
      },
      defender: {
        id: "defender",
        name: "Защитник Windows",
        icon: "defender",
        color: "blue",
        pinned: false,
        onDesktop: true,
      },
      taskmgr: {
        id: "taskmgr",
        name: "Диспетчер задач",
        icon: "taskmgr",
        color: "slate",
        pinned: false,
        onDesktop: true,
      },
      settings: {
        id: "settings",
        name: "Параметры",
        icon: "settings",
        color: "gray",
        pinned: false,
        onDesktop: true,
      },
      notepad: {
        id: "notepad",
        name: "Блокнот",
        icon: "notepad",
        color: "sky",
        pinned: false,
        onDesktop: false,
      },
    },

    sampleDesktopFile: {
      id: "desktop-readme",
      name: "Памятка теста.txt",
      realType: "Текстовый документ (.txt)",
      sizeKb: 2,
      location: "Рабочий стол",
      source: "Локальный файл",
      fromInternet: false,
      signer: "SafeCheck Academy (учебный файл)",
      content: [
        "Добро пожаловать в интерактивную Windows 11 SafeCheck Academy!",
        "",
        "Что работает на этом рабочем столе:",
        "• Discord, Telegram, Почта, Microsoft Edge, Проводник, Защитник Windows, Диспетчер задач, Параметры, Блокнот и SafeCheck.",
        "• Перетаскивайте и меняйте размер окон за любой край, пользуйтесь меню «Пуск», Быстрыми параметрами и Календарём.",
        "• Проверяйте подозрительные ссылки и файлы правой кнопкой мыши → «Проверить в SafeCheck».",
        "• Подсказка: в Проводнике и Параметрах можно включить «Показывать расширения имён файлов», чтобы сразу видеть ловушки вроде .pdf.exe!",
        "• Если вы случайно открыли вирус: отключите сеть в Параметрах, снимите вредный процесс в Диспетчере задач, просканируйте ПК в Защитнике Windows и смените пароль аккаунта.",
      ].join("\n"),
    },

    safecheck: {
      windowTitle: "SafeCheck — сканер файлов и ссылок",
      disclaimer:
        "Вердикт сканера — подсказка, а не истина. Всегда учитывайте контекст, отправителя и детали проверки.",
      queueHeading: "Объекты на проверке",
      queueEmpty: "Нажмите ПКМ по файлу или ссылке и выберите «Проверить в SafeCheck».",
      selectPromptTitle: "Выберите файл или ссылку",
      selectPromptBody:
        "В симуляции доступны многослойная проверка файлов (быстрый осмотр, хеш, разрешения APK, песочница) и безопасный предпросмотр ссылок.",
      fileTypeBadge: "Файл",
      linkTypeBadge: "Ссылка",
      metaSize: "Размер",
      metaType: "Реальный тип",
      metaSender: "Отправитель",
      metaSource: "Источник",
      layersHeading: "Слои проверки",
      layers: {
        quick: {
          title: "Быстрый осмотр",
          meta: "Бесплатно · 2 с",
          desc: "Имя, реальный тип, размер, подпись и отправитель.",
          button: "Запустить (2 с)",
        },
        reputation: {
          title: "Репутация по хешу",
          meta: "10 с · осталось {left} из {max}",
          desc: "Сверка отпечатка файла с антивирусными базами.",
          button: "Проверить хеш (10 с)",
        },
        permissions: {
          title: "Разрешения APK",
          meta: "15 с · только для .apk",
          desc: "Список доступов Android-приложения (СМС, экран, звонки).",
          button: "Разрешения (15 с)",
          notApplicable: "Не применимо для этого типа файла",
        },
        sandbox: {
          title: "Песочница (лог поведения)",
          meta: "40 с · осталось {left} из {max}",
          desc: "Запуск в изолированной среде: файлы, процессы и сеть.",
          button: "В песочницу (40 с)",
        },
      },
      linkCheckButton: "Проверить ссылку (2 с)",
      linkScanning: "Проверяем редиректы, домен и макет страницы…",
      scanningLabel: "Идёт проверка… осталось {sec} с",
      doneBadge: "Готово",
      limitReached: "Лимит исчерпан",
      linkSections: {
        redirects: "Цепочка редиректов",
        domainAge: "Возраст домена",
        brandMatch: "Сходство с брендами",
        clues: "Обнаруженные признаки",
        preview: "Безопасный предпросмотр страницы",
      },
      scanDoneToastTitle: "Проверка завершена",
      scanDoneToastBody: "«{name}» — слой «{layer}» готов.",
      verdictLabels: {
        safe: "Явных угроз не найдено",
        warn: "Есть сомнительные признаки — нужна осторожность",
        danger: "Высокий риск: обнаружены опасные признаки",
      },
    },

    smartScreen: {
      windowTitle: "Windows защитила ваш компьютер",
      heading: "Windows защитила ваш компьютер",
      body: "Фильтр Microsoft Defender SmartScreen предотвратил запуск неопознанного приложения «{name}». Запуск этого файла может подвергнуть компьютер риску.",
      publisherUnknown: "Издатель: Неизвестный издатель",
      publisherKnown: "Издатель: {signer}",
      scanBtn: "Проверить в SafeCheck",
      cancelBtn: "Не запускать",
      runAnywayBtn: "Всё равно выполнить",
    },

    discord: {
      windowTitle: "Discord",
      serverName: "SafeCheck Club",
      channelsHeading: "ТЕКСТОВЫЕ КАНАЛЫ",
      voiceHeading: "ГОЛОСОВЫЕ КАНАЛЫ",
      dmsHeading: "ЛИЧНЫЕ СООБЩЕНИЯ",
      membersHeading: "В СЕТИ — 4",
      onlineLabel: "В сети",
      actionScan: "Проверить в SafeCheck",
      actionOpen: "Открыть",
      actionReport: "Пожаловаться",
      actionDelete: "Удалить",
      statusOpened: "Открыто",
      statusReported: "Отправлена жалоба",
      statusDeleted: "Сообщение удалено",
      composerPlaceholder: "Написать в {channel}… (Enter чтобы отправить)",
      channels: [
        {
          id: "ch-general",
          kind: "channel",
          name: "общий",
          topic: "Основной чат друзей и одноклассников",
          initialMessages: [
            {
              author: "Кирилл",
              avatar: "К",
              avatarColor: "#22C55E",
              time: "13:48",
              text: "Всем привет! Кто сегодня вечером пойдёт в кооп?",
            },
            {
              author: "Аня (одногруппница)",
              avatar: "А",
              avatarColor: "#EC4899",
              time: "13:52",
              text: "Я чуть позже, сначала доделаю конспект к завтрашнему докладу.",
            },
          ],
        },
        {
          id: "ch-games",
          kind: "channel",
          name: "игры-и-скины",
          topic: "Обсуждение игр, обновлений и турниров",
          initialMessages: [
            {
              author: "Илья (тиммейт)",
              avatar: "И",
              avatarColor: "#F59E0B",
              time: "13:40",
              text: "Вышел новый патч, баланс карт заметно поменяли.",
            },
          ],
        },
        {
          id: "ch-study",
          kind: "channel",
          name: "учёба",
          topic: "Конспекты, расписание и домашние задания",
          initialMessages: [
            {
              author: "Аня (одногруппница)",
              avatar: "А",
              avatarColor: "#EC4899",
              time: "13:30",
              text: "Напоминаю: презентация по истории завтра на третьем уроке.",
            },
          ],
        },
        {
          id: "dm-maks",
          kind: "dm",
          name: "Макс (друг)",
          avatar: "М",
          avatarColor: "#3B82F6",
          status: "online",
          topic: "Личная переписка · В сети",
          initialMessages: [
            {
              author: "Макс (друг)",
              avatar: "М",
              avatarColor: "#3B82F6",
              time: "13:15",
              text: "Здарова, вчера классно сыграли!",
            },
          ],
        },
        {
          id: "dm-anya",
          kind: "dm",
          name: "Аня (одногруппница)",
          avatar: "А",
          avatarColor: "#EC4899",
          status: "online",
          topic: "Личная переписка · В сети",
          initialMessages: [
            {
              author: "Аня (одногруппница)",
              avatar: "А",
              avatarColor: "#EC4899",
              time: "13:20",
              text: "Скоро пришлю наш общий конспект по истории.",
            },
          ],
        },
      ],
    },

    telegram: {
      windowTitle: "Telegram",
      searchPlaceholder: "Поиск",
      composerPlaceholder: "Написать сообщение…",
      folders: [
        { id: "all", label: "Все" },
        { id: "personal", label: "Личные" },
        { id: "groups", label: "Чаты" },
      ],
      initialChats: [
        {
          id: "tg-saved",
          name: "Избранное",
          avatar: "★",
          color: "#3B82F6",
          folder: "personal",
          subtitle: "сохранённые заметки",
          messages: [
            {
              id: "tgs-1",
              out: true,
              time: "12:10",
              text: "Не забыть: презентация по истории завтра на 3-м уроке.",
            },
          ],
        },
        {
          id: "tg-mom",
          name: "Мама",
          avatar: "М",
          color: "#EC4899",
          folder: "personal",
          subtitle: "была в сети недавно",
          messages: [
            {
              id: "tgm-1",
              out: false,
              author: "Мама",
              time: "13:05",
              text: "Привет! Как дела в школе? Вечером поужинаем в 19:00.",
            },
            {
              id: "tgm-2",
              out: true,
              time: "13:07",
              text: "Всё супер, скоро буду дома!",
            },
          ],
        },
        {
          id: "tg-class",
          name: "Школьный чат 10Б",
          avatar: "10",
          color: "#8B5CF6",
          folder: "groups",
          subtitle: "26 участников, 7 в сети",
          messages: [
            {
              id: "tgc-1",
              out: false,
              author: "Староста Дима",
              time: "13:25",
              text: "Напоминаю, завтра физкультура на 5-м уроке, форму не забудьте!",
            },
          ],
        },
        {
          id: "tg-artur",
          name: "Артур",
          avatar: "А",
          color: "#F59E0B",
          folder: "personal",
          subtitle: "был в сети 2 мин. назад",
          messages: [
            {
              id: "tga-1",
              out: false,
              author: "Артур",
              time: "Вчера",
              text: "Спасибо за фотки с прошлой прогулки!",
            },
          ],
        },
      ],
    },

    mail: {
      windowTitle: "Почта — Outlook",
      folders: [
        { id: "inbox", label: "Входящие" },
        { id: "sent", label: "Отправленные" },
        { id: "spam", label: "Спам" },
        { id: "trash", label: "Удалённые" },
      ],
      initialMessages: [
        {
          id: "mail-welcome",
          folder: "inbox",
          fromName: "Команда SafeCheck Academy",
          fromEmail: "hello@safecheck-edu.org",
          subject: "Добро пожаловать в почтовый клиент Windows 11",
          time: "13:00",
          unread: false,
          body: "Сюда будут приходить рабочие письма и потенциально опасные рассылки. Всегда проверяйте реальный адрес отправителя в шапке письма и проверяйте вложения через SafeCheck перед открытием.",
        },
      ],
    },
  },
};

/**
 * Возвращает словарь текстов симулятора для указанного языка.
 * @param {string} [lang]
 */
export function getSimUI(lang = DEFAULT_LANG) {
  return SIM_UI[lang] || SIM_UI[DEFAULT_LANG];
}
