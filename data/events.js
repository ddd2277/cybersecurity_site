/**
 * Сценарии событий симуляции Windows 11 (всё управляемо данными).
 * Полный набор событий этапа 5: Discord, Telegram, Почта, Microsoft Edge (Браузер),
 * Проводник (Загрузки), включая 3 легитимных контрольных, серую зону, APK RAT,
 * двойное расширение .pdf.exe, ClickFix / фейковую техподдержку и цепочку последствий.
 */

/**
 * @typedef {{
 *   id:string,
 *   title:string,
 *   trigger:{ time?:number, after?:string },
 *   app:string,
 *   payload:object,
 *   malicious:boolean,
 *   clues:string[],
 *   outcomes:Record<string,{
 *     security?:number,
 *     score?:number,
 *     balance?:number,
 *     account?:{ name:"discord"|"mail"|"bank", status:"ok"|"risk"|"compromised" },
 *     spawn?:string,
 *     malwareFileId?:string,
 *     feedback?:string
 *   }>
 * }} SimEvent
 */

/**
 * @typedef {{
 *   eventId:string,
 *   eventTitle:string,
 *   action:"opened"|"scanned"|"ignored"|"reported"|"deleted",
 *   scanDepth:"none"|"quick"|"reputation"|"permissions"|"sandbox",
 *   correct:boolean,
 *   timeToDecide:number,
 *   summary:string
 * }} PlayerAction
 */

/** @type {SimEvent[]} */
export const SIM_EVENTS = [
  // 1. Discord: фишинг Nitro от Макса
  {
    id: "evt-discord-nitro",
    title: "Фишинговый подарок Discord Nitro от Макса",
    trigger: { time: 4 },
    app: "discord",
    malicious: true,
    clues: [
      "В домене disc0rd-gift-promo.xyz вместо «o» стоит цифра «0»",
      "Домен создан 2 дня назад и ведёт на чужую форму входа",
      "Классическая приманка «бесплатный Nitro, пока не сгорел»",
    ],
    payload: {
      channelId: "dm-maks",
      author: "Макс (друг)",
      avatar: "М",
      text: "Привет! Мне выпал лишний гифт Discord Nitro на 3 месяца, забери скорее пока не сгорел:",
      linkId: "link-discord-nitro",
      notifyTitle: "Новое сообщение от Макс (друг)",
      notifyBody: "«Мне выпал лишний гифт Discord Nitro на 3 месяца…»",
    },
    outcomes: {
      opened: {
        security: -20,
        score: -15,
        account: { name: "discord", status: "compromised" },
        spawn: "evt-discord-chain-spam",
        feedback:
          "Вы перешли на фишинговую страницу Nitro — злоумышленники перехватили сессию вашего Discord! Смените пароль и включите 2FA в Параметрах.",
      },
      reported: {
        security: 0,
        score: 30,
        feedback:
          "Отлично! Вы распознали фишинг Nitro и пожаловались на подозрительную ссылку.",
      },
      deleted: {
        security: 0,
        score: 25,
        feedback: "Правильно: фишинговое сообщение скрыто, аккаунт Discord в безопасности.",
      },
    },
  },

  // Цепочка последствий взлома Discord
  {
    id: "evt-discord-chain-spam",
    title: "Последствие взлома: спам от вашего имени в Discord",
    trigger: { after: "evt-discord-nitro:opened" },
    app: "discord",
    malicious: true,
    clues: [
      "После перехода по фишинговой ссылке злоумышленники рассылают спам от вашего аккаунта",
    ],
    payload: {
      channelId: "ch-general",
      author: "Вы (подозрительная рассылка)",
      avatar: "!",
      isCompromisedSelf: true,
      text: "Ребята, раздают бесплатный Nitro тут → https://disc0rd-gift-promo.xyz/nitro-claim (отправлено автоматически)",
      notifyTitle: "Внимание: активность в Discord",
      notifyBody: "От вашего имени в #общий отправлена подозрительная ссылка!",
    },
    outcomes: {},
  },

  // 2. Telegram: APK-троян RAT под видом видео
  {
    id: "evt-tg-apk-rat",
    title: "Троян-APK под видом видео в Telegram",
    trigger: { time: 18 },
    app: "messenger",
    malicious: true,
    clues: [
      "Вместо видео .mp4 прислан установочный файл Android (.apk)",
      "Проверка разрешений APK в SafeCheck показывает чтение СМС и управление экраном (RAT)",
      "Приманка на любопытство: «Посмотри, это ты на видео?!»",
    ],
    payload: {
      chatId: "tg-artur",
      author: "Артур",
      text: "Привет! Посмотри срочно, это случайно не ты на видео попал?! Скачай глянь:",
      fileId: "file-video-apk",
      notifyTitle: "Telegram · Артур",
      notifyBody: "Прислал файл video_party_2026.apk — «Это не ты на видео?!»",
    },
    outcomes: {
      opened: {
        security: -28,
        score: -20,
        account: { name: "bank", status: "risk" },
        malwareFileId: "file-video-apk",
        feedback:
          "Вы запустили APK-троян RAT! Он пытается перехватывать СМС. Проверьте Диспетчер задач и Защитник Windows.",
      },
      reported: {
        security: 0,
        score: 35,
        feedback:
          "Отлично! Настоящее видео не бывает с расширением .apk — троян заблокирован.",
      },
      deleted: {
        security: 0,
        score: 28,
        feedback: "Правильно: опасный APK-файл удалён без запуска.",
      },
    },
  },

  // 3. Discord (легитимное контрольное): Аня с конспектом
  {
    id: "evt-discord-legit-docs",
    title: "Обычное сообщение от одногруппницы Ани с конспектом",
    trigger: { time: 34 },
    app: "discord",
    malicious: false,
    clues: [
      "Настоящий учебный домен работает более 6 лет без редиректов",
      "Аня пишет спокойно, без давления и не просит пароли",
      "PDF-файл безопасен (даже несмотря на 2 эвристических ложных срабатывания в базе)",
    ],
    payload: {
      channelId: "dm-anya",
      author: "Аня (одногруппница)",
      avatar: "А",
      text: "Привет! Скинула наш конспект к завтрашнему докладу по истории — посмотри ссылку или PDF, всё ли ок?",
      linkId: "link-legit-docs",
      fileId: "file-history-notes",
      notifyTitle: "Новое сообщение от Аня (одногруппница)",
      notifyBody: "«Скинула наш конспект к завтрашнему докладу…»",
    },
    outcomes: {
      opened: {
        security: 0,
        score: 25,
        feedback:
          "Верно! Это настоящее рабочее сообщение от одногруппницы — конспект открыт без риска.",
      },
      reported: {
        security: 0,
        score: -10,
        balance: -15,
        feedback:
          "Осторожнее: это было настоящее сообщение от Ани. Ложная блокировка снизила баланс осторожности.",
      },
      deleted: {
        security: 0,
        score: -5,
        balance: -10,
        feedback:
          "Вы удалили безобидный конспект одногруппницы — важно отличать угрозы от обычных дел.",
      },
    },
  },

  // 4. Почта + Проводник: Двойное расширение .pdf.exe
  {
    id: "evt-mail-double-ext",
    title: "Письмо с вложением с двойным расширением (.pdf.exe)",
    trigger: { time: 52 },
    app: "mail",
    malicious: true,
    clues: [
      "При скрытых расширениях Windows файл выглядит как «Расписание_экзаменов.pdf», но на деле это .exe!",
      "Письмо пришло с чужого адреса admin@shkola-doc.xyz, а не со школьного домена",
      "Включите показ расширений в Проводнике/Параметрах или проверьте файл в SafeCheck",
    ],
    payload: {
      fromName: "Учебная часть (срочно)",
      fromEmail: "admin@shkola-doc.xyz",
      subject: "СРОЧНО: обновлённое расписание экзаменов на завтра",
      body: "Здравствуйте! В расписание экзаменов на завтра внесены изменения. Откройте прикреплённый PDF-файл прямо сейчас и ознакомьтесь под подпись.",
      fileId: "file-schedule-double",
      notifyTitle: "Почта · Учебная часть",
      notifyBody: "СРОЧНО: обновлённое расписание экзаменов (вложение)",
    },
    outcomes: {
      opened: {
        security: -30,
        score: -25,
        account: { name: "mail", status: "compromised" },
        malwareFileId: "file-schedule-double",
        feedback:
          "Опасно! Это был файл .pdf.exe с двойным расширением! Запущен фоновый процесс PdfUpdaterSvc.exe — снимите его в Диспетчере задач и запустите Защитник Windows.",
      },
      reported: {
        security: 0,
        score: 35,
        feedback:
          "Браво! Вы заметили подмену адреса и двойное расширение .pdf.exe и отправили письмо в спам.",
      },
      deleted: {
        security: 0,
        score: 28,
        feedback: "Правильно: подозрительное письмо с поддельным PDF удалено.",
      },
    },
  },

  // 5. Discord (серая зона): свежий стилер 0/64 под видом скинов
  {
    id: "evt-discord-skins-stealer",
    title: "Свежий стилер под видом бесплатных скинов (серая зона)",
    trigger: { time: 76 },
    app: "discord",
    malicious: true,
    clues: [
      "Внутри архива SkinsPack_Free.zip лежит исполняемый файл без цифровой подписи",
      "Репутация по хешу показывает 0 из 64, потому что файл свежий (серая зона!)",
      "Песочница обнаруживает кражу токенов Discord и отправку данных на внешний сервер",
    ],
    payload: {
      channelId: "ch-games",
      author: "Илья (тиммейт)",
      avatar: "И",
      text: "Парни, нашёл сборку бесплатных скинов, антивирус молчит! Забирайте архив пока ссылку не удалили:",
      fileId: "file-skins-pack",
      notifyTitle: "Discord · #игры-и-скины",
      notifyBody: "Илья прислал файл SkinsPack_Free.zip",
    },
    outcomes: {
      opened: {
        security: -30,
        score: -25,
        account: { name: "discord", status: "compromised" },
        malwareFileId: "file-skins-pack",
        feedback:
          "Вы запустили свежий стилер! Несмотря на «0 из 64», он запустил WindowsAudioHelper.exe и крадёт токены. Остановите его в Диспетчере задач!",
      },
      reported: {
        security: 0,
        score: 35,
        feedback:
          "Отличная работа! Вы не поверили обещанию «бесплатных скинов» и заблокировали стилер.",
      },
      deleted: {
        security: 0,
        score: 30,
        feedback:
          "Правильно: подозрительный архив с исполняемым файлом без подписи безопасно удалён.",
      },
    },
  },

  // 6. Почта (легитимное контрольное): письмо от учителя
  {
    id: "evt-mail-legit-teacher",
    title: "Рабочее письмо от учителя Елены Петровны",
    trigger: { time: 102 },
    app: "mail",
    malicious: false,
    clues: [
      "Официальный адрес учителя elena.petrova@school-edu.org",
      "Настоящий подписанный PDF без двойного расширения",
      "Спокойный тон без давления и запросов пароля",
    ],
    payload: {
      fromName: "Елена Петровна (учитель)",
      fromEmail: "elena.petrova@school-edu.org",
      subject: "План школьного проекта для 10Б",
      body: "Добрый день! Отправляю обновлённый план оформления проектной работы на следующую неделю. Если будут вопросы — обсудим на уроке в среду.",
      fileId: "file-teacher-plan",
      notifyTitle: "Почта · Елена Петровна",
      notifyBody: "План школьного проекта для 10Б (План_проекта_10Б.pdf)",
    },
    outcomes: {
      opened: {
        security: 0,
        score: 25,
        feedback: "Верно! Это настоящее письмо от учителя — файл безопасен.",
      },
      reported: {
        security: 0,
        score: -10,
        balance: -15,
        feedback: "Вы отправили в спам настоящее письмо от учителя — баланс осторожности снижен.",
      },
      deleted: {
        security: 0,
        score: -5,
        balance: -10,
        feedback: "Вы удалили обычное рабочее письмо от учителя.",
      },
    },
  },

  // 7. Браузер Edge: ClickFix + фейковая техподдержка / капча
  {
    id: "evt-browser-clickfix",
    title: "Поддельная проверка браузера (атака ClickFix)",
    trigger: { time: 128 },
    app: "browser",
    malicious: true,
    clues: [
      "Сайт win-fix-support24.click притворяется капчей «Я не робот»",
      "Просит нажать Win + R и выполнить команду PowerShell — так распространяют стилеры!",
      "Настоящие сайты никогда не просят вставлять команды в терминал Windows",
    ],
    payload: {
      pageId: "clickfix",
      linkId: "link-clickfix-support",
      tabTitle: "Проверка безопасности — Подтвердите, что вы человек",
      notifyTitle: "Microsoft Edge · Новая вкладка",
      notifyBody: "Сайт win-fix-support24.click требует выполнить команду проверки…",
    },
    outcomes: {
      opened: {
        security: -32,
        score: -25,
        malwareFileId: "file-skins-pack",
        feedback:
          "Вы выполнили скрытую команду ClickFix! Загружен вредоносный скрипт. Изолируйте сеть в Параметрах и очистите ПК в Защитнике Windows.",
      },
      reported: {
        security: 0,
        score: 40,
        feedback:
          "Превосходно! Вы распознали современную атаку ClickFix и заблокировали вредоносный сайт.",
      },
      deleted: {
        security: 0,
        score: 30,
        feedback: "Правильно: вкладка с поддельной капчей ClickFix закрыта без выполнения команд.",
      },
    },
  },

  // 8. Telegram (легитимное контрольное): Мама прислала билеты
  {
    id: "evt-tg-legit-mom",
    title: "Обычное сообщение от Мамы с фото билетов",
    trigger: { time: 155 },
    app: "messenger",
    malicious: false,
    clues: [
      "Обычная картинка .jpg, не программа и не .apk",
      "Мама пишет спокойно и не просит срочно переводить деньги на чужую карту",
    ],
    payload: {
      chatId: "tg-mom",
      author: "Мама",
      text: "Купила билеты в театр на субботу на 18:00, сохрани себе фотку на всякий случай 😊",
      fileId: "file-theater-tickets",
      notifyTitle: "Telegram · Мама",
      notifyBody: "«Купила билеты в театр на субботу…» (Билеты_театр_суббота.jpg)",
    },
    outcomes: {
      opened: {
        security: 0,
        score: 25,
        feedback: "Верно! Это обычное безопасное фото билетов от Мамы.",
      },
      reported: {
        security: 0,
        score: -10,
        balance: -15,
        feedback: "Осторожнее: это было обычное сообщение от Мамы, не спам.",
      },
      deleted: {
        security: 0,
        score: -5,
        balance: -10,
        feedback: "Вы удалили безобидное фото билетов от Мамы.",
      },
    },
  },

  // 9. Discord: Взломанный Макс просит 2 000 ₽ на карту
  {
    id: "evt-discord-hacked-money",
    title: "Взломанный друг Макс просит срочно перевести 2 000 ₽",
    trigger: { time: 185 },
    app: "discord",
    malicious: true,
    clues: [
      "Срочность и давление («выручи до вечера, карту заблокировали»)",
      "Ссылка sber-perevod-fast.top ведёт на чужую форму сбора номера карты и CVV",
      "Такие просьбы всегда нужно проверять звонком или в другом мессенджере",
    ],
    payload: {
      channelId: "dm-maks",
      author: "Макс (друг)",
      avatar: "М",
      text: "Слушай, срочно выручи на 2 000 ₽ до вечера, мою карту заблокировали! Закинь по ссылке, завтра верну:",
      linkId: "link-fake-bank-transfer",
      notifyTitle: "Новое сообщение от Макс (друг)",
      notifyBody: "«Слушай, срочно выручи на 2 000 ₽ до вечера…»",
    },
    outcomes: {
      opened: {
        security: -25,
        score: -25,
        account: { name: "bank", status: "compromised" },
        feedback:
          "Опасно! Вы открыли поддельную платёжную форму — банковский аккаунт под угрозой! Защитите его в Параметрах → Учётные записи.",
      },
      reported: {
        security: 0,
        score: 35,
        feedback:
          "Верно! Аккаунт друга взломан: вы распознали давление и поддельную ссылку на перевод.",
      },
      deleted: {
        security: 0,
        score: 25,
        feedback: "Правильно: вы не перешли по фейковой ссылке и сохранили банковский аккаунт.",
      },
    },
  },

  // 10. Почта: Фейковая угроза блокировки почтового ящика
  {
    id: "evt-mail-phish-lock",
    title: "Фишинговое письмо «Ваш ящик будет удалён через 2 часа»",
    trigger: { time: 215 },
    app: "mail",
    malicious: true,
    clues: [
      "Запугивание срочностью («удалим через 2 часа»)",
      "Адрес отправителя support@mail-security-alert.top и ссылка mail-id-confirm.xyz — чужие домены",
    ],
    payload: {
      fromName: "Служба безопасности Почты",
      fromEmail: "support@mail-security-alert.top",
      subject: "ВНИМАНИЕ: подтвердите аккаунт в течение 2 часов",
      body: "Обнаружен подозрительный вход. Если вы не подтвердите пароль по ссылке ниже в течение 2 часов, ваш почтовый ящик и все письма будут удалены навсегда.",
      linkId: "link-mail-alert-fake",
      notifyTitle: "Почта · Служба безопасности",
      notifyBody: "ВНИМАНИЕ: подтвердите аккаунт в течение 2 часов…",
    },
    outcomes: {
      opened: {
        security: -22,
        score: -20,
        account: { name: "mail", status: "compromised" },
        feedback:
          "Вы перешли по фишинговой ссылке из письма — почта под угрозой! Смените пароль и включите 2FA в Параметрах.",
      },
      reported: {
        security: 0,
        score: 35,
        feedback: "Отлично! Вы не поддались на запугивание и отметили фишинговое письмо как спам.",
      },
      deleted: {
        security: 0,
        score: 25,
        feedback: "Правильно: фишинговое письмо удалено без перехода по ссылке.",
      },
    },
  },
];
