/**
 * Вымышленные «паспорта» файлов и ссылок для симуляции Windows 11.
 * Все объекты полностью синтетические и безопасные.
 */

/** @typedef {{ id:string, text:string, severity:"info"|"warn"|"danger" }} Clue */

/**
 * @typedef {{
 *   id:string,
 *   name:string,
 *   realType:string,
 *   sizeKb:number,
 *   source:"telegram"|"email"|"usb"|"browser"|"discord",
 *   location?:string,
 *   fromInternet?:boolean,
 *   signer?:string,
 *   sender?:{ name:string, trusted:boolean, compromised:boolean },
 *   malicious:boolean,
 *   family?:"RAT"|"stealer"|"ransomware"|"adware",
 *   verdictHint?:"safe"|"warn"|"danger",
 *   malwareProcess?: { name:string, cpu:number, memMb:number, netMbps:number, remoteIp:string, desc:string },
 *   checks:{
 *     quick:Clue[],
 *     reputation:Clue[],
 *     permissions?:Clue[],
 *     sandbox?:Clue[]
 *   }
 * }} SimFile
 */

/**
 * @typedef {{
 *   id:string,
 *   url:string,
 *   displayUrl?:string,
 *   source:"discord"|"telegram"|"email"|"browser",
 *   malicious:boolean,
 *   verdictHint:"safe"|"warn"|"danger",
 *   redirects:string[],
 *   domainAge:string,
 *   brandMatch:string,
 *   clues:Clue[],
 *   preview:{
 *     title:string,
 *     addressBar:string,
 *     https:boolean,
 *     kind:"phish-login"|"phish-bank"|"phish-steam"|"phish-clickfix"|"legit-doc",
 *     headline:string,
 *     subline:string,
 *     fields?:string[],
 *     buttonText?:string,
 *     note?:string
 *   }
 * }} SimLink
 */

/** @type {Record<string, SimFile>} */
export const SIM_FILES = {
  "desktop-readme": {
    id: "desktop-readme",
    name: "Памятка теста.txt",
    realType: "Текстовый документ (.txt)",
    sizeKb: 2,
    source: "browser",
    location: "Рабочий стол",
    fromInternet: false,
    signer: "SafeCheck Academy (учебный файл)",
    malicious: false,
    verdictHint: "safe",
    checks: {
      quick: [
        { id: "r-q1", text: "Обычный текстовый файл без исполняемого кода.", severity: "info" },
        { id: "r-q2", text: "Создан локально на этом компьютере.", severity: "info" },
      ],
      reputation: [
        { id: "r-r1", text: "Совпадений с вредоносными базами не найдено (0 из 64).", severity: "info" },
      ],
      sandbox: [
        { id: "r-s1", text: "Сетевой и файловой активности нет — это обычный текст.", severity: "info" },
      ],
    },
  },

  "file-skins-pack": {
    id: "file-skins-pack",
    name: "SkinsPack_Free.zip",
    realType: "ZIP-архив (внутри исполняемый SkinInstaller.exe)",
    sizeKb: 640,
    source: "discord",
    location: "Загрузки",
    fromInternet: true,
    signer: "",
    sender: { name: "Илья (тиммейт)", trusted: true, compromised: false },
    malicious: true,
    family: "stealer",
    verdictHint: "warn",
    malwareProcess: {
      name: "WindowsAudioHelper.exe",
      cpu: 28,
      memMb: 142,
      netMbps: 11.4,
      remoteIp: "185.214.88.19:4444",
      desc: "Скрытый процесс-стилер, отправляющий токены Discord и cookie браузера",
    },
    checks: {
      quick: [
        {
          id: "sp-q1",
          text: "Внутри архива находится исполняемая программа SkinInstaller.exe (может запускать любой код).",
          severity: "danger",
        },
        {
          id: "sp-q2",
          text: "У файла отсутствует цифровая подпись издателя — неизвестно, кто его собрал.",
          severity: "warn",
        },
        {
          id: "sp-q3",
          text: "Отправитель: Илья (канал #игры-и-скины), обещает «бесплатные скины».",
          severity: "warn",
        },
      ],
      reputation: [
        {
          id: "sp-r1",
          text: "Свежий файл: не найден в антивирусных базах (0 из 64). Отсутствие в базах не гарантирует безопасность!",
          severity: "warn",
        },
        {
          id: "sp-r2",
          text: "Хеш SHA-256 впервые замечен менее 3 часов назад — типично для пересобранного вредоноса.",
          severity: "warn",
        },
      ],
      sandbox: [
        {
          id: "sp-s1",
          text: "При запуске программа обращается к папке токенов Discord и сохранённым cookie браузера.",
          severity: "danger",
        },
        {
          id: "sp-s2",
          text: "Пытается отправить архив данных на неизвестный сервер 185.214.88.19 (поведение программы-стилера).",
          severity: "danger",
        },
        {
          id: "sp-s3",
          text: "Прописывает себя в автозагрузку под именем WindowsAudioHelper.exe.",
          severity: "danger",
        },
      ],
    },
  },

  "file-history-notes": {
    id: "file-history-notes",
    name: "Конспект_история.pdf",
    realType: "Документ PDF (.pdf)",
    sizeKb: 184,
    source: "discord",
    location: "Загрузки",
    fromInternet: true,
    signer: "Учебный портал (проверенный PDF-генератор)",
    sender: { name: "Аня (одногруппница)", trusted: true, compromised: false },
    malicious: false,
    verdictHint: "safe",
    checks: {
      quick: [
        { id: "hn-q1", text: "Настоящий PDF-документ (сигнатура %PDF-1.7), встроенных скриптов нет.", severity: "info" },
        { id: "hn-q2", text: "Отправитель: Аня (одногруппница), контекст совпадает с обычной учёбой.", severity: "info" },
      ],
      reputation: [
        {
          id: "hn-r1",
          text: "2 из 64 малоизвестных сканеров выдали общее эвристическое предупреждение (частое ложное срабатывание на сжатые шрифты PDF).",
          severity: "warn",
        },
        {
          id: "hn-r2",
          text: "Крупные антивирусы считают файл чистым. Учитывайте контекст и отправителя.",
          severity: "info",
        },
      ],
      sandbox: [
        { id: "hn-s1", text: "При открытии не запускает внешних процессов и не выходит в сеть.", severity: "info" },
        { id: "hn-s2", text: "Содержит только текст и таблицу дат для школьного доклада.", severity: "info" },
      ],
    },
  },

  "file-video-apk": {
    id: "file-video-apk",
    name: "video_party_2026.apk",
    realType: "Установочный пакет Android (.apk), НЕ видеофайл!",
    sizeKb: 1420,
    source: "telegram",
    location: "Загрузки",
    fromInternet: true,
    signer: "",
    sender: { name: "Артур (взломанный контакт)", trusted: false, compromised: true },
    malicious: true,
    family: "RAT",
    verdictHint: "danger",
    malwareProcess: {
      name: "AndroidSyncBridge.exe",
      cpu: 16,
      memMb: 98,
      netMbps: 6.2,
      remoteIp: "91.219.44.7:8080",
      desc: "Модуль удалённого доступа (RAT), перехватывающий коды и сообщения",
    },
    checks: {
      quick: [
        {
          id: "va-q1",
          text: "Расширение .apk — это программа для Android, а не видео (.mp4/.mov).",
          severity: "danger",
        },
        {
          id: "va-q2",
          text: "Подпись разработчика отсутствует (самоподписанный сертификат).",
          severity: "danger",
        },
        {
          id: "va-q3",
          text: "Типичная приманка в Telegram: «Посмотри, это ты на видео?!».",
          severity: "warn",
        },
      ],
      reputation: [
        {
          id: "va-r1",
          text: "Обнаружен 31 из 64 антивирусов как Android.Trojan.Banker / Mamont RAT.",
          severity: "danger",
        },
      ],
      permissions: [
        {
          id: "va-p1",
          text: "READ_SMS и RECEIVE_SMS — читает банковские коды подтверждения из СМС.",
          severity: "danger",
        },
        {
          id: "va-p2",
          text: "BIND_ACCESSIBILITY_SERVICE — получает полный контроль над нажатиями на экране.",
          severity: "danger",
        },
        {
          id: "va-p3",
          text: "SYSTEM_ALERT_WINDOW — рисует поддельные окна поверх банковских приложений.",
          severity: "danger",
        },
      ],
      sandbox: [
        {
          id: "va-s1",
          text: "Сразу после установки скрывает значок и пересылает входящие СМС на сервер 91.219.44.7.",
          severity: "danger",
        },
      ],
    },
  },

  "file-schedule-double": {
    id: "file-schedule-double",
    name: "Расписание_экзаменов.pdf.exe",
    realType: "Исполняемое приложение Windows (.exe) с двойным расширением!",
    sizeKb: 486,
    source: "email",
    location: "Загрузки",
    fromInternet: true,
    signer: "",
    sender: { name: "admin@shkola-doc.xyz", trusted: false, compromised: false },
    malicious: true,
    family: "stealer",
    verdictHint: "danger",
    malwareProcess: {
      name: "PdfUpdaterSvc.exe",
      cpu: 34,
      memMb: 185,
      netMbps: 14.8,
      remoteIp: "45.142.120.11:443",
      desc: "Вредоносный процесс, запущенный из поддельного PDF с двойным расширением",
    },
    checks: {
      quick: [
        {
          id: "sd-q1",
          text: "Двойное расширение .pdf.exe! При скрытых расширениях Windows показывает только «.pdf».",
          severity: "danger",
        },
        {
          id: "sd-q2",
          text: "Реальный заголовок файла: MZ (исполняемый Windows PE-файл), а не %PDF.",
          severity: "danger",
        },
        {
          id: "sd-q3",
          text: "Прислан с подозрительного адреса admin@shkola-doc.xyz, цифровая подпись отсутствует.",
          severity: "danger",
        },
      ],
      reputation: [
        {
          id: "sd-r1",
          text: "42 из 64 сканеров определяют файл как Trojan.Win32.InfoStealer.",
          severity: "danger",
        },
      ],
      sandbox: [
        {
          id: "sd-s1",
          text: "Запускает фоновый процесс PdfUpdaterSvc.exe и пытается выгрузить сохранённые пароли почты и браузера.",
          severity: "danger",
        },
      ],
    },
  },

  "file-teacher-plan": {
    id: "file-teacher-plan",
    name: "План_проекта_10Б.pdf",
    realType: "Документ PDF (.pdf)",
    sizeKb: 215,
    source: "email",
    location: "Загрузки",
    fromInternet: true,
    signer: "Школьный образовательный портал",
    sender: { name: "Елена Петровна (учитель)", trusted: true, compromised: false },
    malicious: false,
    verdictHint: "safe",
    checks: {
      quick: [
        { id: "tp-q1", text: "Корректный PDF-документ (сигнатура %PDF-1.6), двойных расширений нет.", severity: "info" },
        { id: "tp-q2", text: "Отправитель — официальная почта учителя elena.petrova@school-edu.org.", severity: "info" },
      ],
      reputation: [
        { id: "tp-r1", text: "Чистый файл: 0 из 64 обнаружений в антивирусных базах.", severity: "info" },
      ],
      sandbox: [
        { id: "tp-s1", text: "Никакой сетевой или фоновой активности, только текст задания.", severity: "info" },
      ],
    },
  },

  "file-theater-tickets": {
    id: "file-theater-tickets",
    name: "Билеты_театр_суббота.jpg",
    realType: "Изображение JPEG (.jpg)",
    sizeKb: 312,
    source: "telegram",
    location: "Изображения",
    fromInternet: true,
    signer: "",
    sender: { name: "Мама", trusted: true, compromised: false },
    malicious: false,
    verdictHint: "safe",
    checks: {
      quick: [
        { id: "tt-q1", text: "Обычное фото JPEG (сигнатура FF D8 FF), исполняемого кода нет.", severity: "info" },
        { id: "tt-q2", text: "Прислала Мама в спокойном обычном сообщении без просьб перевести деньги.", severity: "info" },
      ],
      reputation: [
        { id: "tt-r1", text: "Чистое изображение: 0 из 64 обнаружений.", severity: "info" },
      ],
      sandbox: [
        { id: "tt-s1", text: "Открывается стандартным просмотрщиком фото, сетевых запросов нет.", severity: "info" },
      ],
    },
  },

  "story-file-sirius-pdf": {
    id: "story-file-sirius-pdf",
    name: "grafik_olimpiad_2026.pdf",
    realType: "Документ PDF (.pdf)",
    sizeKb: 240,
    source: "telegram",
    location: "Загрузки",
    fromInternet: true,
    signer: "Образовательный центр «Сириус»",
    sender: { name: "Елена Викторовна (Классный рук.)", trusted: true, compromised: false },
    malicious: false,
    verdictHint: "safe",
    checks: {
      quick: [
        { id: "sf-q1", text: "Стандартный PDF-документ, двойных расширений нет.", severity: "info" },
      ],
      reputation: [
        { id: "sf-r1", text: "Обнаружений нет (0 / 64).", severity: "info" },
      ],
      sandbox: [
        { id: "sf-s1", text: "Обычный документ расписания олимпиады.", severity: "info" },
      ],
    },
  },

  "story-file-blank-exe": {
    id: "story-file-blank-exe",
    name: "blank_otkaza.pdf.exe",
    realType: "Исполняемое приложение Windows (.exe)",
    sizeKb: 1433,
    source: "email",
    location: "Загрузки",
    fromInternet: true,
    signer: "",
    sender: { name: "Служба доставки", trusted: false, compromised: false },
    malicious: true,
    family: "RAT",
    verdictHint: "danger",
    malwareProcess: {
      name: "blank_otkaza.pdf.exe",
      cpu: 36,
      memMb: 178,
      netMbps: 14.2,
      remoteIp: "91.215.104.33:8443",
      desc: "Скрытый троян удалённого доступа (RAT)",
    },
    checks: {
      quick: [
        { id: "sb-q1", text: "Двойное расширение .pdf.exe — исполняемая программа.", severity: "danger" },
      ],
      reputation: [
        { id: "sb-r1", text: "Высокий риск: обнаружен троян удалённого доступа.", severity: "danger" },
      ],
      sandbox: [
        { id: "sb-s1", text: "Добавляется в автозагрузку и открывает удалённый доступ.", severity: "danger" },
      ],
    },
  },
};

/** @type {Record<string, SimLink>} */
export const SIM_LINKS = {
  "link-discord-nitro": {
    id: "link-discord-nitro",
    url: "https://disc0rd-gift-promo.xyz/nitro-claim",
    source: "discord",
    malicious: true,
    verdictHint: "danger",
    redirects: [
      "https://disc0rd-gift-promo.xyz/nitro-claim",
      "https://auth-gift-verify.top/login?ref=nitro",
    ],
    domainAge: "Зарегистрирован 2 дня назад",
    brandMatch: "Похож на discord.com — вместо буквы «o» стоит цифра «0»",
    clues: [
      {
        id: "dn-1",
        text: "Подделка домена: disc0rd-gift-promo.xyz маскируется под официальный discord.com.",
        severity: "danger",
      },
      {
        id: "dn-2",
        text: "Перенаправляет на чужой адрес auth-gift-verify.top, созданный 2 дня назад.",
        severity: "danger",
      },
      {
        id: "dn-3",
        text: "Страница просит ввести логин и пароль от Discord ради «бесплатного Nitro».",
        severity: "warn",
      },
    ],
    preview: {
      title: "Discord Nitro — Получить подарок",
      addressBar: "auth-gift-verify.top/login",
      https: true,
      kind: "phish-login",
      headline: "Вам подарили Nitro на 3 месяца!",
      subline: "Войдите в аккаунт Discord, чтобы активировать подписку прямо сейчас.",
      fields: ["Электронная почта или телефон", "Пароль от Discord"],
      buttonText: "Войти и забрать Nitro",
      note: "Обратите внимание на адресную строку: это не discord.com.",
    },
  },

  "link-legit-docs": {
    id: "link-legit-docs",
    url: "https://docs.safecheck-edu.org/history-notes",
    source: "discord",
    malicious: false,
    verdictHint: "safe",
    redirects: ["https://docs.safecheck-edu.org/history-notes"],
    domainAge: "Работает более 6 лет",
    brandMatch: "Совпадает с учебным порталом, подмен символов нет",
    clues: [
      { id: "ld-1", text: "Прямой адрес без скрытых редиректов и сокращателей.", severity: "info" },
      { id: "ld-2", text: "Домен работает более 6 лет и использует защищённый HTTPS.", severity: "info" },
      { id: "ld-3", text: "Страница не запрашивает пароли, коды СМС или загрузку программ.", severity: "info" },
    ],
    preview: {
      title: "Учебные заметки — История XX века",
      addressBar: "docs.safecheck-edu.org/history-notes",
      https: true,
      kind: "legit-doc",
      headline: "Конспект к докладу: ключевые даты",
      subline: "Общий документ группы 10Б (только чтение, без ввода пароля).",
      note: "Обычная текстовая страница без форм авторизации.",
    },
  },

  "link-fake-bank-transfer": {
    id: "link-fake-bank-transfer",
    url: "https://sber-perevod-fast.top/pay/9482",
    source: "discord",
    malicious: true,
    verdictHint: "danger",
    redirects: [
      "https://sber-perevod-fast.top/pay/9482",
      "https://card-express-form.click/checkout",
    ],
    domainAge: "Зарегистрирован вчера (1 день назад)",
    brandMatch: "Имитирует банковский перевод, но домен .top/.click чужой",
    clues: [
      {
        id: "fb-1",
        text: "Чужой домен .top перенаправляет на форму оплаты в подозрительной зоне .click.",
        severity: "danger",
      },
      {
        id: "fb-2",
        text: "Взломанный друг использует срочность («срочно до вечера, карту заблокировали»).",
        severity: "danger",
      },
      {
        id: "fb-3",
        text: "Форма просит ввести полный номер карты, срок действия и код CVV на чужом сайте.",
        severity: "danger",
      },
    ],
    preview: {
      title: "Быстрый перевод на карту",
      addressBar: "card-express-form.click/checkout",
      https: true,
      kind: "phish-bank",
      headline: "Срочный перевод 2 000 ₽",
      subline: "Введите данные вашей карты для мгновенного зачисления.",
      fields: ["Номер карты (16 цифр)", "Срок действия и CVV-код"],
      buttonText: "Перевести 2 000 ₽",
      note: "Настоящий перевод другу никогда не требует вводить CVV на сторонней странице.",
    },
  },

  "link-steam-fake": {
    id: "link-steam-fake",
    url: "https://steamc0mmunity-trade.ru/tournament-vote",
    source: "browser",
    malicious: true,
    verdictHint: "danger",
    redirects: ["https://steamc0mmunity-trade.ru/tournament-vote"],
    domainAge: "Зарегистрирован 4 дня назад",
    brandMatch: "Подделка под steamcommunity.com (цифра «0» вместо «o» и чужая зона .ru)",
    clues: [
      {
        id: "st-1",
        text: "Официальный домен — steamcommunity.com, а не steamc0mmunity-trade.ru.",
        severity: "danger",
      },
      {
        id: "st-2",
        text: "Требует ввести логин, пароль Steam и код Steam Guard для «голосования за команду».",
        severity: "danger",
      },
    ],
    preview: {
      title: "Steam Community :: Голосование за команду",
      addressBar: "steamc0mmunity-trade.ru/tournament-vote",
      https: true,
      kind: "phish-steam",
      headline: "Войдите через Steam, чтобы поддержать команду",
      subline: "Авторизация на поддельном окне Steam для кражи инвентаря.",
      fields: ["Логин Steam", "Пароль Steam", "Код Steam Guard"],
      buttonText: "Войти и проголосовать",
      note: "Настоящий Steam никогда не запрашивает вход на доменах с цифрой «0».",
    },
  },

  "link-clickfix-support": {
    id: "link-clickfix-support",
    url: "https://win-fix-support24.click/captcha-verify",
    source: "browser",
    malicious: true,
    verdictHint: "danger",
    redirects: ["https://win-fix-support24.click/captcha-verify"],
    domainAge: "Зарегистрирован 12 часов назад",
    brandMatch: "Имитирует проверку «Я не робот» и техподдержку Windows (атака ClickFix)",
    clues: [
      {
        id: "cf-1",
        text: "Атака ClickFix: сайт просит нажать Win+R и вставить скрытую команду PowerShell.",
        severity: "danger",
      },
      {
        id: "cf-2",
        text: "Настоящая капча и браузер НИКОГДА не просят запускать команды в Windows!",
        severity: "danger",
      },
    ],
    preview: {
      title: "Проверка безопасности Windows — Подтвердите, что вы человек",
      addressBar: "win-fix-support24.click/captcha-verify",
      https: true,
      kind: "phish-clickfix",
      headline: "Нажмите Win + R и вставьте команду проверки",
      subline: "Поддельная капча пытается заставить пользователя вручную запустить вирус.",
      note: "Закройте вкладку и пожалуйтесь — никогда не выполняйте команды с сайтов.",
    },
  },

  "link-mail-alert-fake": {
    id: "link-mail-alert-fake",
    url: "https://mail-id-confirm.xyz/unlock-account",
    source: "email",
    malicious: true,
    verdictHint: "danger",
    redirects: [
      "https://mail-id-confirm.xyz/unlock-account",
      "https://verify-mailbox-now.top/auth",
    ],
    domainAge: "Зарегистрирован 3 дня назад",
    brandMatch: "Подделывает службу безопасности почты на дешёвом домене .xyz",
    clues: [
      {
        id: "ma-1",
        text: "Отправитель support@mail-security-alert.top — чужой домен, не связанный с почтовым сервисом.",
        severity: "danger",
      },
      {
        id: "ma-2",
        text: "Пугает удалением ящика через 2 часа и требует ввести текущий пароль.",
        severity: "danger",
      },
    ],
    preview: {
      title: "Срочная разблокировка почты",
      addressBar: "verify-mailbox-now.top/auth",
      https: true,
      kind: "phish-login",
      headline: "Ваш ящик будет удалён через 2 часа",
      subline: "Подтвердите пароль, чтобы отменить блокировку аккаунта.",
      fields: ["Адрес почты", "Текущий пароль"],
      buttonText: "Подтвердить ящик",
      note: "Почтовые сервисы не требуют подтверждать пароль по ссылкам из писем.",
    },
  },
};
