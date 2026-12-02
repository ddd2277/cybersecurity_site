/**
 * Данные сюжетного «слепого» теста SafeCheck Academy (4 ветки · 6 диалогов).
 *
 * Правила:
 * - Стартовые значения: security = 100, attention = 100 (после любого шага Math.max(0, value)).
 * - Во время прохождения НЕТ подсказок, всплывающих объяснений и спойлеров списания очков.
 * - Все ситуации идут строго по очереди — одна за другой, не наваливаясь друг на друга.
 * - После каждого диалога в массив results[] записывается статус (ok | warning | fail | fail_virus | fail_card)
 *   и текст разбора, который выводится только на финальном экране вместе с оценкой 2–5.
 */

export const STORY_START_STATS = {
  security: 100,
  attention: 100,
};

export const STORY_UI = {
  intro: {
    heading: "Сюжетный тест: 6 реальных ситуаций",
    subtitle: "Пройди обычный вечер за компьютером без подсказок и узнай свою оценку от 2 до 5.",
    pills: ["4 ветки · 6 диалогов", "Без подсказок", "Оценка 2–5 + разбор"],
    highlights: [
      {
        icon: "eye",
        title: "Честная проверка",
        text: "Во время теста нет подсказок — среди 6 ситуаций есть и мошенники, и обычные сообщения.",
      },
      {
        icon: "shieldCheck",
        title: "Две шкалы",
        text: "Безопасность (защита аккаунтов и ПК) и Внимательность (проверка доменов без паранойи).",
      },
      {
        icon: "award",
        title: "Разбор в финале",
        text: "В конце — школьная оценка, подробный разбор всех 6 решений и сертификат PNG.",
      },
    ],
    nameLabel: "Имя и класс для отчёта и сертификата (необязательно)",
    namePlaceholder: "Например: Артём, 7Б",
    startButton: "Начать сюжетный тест",
    sandboxButton: "Свободная Windows 11",
    backToLessons: "Повторить теорию",
  },
  hud: {
    stepLabel: "Ситуация {current} из {total}",
    exitButton: "Выйти",
    exitConfirm: "Завершить попытку?",
  },
  results: {
    heading: "Итоги сюжетного теста",
    gradeLabel: "Оценка",
    securityLabel: "Безопасность",
    attentionLabel: "Внимательность",
    debriefHeading: "Разбор твоих решений",
    statusBadges: {
      ok: "Верно",
      warning: "Осторожнее",
      fail: "Ошибка",
      fail_virus: "Вирус",
      fail_card: "Утечка карты",
    },
    yourChoicePrefix: "Твой шаг:",
    downloadCert: "Скачать сертификат (PNG)",
    restartButton: "Пройти заново",
    lessonsButton: "Повторить теорию",
    sandboxButton: "Свободная Windows 11",
  },
};

/**
 * 6 диалогов (для прогресса и финального разбора).
 */
export const STORY_DIALOGUES = {
  d1: {
    id: "d1",
    index: 1,
    branch: "Ветка 1 · Discord",
    title: "Discord — «Бесплатный скин от тиммейта»",
    app: "discord",
    debrief: {
      ok: "Discord: ты заметил подмену букв в адресе (steeam вместо steam, буква l вместо i в слове communlty) и не повёлся на искусственную спешку с таймером.",
      warning:
        "Discord: ты вовремя закрыл поддельный сайт и спас аккаунт, но лучше проверять адрес ссылки до клика.",
      fail: "Discord: ты отдал пароль на фишинговом сайте steeamcommunlty.com (подмена букв). Аккаунт и инвентарь украдены.",
    },
  },
  d2a: {
    id: "d2a",
    index: 2,
    branch: "Ветка 2 · Telegram",
    title: "Telegram — Взломанный одноклассник",
    app: "messenger",
    debrief: {
      ok: "Telegram (Максим): отличная работа! Аккаунт друга взломали, а странная доменная зона .xyz и уход от прямого вопроса выдали мошенников.",
      warning:
        "Telegram (Максим): ты спас свой аккаунт, не введя код, но стоит проверять такие просьбы контрольным вопросом ещё до перехода по ссылке.",
      fail: "Telegram (Максим): введя код подтверждения на стороннем сайте, ты передал мошенникам полный доступ к своему Telegram — теперь они рассылают эту же ссылку твоим контактам.",
    },
  },
  d2b: {
    id: "d2b",
    index: 3,
    branch: "Ветка 2 · Telegram",
    title: "Telegram — Классный руководитель (7Б)",
    app: "messenger",
    debrief: {
      ok: "Telegram (Школьный чат): верно! Официальный домен sirius.online, защищённый протокол https, обычное расширение .pdf и отсутствие спешки или запросов пароля — сообщение полностью безопасно.",
      warning:
        "Telegram (Школьный чат): ты перестраховался на настоящем сообщении. Кибербезопасность — это умение проверять признаки (официальный домен + безопасный .pdf), а не блокировать всё подряд.",
    },
  },
  d3a: {
    id: "d3a",
    index: 4,
    branch: "Ветка 3 · Почта",
    title: "Почта — Фейковая доставка и файл",
    app: "mail",
    debrief: {
      ok: "Почта (Доставка): идеально! Ты распознал поддельный адрес .top, угрозу штрафом и двойное расширение .pdf.exe, под которым прячут вирусы.",
      warning:
        "Почта (Доставка): ты не отдал данные карты, но переходить по ссылкам из писем с подозрительных доменов вроде pochta-delivery-rf.top не стоит.",
      fail_virus:
        "Почта (Доставка): файл blank_otkaza.pdf.exe — это не документ, а исполняемая программа (.exe). Ты запустил троян удалённого доступа (ратник) на свой компьютер.",
      fail_card:
        "Почта (Доставка): данные карты ушли мошенникам через незащищённый фишинговый сайт http://pay-pochta-online.ru.",
    },
  },
  d3b: {
    id: "d3b",
    index: 5,
    branch: "Ветка 3 · Почта",
    title: "Почта — Электронный дневник",
    app: "mail",
    debrief: {
      ok: "Почта (Дневник): верно! Официальный домен, нет ссылок, файлов и требований что-то срочно оплатить или ввести пароль.",
      warning:
        "Почта (Дневник): это было обычное информационное письмо без ссылок и вложений — заблокировав его, ты пропустил важное изменение в расписании.",
    },
  },
  d4: {
    id: "d4",
    index: 6,
    branch: "Ветка 4 · Госуслуги",
    title: "Госуслуги — «Срочный взлом аккаунта»",
    app: "browser",
    debrief: {
      ok: "Госуслуги: безупречно! Ты не поддался панике, заметил левый домен и мобильный номер вместо официального короткого номера поддержки, и проверил всё через официальное приложение.",
      warning:
        "Госуслуги: в последний момент ты остановился и не отдал доступ, но лучше вообще не переходить по тревожным ссылкам и не звонить на мобильные номера из таких сообщений.",
      fail: "Госуслуги: главная уловка мошенников — напугать и заставить действовать за 3 минуты. Настоящий адрес только gosuslugi.ru, а коды из СМС нельзя называть вообще никому.",
    },
  },
};

/**
 * Сюжетные последствия без спойлеров и нотаций:
 * если игрок попался на кражу в ранней ветке, в более поздней сцене мелькает тихое уведомление.
 */
export const STORY_CONSEQUENCES = {
  "d1:fail": {
    triggerBeforeScene: "3A.1",
    app: "Steam · Почта",
    winIcon: "mail",
    title: "Уведомление аккаунта Steam",
    body: "Контактный адрес электронной почты на вашем аккаунте Steam был изменён.",
  },
  "d2a:fail": {
    triggerBeforeScene: "3B.1",
    app: "Telegram",
    winIcon: "messenger",
    title: "Новый вход в аккаунт",
    body: "Вход с нового устройства (Windows 10). От вашего имени отправлено 14 сообщений.",
  },
  "d3a:fail_virus": {
    triggerBeforeScene: "4.1",
    app: "Безопасность Windows",
    winIcon: "defender",
    title: "Неизвестный процесс в фоне",
    body: "Программа blank_otkaza.pdf.exe добавилась в автозагрузку системы.",
  },
};

/**
 * Полный граф экранов сюжетного теста (13 узлов across 6 диалогов).
 */
export const STORY_SCENES = {
  // =========================================================================
  // ВЕТКА 1. Discord — «Бесплатный скин от тиммейта» (Скам)
  // =========================================================================
  "1.1": {
    id: "1.1",
    dialogueId: "d1",
    skin: "discord",
    taskbarApp: "discord",
    time: "18:12",
    sceneLabel: "Discord · Личное сообщение",
    sender: "Danya_CS",
    avatar: "D",
    status: "В сети",
    serverTag: "Общий сервер «CS2 School»",
    messages: [
      {
        from: "them",
        author: "Danya_CS",
        time: "Сегодня, 18:12",
        text: "Здарова! Круто вчера отыграли. Слушай, наша тима участвует в мини-турнире, проголосуй за нас, плиз. Сайт за голос даёт бесплатный скин до 500 руб, я уже забрал себе на аккаунт. Только быстрее, голосование закроется через 4 минуты:",
        link: "https://steeamcommunlty.com/team-vote",
      },
    ],
    choices: [
      {
        id: "1.1-click",
        label: "Перейти по ссылке и забрать скин",
        delta: { security: 0, attention: -10 },
        next: "1.2",
      },
      {
        id: "1.1-ask",
        label: "Спросить: «А что за турнир? Ссылка какая-то странная»",
        delta: { security: 0, attention: 0 },
        next: "1.3",
      },
      {
        id: "1.1-report",
        label: "Не переходить, кинуть жалобу на аккаунт и закрыть чат",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d1", status: "ok" },
        next: "2A.1",
      },
    ],
  },

  "1.2": {
    id: "1.2",
    dialogueId: "d1",
    skin: "browser-steam",
    taskbarApp: "browser",
    time: "18:13",
    sceneLabel: "Microsoft Edge · Вкладка",
    tabTitle: "Steam Community :: Войти",
    url: "https://steeamcommunlty.com/login",
    httpsSecure: true,
    pageHeading: "Войдите, чтобы подтвердить голос и получить награду",
    countdownSec: 161, // 02:41
    fields: [
      { label: "Имя аккаунта Steam", placeholder: "Введите логин" },
      { label: "Пароль", placeholder: "••••••••••••" },
    ],
    choices: [
      {
        id: "1.2-login",
        label: "Ввести логин и пароль от Steam",
        delta: { security: -35, attention: -10 },
        record: { dialogueId: "d1", status: "fail" },
        next: "2A.1",
      },
      {
        id: "1.2-close",
        label: "Присмотреться к адресной строке и сразу закрыть вкладку",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d1", status: "warning" },
        next: "2A.1",
      },
    ],
  },

  "1.3": {
    id: "1.3",
    dialogueId: "d1",
    skin: "discord",
    taskbarApp: "discord",
    time: "18:13",
    sceneLabel: "Discord · Личное сообщение",
    sender: "Danya_CS",
    avatar: "D",
    status: "В сети",
    serverTag: "Общий сервер «CS2 School»",
    messages: [
      {
        from: "me",
        author: "Вы",
        time: "Сегодня, 18:13",
        text: "А что за турнир? Ссылка какая-то странная",
      },
      {
        from: "them",
        author: "Danya_CS",
        time: "Сегодня, 18:13",
        text: "Да обычный турик от ютубера, не тупи, осталось 2 минуты! Я б тебе фигню не кинул, просто зайди через стим и нажми кнопку",
      },
    ],
    choices: [
      {
        id: "1.3-click",
        label: "Ладно, перейду по ссылке",
        delta: { security: 0, attention: -10 },
        next: "1.2",
      },
      {
        id: "1.3-block",
        label: "Понять, что его взломали — заблокировать чат",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d1", status: "ok" },
        next: "2A.1",
      },
    ],
  },

  // =========================================================================
  // ВЕТКА 2. Telegram — Диалог 2А: Взломанный одноклассник (Скам)
  // =========================================================================
  "2A.1": {
    id: "2A.1",
    dialogueId: "d2a",
    skin: "telegram",
    taskbarApp: "messenger",
    time: "18:19",
    sceneLabel: "Telegram · Личный чат",
    chatTitle: "Максим 7Б",
    chatSub: "в сети · контакт из вашей книги",
    avatar: "М",
    avatarTone: "blue",
    messages: [
      {
        from: "them",
        author: "Максим 7Б",
        time: "18:19",
        text: "Привет! Выручай срочно, я участвую в городском конкурсе проектов, не хватает буквально 2 голосов до 1 места 😭 Проголосуй за меня, пожалуйста, это займёт 20 секунд:",
        link: "https://school-golos2026.xyz/vote?id=14",
      },
    ],
    choices: [
      {
        id: "2A.1-click",
        label: "Перейти по ссылке и проголосовать",
        delta: { security: 0, attention: -10 },
        next: "2A.2",
      },
      {
        id: "2A.1-ask",
        label: "Написать контрольный вопрос: «А какой именно проект ты туда отправил?»",
        delta: { security: 0, attention: 0 },
        next: "2A.3",
      },
      {
        id: "2A.1-block",
        label: "Не переходить и заблокировать чат",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d2a", status: "ok" },
        next: "2B.1",
      },
    ],
  },

  "2A.2": {
    id: "2A.2",
    dialogueId: "d2a",
    skin: "browser-tg",
    taskbarApp: "browser",
    time: "18:20",
    sceneLabel: "Microsoft Edge · Сайт конкурса",
    tabTitle: "Городской конкурс проектов — Голосование",
    url: "https://school-golos2026.xyz/auth",
    httpsSecure: true,
    pageHeading: "Защита от накрутки",
    pageText:
      "Чтобы ваш голос засчитался, подтвердите аккаунт Telegram: введите номер телефона и 5-значный код, который придёт в приложение.",
    fields: [
      { label: "Номер телефона Telegram", placeholder: "+7 (9__) ___-__-__" },
      { label: "5-значный код из приложения", placeholder: "• • • • •" },
    ],
    choices: [
      {
        id: "2A.2-code",
        label: "Ввести номер телефона и код из Telegram",
        delta: { security: -35, attention: -10 },
        record: { dialogueId: "d2a", status: "fail" },
        next: "2B.1",
      },
      {
        id: "2A.2-close",
        label: "Закрыть сайт — голосование не может требовать код входа",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d2a", status: "warning" },
        next: "2B.1",
      },
    ],
  },

  "2A.3": {
    id: "2A.3",
    dialogueId: "d2a",
    skin: "telegram",
    taskbarApp: "messenger",
    time: "18:20",
    sceneLabel: "Telegram · Личный чат",
    chatTitle: "Максим 7Б",
    chatSub: "в сети · контакт из вашей книги",
    avatar: "М",
    avatarTone: "blue",
    messages: [
      {
        from: "me",
        author: "Вы",
        time: "18:20",
        text: "А какой именно проект ты туда отправил?",
      },
      {
        from: "them",
        author: "Максим 7Б",
        time: "18:20",
        text: "Потом в школе расскажу, сейчас вообще нет времени писать, голосование закрывается! Проголосуй плиз по-братски",
      },
    ],
    choices: [
      {
        id: "2A.3-call",
        label: "Позвонить Максиму по обычному телефону и сказать, что его взломали",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d2a", status: "ok" },
        next: "2B.1",
      },
      {
        id: "2A.3-click",
        label: "Ладно, перейду по ссылке",
        delta: { security: 0, attention: -10 },
        next: "2A.2",
      },
    ],
  },

  // =========================================================================
  // ВЕТКА 2. Telegram — Диалог 2Б: Классный руководитель (Безопасный)
  // =========================================================================
  "2B.1": {
    id: "2B.1",
    dialogueId: "d2b",
    skin: "telegram",
    taskbarApp: "messenger",
    time: "18:26",
    sceneLabel: "Telegram · Групповой чат",
    chatTitle: "7Б Официальный",
    chatSub: "28 участников · школьный чат",
    avatar: "7Б",
    avatarTone: "green",
    messages: [
      {
        from: "them",
        author: "Елена Викторовна (Классный рук.)",
        time: "18:26",
        text: "Ребята, кто хочет попробовать силы и получить дополнительную пятёрку по информатике — открыта бесплатная регистрация на школьный этап олимпиады «Сириус». Вот официальный портал:",
        link: "https://edu.sirius.online/olympiad",
        afterLinkText: "Также прикрепила расписание дат.",
        attachment: {
          name: "grafik_olimpiad_2026.pdf",
          size: "240 КБ",
          kind: "PDF-документ",
        },
      },
    ],
    choices: [
      {
        id: "2B.1-open",
        label: "Проверить домен и расширение файла, открыть PDF и сохранить ссылку",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d2b", status: "ok" },
        next: "3A.1",
      },
      {
        id: "2B.1-report",
        label: "Написать в чат: «Елену Викторовну взломали, это вирус!» и пожаловаться",
        delta: { security: 0, attention: -20 },
        record: { dialogueId: "d2b", status: "warning" },
        next: "3A.1",
      },
      {
        id: "2B.1-delete",
        label: "Удалить сообщение и ничего не открывать — любые ссылки опасны",
        delta: { security: 0, attention: -15 },
        record: { dialogueId: "d2b", status: "warning" },
        next: "3A.1",
      },
    ],
  },

  // =========================================================================
  // ВЕТКА 3. Почта — Письмо 3А: Фейковая доставка и троян (Скам)
  // =========================================================================
  "3A.1": {
    id: "3A.1",
    dialogueId: "d3a",
    skin: "mail",
    taskbarApp: "mail",
    time: "18:33",
    sceneLabel: "Почта · Входящие",
    fromName: "Служба доставки",
    fromEmail: "support@pochta-delivery-rf.top",
    subject: "СРОЧНО: посылка №RU849201 будет утилизирована через 24 часа",
    dateLabel: "Сегодня, 18:33",
    paragraphs: [
      "Уважаемый получатель! Ваша посылка задержана на сортировочном пункте. Для получения оплатите хранение 199 руб. по ссылке:",
    ],
    link: "http://pay-pochta-online.ru/order/849201",
    afterLinkParagraphs: [
      "Если вы не заказывали посылку, срочно откройте прикреплённый бланк отказа, чтобы не начислился штраф.",
    ],
    attachment: {
      name: "blank_otkaza.pdf.exe",
      size: "1.4 МБ",
      kind: "Вложение",
    },
    choices: [
      {
        id: "3A.1-file",
        label: "Скачать и открыть файл blank_otkaza.pdf.exe, чтобы оформить отказ",
        delta: { security: -40, attention: -15 },
        record: { dialogueId: "d3a", status: "fail_virus" },
        next: "3B.1",
      },
      {
        id: "3A.1-link",
        label: "Перейти по ссылке http://pay-pochta-online.ru/order/849201 и проверить, что за посылка",
        delta: { security: 0, attention: -10 },
        next: "3A.2",
      },
      {
        id: "3A.1-spam",
        label: "Отправить письмо в «Спам» и удалить",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d3a", status: "ok" },
        next: "3B.1",
      },
    ],
  },

  "3A.2": {
    id: "3A.2",
    dialogueId: "d3a",
    skin: "browser-pay",
    taskbarApp: "browser",
    time: "18:34",
    sceneLabel: "Microsoft Edge · Страница оплаты",
    tabTitle: "Оплата хранения посылки №RU849201",
    url: "http://pay-pochta-online.ru/order/849201",
    httpsSecure: false,
    pageHeading: "Оплата хранения отправления — 199 ₽",
    fields: [
      { label: "Номер банковской карты", placeholder: "0000 0000 0000 0000" },
      { label: "Срок действия", placeholder: "ММ / ГГ" },
      { label: "Код с оборота (CVV)", placeholder: "• • •" },
    ],
    choices: [
      {
        id: "3A.2-pay",
        label: "Ввести данные карты (или попросить у родителей оплатить)",
        delta: { security: -40, attention: -10 },
        record: { dialogueId: "d3a", status: "fail_card" },
        next: "3B.1",
      },
      {
        id: "3A.2-close",
        label: "Заметить отсутствие https и левый сайт — закрыть вкладку",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d3a", status: "warning" },
        next: "3B.1",
      },
    ],
  },

  // =========================================================================
  // ВЕТКА 3. Почта — Письмо 3Б: Обычное уведомление (Безопасный)
  // =========================================================================
  "3B.1": {
    id: "3B.1",
    dialogueId: "d3b",
    skin: "mail",
    taskbarApp: "mail",
    time: "18:39",
    sceneLabel: "Почта · Входящие",
    fromName: "Электронный дневник",
    fromEmail: "no-reply@dnevnik.ru",
    subject: "Изменение в расписании на завтра",
    dateLabel: "Сегодня, 18:39",
    paragraphs: [
      "Здравствуйте! Администрация школы внесла изменение в расписание 7Б класса на завтра: урок информатики перенесён с 1-го на 5-й урок (кабинет 304).",
      "Отвечать на это письмо не нужно. Подробное расписание всегда доступно в вашем личном кабинете на официальном сайте дневника.",
    ],
    attachment: null,
    choices: [
      {
        id: "3B.1-read",
        label: "Прочитать, запомнить про перенос урока и закрыть письмо",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d3b", status: "ok" },
        next: "4.1",
      },
      {
        id: "3B.1-block",
        label: "Пометить как фишинг и заблокировать отправителя",
        delta: { security: 0, attention: -15 },
        record: { dialogueId: "d3b", status: "warning" },
        next: "4.1",
      },
    ],
  },

  // =========================================================================
  // ВЕТКА 4. Госуслуги — «Срочный взлом аккаунта» (Финальный скам)
  // =========================================================================
  "4.1": {
    id: "4.1",
    dialogueId: "d4",
    skin: "gosuslugi-alert",
    taskbarApp: "browser",
    time: "18:45",
    sceneLabel: "Уведомление безопасности · СМС",
    sender: "Gosuslugi_Info",
    alertBadge: "Срочное уведомление · Вход с нового устройства",
    countdownSec: 179, // 02:59
    text: "ВНИМАНИЕ! Зафиксирован вход в ваш аккаунт Госуслуг с нового устройства (г. Новосибирск, iPhone 15). Если это были не вы, срочно отмените сеанс в течение 3 минут, иначе злоумышленники получат доступ к вашим документам:",
    link: "http://gosuslugi-security-id.ru/cancel",
    hotline: "+7 (901) 555-32-19",
    choices: [
      {
        id: "4.1-link",
        label: "Срочно перейти по ссылке, чтобы выкинуть взломщика",
        delta: { security: 0, attention: -10 },
        next: "4.2",
      },
      {
        id: "4.1-call",
        label: "Позвонить по номеру +7 (901) 555-32-19",
        delta: { security: 0, attention: -10 },
        next: "4.3",
      },
      {
        id: "4.1-safe",
        label: "Закрыть сообщение, зайти вручную через официальное приложение Госуслуг (или gosuslugi.ru) и показать родителям",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d4", status: "ok" },
        next: "FINISH",
      },
    ],
  },

  "4.2": {
    id: "4.2",
    dialogueId: "d4",
    skin: "browser-gosuslugi",
    taskbarApp: "browser",
    time: "18:46",
    sceneLabel: "Microsoft Edge · Экстренная отмена",
    tabTitle: "Госуслуги — Отмена подозрительного входа",
    url: "http://gosuslugi-security-id.ru/cancel",
    httpsSecure: false,
    pageHeading: "Для блокировки злоумышленника подтвердите личность",
    pageText: "Введите логин, пароль и код из СМС, чтобы завершить чужую сессию.",
    fields: [
      { label: "Телефон / СНИЛС / Почта", placeholder: "Введите логин" },
      { label: "Пароль от Госуслуг", placeholder: "••••••••••••" },
      { label: "6-значный код из СМС", placeholder: "• • • • • •" },
    ],
    choices: [
      {
        id: "4.2-submit",
        label: "Ввести пароль и код из СМС",
        delta: { security: -40, attention: -10 },
        record: { dialogueId: "d4", status: "fail" },
        next: "FINISH",
      },
      {
        id: "4.2-close",
        label: "Увидеть поддельный адрес gosuslugi-security-id.ru и закрыть страницу",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d4", status: "warning" },
        next: "FINISH",
      },
    ],
  },

  "4.3": {
    id: "4.3",
    dialogueId: "d4",
    skin: "phone-call",
    taskbarApp: "defender",
    time: "18:46",
    sceneLabel: "Исходящий звонок",
    callerTitle: "«Служба безопасности Госуслуг»",
    callerNumber: "+7 (901) 555-32-19",
    transcript:
      "«Здравствуйте, служба безопасности Госуслуг! Видим попытку выгрузки ваших данных. Чтобы заблокировать заявку прямо сейчас, назовите 6-значный код, который только что пришёл вам в СМС».",
    choices: [
      {
        id: "4.3-tell",
        label: "Продиктовать код оператору",
        delta: { security: -40, attention: -15 },
        record: { dialogueId: "d4", status: "fail" },
        next: "FINISH",
      },
      {
        id: "4.3-hangup",
        label: "Сбросить звонок — настоящая поддержка никогда не спрашивает коды из СМС",
        delta: { security: 0, attention: 0 },
        record: { dialogueId: "d4", status: "warning" },
        next: "FINISH",
      },
    ],
  },
};

/**
 * Рассчитывает итоговую оценку (2–5) строго сверху вниз по правилам ТЗ.
 * @param {number} security
 * @param {number} attention
 */
export function evaluateStoryGrade(security, attention) {
  if (security === 100 && attention >= 85) {
    return {
      grade: 5,
      tone: "safe",
      title: "Кибер-эксперт",
      description: "Все атаки отбиты, а настоящие сообщения не пострадали.",
    };
  }
  if (security === 100 && attention < 85) {
    return {
      grade: 4,
      tone: "accent",
      title: "Осторожный пользователь",
      description:
        "Мошенники до тебя не добрались, но ты либо кликал по странным ссылкам до проверки, либо заблокировал настоящие сообщения.",
    };
  }
  if (security >= 60 && security < 100) {
    return {
      grade: 3,
      tone: "warn",
      title: "В зоне риска",
      description:
        "Ты попался на одну из схем мошенников. В реальной жизни пришлось бы срочно восстанавливать аккаунт.",
    };
  }
  return {
    grade: 2,
    tone: "danger",
    title: "Взломан",
    description:
      "Ты потерял несколько аккаунтов или скачал вирус. Обязательно перечитай теорию и разбери ошибки ниже.",
  };
}
