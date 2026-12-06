// js/lab.js
const KNOWN_PHISHING = new Map([
  ['steeamcommunlty.com', 'Фишинговая подделка Steam (подмена букв: steeam, communlty)'],
  ['steam-drop.xyz', 'Известный учебный фишинг-домен с раздачей фейковых скинов'],
  ['school-golos2026.xyz', 'Фишинговый сайт для кражи аккаунтов Telegram под видом голосования'],
  ['pochta-delivery-rf.top', 'Поддельный домен службы доставки, рассылающий вредоносные файлы'],
  ['pay-pochta-online.ru', 'Фишинговая страница сбора данных банковских карт'],
  ['gosuslugi-security-id.ru', 'Фейковый сайт-двойник портала Госуслуг'],
  ['gosuslugi-fns.ru', 'Поддельный сайт Госуслуг для распространения троянов'],
  ['sber-win.ru', 'Фишинговая страница с фейковым розыгрышем'],
  ['yandex-disk-docs.ru', 'Подделка под Яндекс Диск для перехвата паролей'],
  ['gdz-otvety-7klass.top', 'Вредоносный ресурс, раздающий вирусы под видом ответов']
]);

const OFFICIAL_DOMAINS = [
  'gosuslugi.ru', 'steamcommunity.com', 'store.steampowered.com', 'edu.sirius.online',
  'dnevnik.ru', 'yandex.ru', 'disk.yandex.ru', 'google.com', 'vk.com', 't.me',
  'telegram.org', 'drweb.ru', 'virustotal.com', 'pochta.ru', 'github.com',
  'sberbank.ru', 'ozon.ru', 'wildberries.ru', 'avito.ru', 'discord.com', 'mos.ru'
];

const BRAND_ROOTS = [
  { keyword: 'steam', official: ['steamcommunity.com', 'store.steampowered.com', 'steampowered.com'] },
  { keyword: 'steeam', official: [] },
  { keyword: 'gosuslug', official: ['gosuslugi.ru'] },
  { keyword: 'g0suslug', official: [] },
  { keyword: 'sber', official: ['sberbank.ru', 'sber.ru'] },
  { keyword: 'yandex', official: ['yandex.ru', 'ya.ru'] },
  { keyword: 'pochta', official: ['pochta.ru'] },
  { keyword: 'avito', official: ['avito.ru'] },
  { keyword: 'ozon', official: ['ozon.ru'] },
  { keyword: 'telegram', official: ['telegram.org', 't.me'] },
  { keyword: 'roblox', official: ['roblox.com'] },
  { keyword: 'discord', official: ['discord.com', 'discord.gg'] }
];

const RISKY_TLDS = new Set(['xyz', 'top', 'tk', 'ml', 'ga', 'cf', 'gq', 'click', 'buzz', 'loan', 'work', 'cam', 'zip']);
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 'clck.ru', 't.co', 'cutt.ly', 'rb.gy', 'is.gd']);
const DANGEROUS_EXTS = new Set(['exe', 'scr', 'bat', 'cmd', 'vbs', 'ps1', 'msi', 'apk', 'com', 'pif', 'jar', 'hta']);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function isOfficialMatch(host, officialList) {
  return officialList.some((dom) => host === dom || host.endsWith('.' + dom));
}

function analyzeUrl(rawInput) {
  const trimmed = rawInput.trim();
  const hasExplicitHttp = /^http:\/\//i.test(trimmed);
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return { error: 'Некорректный формат ссылки. Пример: https://gosuslugi.ru или steam-drop.xyz' };
  }

  const host = parsed.hostname.toLowerCase();
  const tld = host.split('.').pop() || '';
  const pathLower = decodeURIComponent(parsed.pathname || '').toLowerCase();

  const checks = [];
  let riskScore = 0; // 0 = safe, 1..39 = warn, >=40 = danger

  // 1. Известная база фишинга
  if (KNOWN_PHISHING.has(host)) {
    riskScore += 80;
    checks.push({ level: 'danger', title: 'Найдено в базе угроз SafeCheck', desc: KNOWN_PHISHING.get(host) });
  }

  // 2. Символ @ в URL
  if (trimmed.includes('@')) {
    riskScore += 60;
    checks.push({ level: 'danger', title: 'Скрытая переадресация (@)', desc: 'Всё, что написано до знака @, браузер игнорирует — так прячут настоящий опасный сайт.' });
  }

  // 3. IP-адрес вместо домена
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    riskScore += 50;
    checks.push({ level: 'danger', title: 'IP-адрес вместо имени сайта', desc: 'Надёжные сервисы не просят переходить по голым цифрам IP.' });
  }

  // 4. Punycode / подмена алфавита (кириллица + латиница)
  if (host.includes('xn--') || (/[а-яё]/i.test(rawInput) && /[a-z]/i.test(rawInput))) {
    riskScore += 55;
    checks.push({ level: 'danger', title: 'Подмена букв (Punycode / гомографы)', desc: 'В адресе смешаны похожие буквы из разных алфавитов — классический приём фишинга.' });
  }

  // 5. Тайпсквоттинг брендов
  for (const brand of BRAND_ROOTS) {
    if (host.includes(brand.keyword) && !isOfficialMatch(host, brand.official)) {
      riskScore += 55;
      checks.push({
        level: 'danger',
        title: `Маскировка под известный бренд («${brand.keyword}»)`,
        desc: brand.official.length
          ? `В адресе используется чужое имя, но официальный домен другой: ${brand.official.join(', ')}.`
          : 'Обнаружена характерная опечатка в названии популярного сервиса.'
      });
      break;
    }
  }

  // 6. Двойное или опасное расширение файла в ссылке
  const doubleExtMatch = pathLower.match(/\.(pdf|docx?|xlsx?|jpg|png|txt)\.(exe|scr|bat|cmd|vbs|msi|apk)$/);
  const extMatch = pathLower.match(/\.([a-z0-9]{2,5})$/);
  if (doubleExtMatch) {
    riskScore += 80;
    checks.push({
      level: 'danger',
      title: `Скрытая программа (${doubleExtMatch[0]})`,
      desc: 'Мошенники прячут вирус под видом документа. Настоящее расширение — последнее.'
    });
  } else if (extMatch && DANGEROUS_EXTS.has(extMatch[1])) {
    riskScore += 55;
    checks.push({
      level: 'danger',
      title: `Прямая ссылка на исполняемый файл (.${extMatch[1]})`,
      desc: 'Запуск неизвестных программ с непроверенных ссылок часто ведёт к заражению ПК.'
    });
  }

  // 7. Протокол HTTP
  if (hasExplicitHttp) {
    riskScore += 25;
    checks.push({ level: 'warn', title: 'Незащищённое соединение (HTTP)', desc: 'Нет шифрования HTTPS — вводить пароли и данные карт на таком сайте нельзя.' });
  } else {
    checks.push({ level: 'safe', title: 'Используется HTTPS', desc: 'Соединение зашифровано (но помни: мошенники тоже умеют подключать HTTPS).' });
  }

  // 8. Подозрительная доменная зона
  if (RISKY_TLDS.has(tld)) {
    riskScore += 25;
    checks.push({ level: 'warn', title: `Рискованная доменная зона (.${tld})`, desc: 'Дешёвые зоны вроде .xyz и .top очень часто используют для однодневных фишинговых сайтов.' });
  }

  // 9. Сокращатели ссылок
  if (SHORTENERS.has(host)) {
    riskScore += 20;
    checks.push({ level: 'warn', title: 'Сокращённая ссылка', desc: 'Короткий адрес скрывает конечный сайт — перед переходом проверь, куда он ведёт.' });
  }

  // 10. Слишком много дефисов или поддоменов
  if (host.split('.').length >= 4 || (host.match(/-/g) || []).length >= 2) {
    riskScore += 15;
    checks.push({ level: 'warn', title: 'Сложный адрес с лишними поддоменами/дефисами', desc: 'Мошенники часто дописывают слова вроде -secure, -login, -online, чтобы усыпить бдительность.' });
  }

  // 11. Официальный домен
  const isOfficial = isOfficialMatch(host, OFFICIAL_DOMAINS);
  if (isOfficial && riskScore === 0) {
    checks.unshift({ level: 'safe', title: 'Официальный проверенный домен', desc: `Домен ${host} принадлежит известному легитимному сервису.` });
  } else if (riskScore === 0) {
    checks.unshift({ level: 'safe', title: 'Явных признаков фишинга не найдено', desc: 'Адрес выглядит аккуратно. Если сайт незнаком, дополнительно проверь его в Dr.Web или VirusTotal ниже.' });
  }

  const verdict = riskScore >= 40 ? 'danger' : riskScore >= 15 ? 'warn' : 'safe';
  return { verdict, host, tld, protocol: parsed.protocol, fullUrl: parsed.href, checks };
}

async function analyzeFile(file) {
  const name = file.name || 'file';
  const lower = name.toLowerCase();
  const checks = [];
  let riskScore = 0;

  // Двойное расширение
  const doubleExt = lower.match(/\.(pdf|docx?|xlsx?|jpg|png|txt|mp3)\.(exe|scr|bat|cmd|vbs|ps1|msi|apk)$/);
  const parts = lower.split('.');
  const ext = parts.length > 1 ? parts.pop() : '';

  if (doubleExt) {
    riskScore += 85;
    checks.push({ level: 'danger', title: `Маскировка под документ (${doubleExt[0]})`, desc: 'Это исполняемая программа, замаскированная под обычный файл. Запускать нельзя!' });
  } else if (DANGEROUS_EXTS.has(ext)) {
    riskScore += 50;
    checks.push({ level: 'danger', title: `Исполняемый файл (.${ext})`, desc: 'Файлы этого типа могут запускать код на устройстве. Открывай только из официальных источников.' });
  } else if (['docm', 'xlsm', 'pptm'].includes(ext)) {
    riskScore += 30;
    checks.push({ level: 'warn', title: `Документ с макросами (.${ext})`, desc: 'Макросы в документах часто используют для скрытой загрузки вирусов.' });
  } else {
    checks.push({ level: 'safe', title: `Обычное расширение (.${ext || 'нет'})`, desc: 'Само по себе расширение не относится к исполняемым программам.' });
  }

  // Чтение первых байтов (Magic Bytes) + расчёт SHA-256 локально в браузере
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer.slice(0, 4));
  const isMzExe = bytes[0] === 0x4D && bytes[1] === 0x5A; // "MZ" — Windows EXE/DLL
  if (isMzExe && ext !== 'exe' && ext !== 'dll' && ext !== 'msi') {
    riskScore += 90;
    checks.push({ level: 'danger', title: 'Внутри скрыта программа Windows (сигнатура MZ)!', desc: 'Расширение файла подделано: на самом деле это исполняемый файл Windows.' });
  }

  let sha256 = 'Недоступно в этом браузере';
  if (window.crypto?.subtle) {
    const hashBuf = await window.crypto.subtle.digest('SHA-256', buffer);
    sha256 = Array.from(new Uint8Array(hashBuf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  const verdict = riskScore >= 40 ? 'danger' : riskScore >= 15 ? 'warn' : 'safe';
  return { verdict, name, sizeKb: (file.size / 1024).toFixed(1), sha256, checks };
}

export function renderLabPage(container) {
  container.replaceChildren();
  const section = el('section', 'sc-page sc-lab container');

  // Заголовок в стиле минималистичного сканера
  const hero = el('div', 'sc-lab-hero');
  hero.append(
    el('span', 'sc-badge sc-badge--accent', 'Лаборатория SafeCheck'),
    el('h1', 'sc-lab-hero__title', 'Проверка ссылок и файлов'),
    el('p', 'sc-lab-hero__lead', 'Вставь подозрительную ссылку или загрузи файл — анализатор проверит подмену домена, скрытые программы и даст быстрый переход в Dr.Web и VirusTotal.')
  );
  section.append(hero);

  // Переключатель режимов (Ссылка / Файл)
  const tabs = el('div', 'sc-tabs');
  tabs.setAttribute('role', 'tablist');
  const tabUrl = el('button', 'sc-tab is-active', 'Проверить ссылку');
  tabUrl.type = 'button';
  tabUrl.setAttribute('aria-pressed', 'true');
  const tabFile = el('button', 'sc-tab', 'Проверить файл');
  tabFile.type = 'button';
  tabFile.setAttribute('aria-pressed', 'false');
  tabs.append(tabUrl, tabFile);
  section.append(tabs);

  // Панель проверки ссылок (в стиле Google / Dr.Web)
  const urlPanel = el('div', 'sc-lab-panel');
  const form = el('form', 'sc-search-box');
  const input = el('input', 'sc-search-box__input');
  input.type = 'text';
  input.placeholder = 'Вставьте подозрительную ссылку, например: steeamcommunlty.com';
  input.setAttribute('aria-label', 'Ссылка для проверки');

  const submitBtn = el('button', 'btn btn--primary sc-search-box__btn', 'Проверить');
  submitBtn.type = 'submit';
  form.append(input, submitBtn);

  // Примеры для быстрой тренировки
  const examples = el('div', 'sc-examples');
  examples.append(el('span', 'sc-examples__label', 'Попробуй примеры:'));
  ['steeamcommunlty.com', 'gosuslugi.ru', 'http://pochta-delivery-rf.top/blank.pdf.exe', 'school-golos2026.xyz'].forEach((sample) => {
    const chip = el('button', 'sc-chip', sample);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      input.value = sample;
      runUrlScan(sample);
    });
    examples.append(chip);
  });

  const urlResultBox = el('div', 'sc-scan-output');
  urlResultBox.setAttribute('aria-live', 'polite');

  urlPanel.append(form, examples, urlResultBox);

  // Панель проверки файлов
  const filePanel = el('div', 'sc-lab-panel');
  filePanel.hidden = true;

  const dropzone = el('label', 'sc-dropzone');
  const fileInput = el('input', 'sc-dropzone__input');
  fileInput.type = 'file';
  dropzone.append(
    fileInput,
    el('strong', 'sc-dropzone__title', 'Перетащи файл сюда или нажми для выбора'),
    el('span', 'sc-dropzone__hint', 'Файл НЕ загружается в интернет — проверка расширений, сигнатуры и SHA-256 идёт локально в твоём браузере.')
  );
  const fileResultBox = el('div', 'sc-scan-output');
  fileResultBox.setAttribute('aria-live', 'polite');
  filePanel.append(dropzone, fileResultBox);

  // Отрисовка результата проверки
  const renderVerdictCard = (target, verdict, title, subtitle, checks, extraLinks = []) => {
    target.replaceChildren();
    const card = el('div', `sc-card sc-verdict sc-verdict--${verdict}`);

    const statusText = verdict === 'danger' ? 'ОПАСНО: НЕ ОТКРЫВАЙТЕ' : verdict === 'warn' ? 'ПОДОЗРИТЕЛЬНО: БУДЬТЕ ОСТОРОЖНЫ' : 'БЕЗОПАСНО';
    const top = el('div', 'sc-verdict__head');
    top.append(
      el('span', `sc-pill sc-pill--${verdict}`, statusText),
      el('h2', 'sc-verdict__title', title),
      el('p', 'sc-verdict__sub', subtitle)
    );

    const list = el('ul', 'sc-check-list');
    checks.forEach((c) => {
      const li = el('li', `sc-check-item sc-check-item--${c.level}`);
      const icon = c.level === 'danger' ? '✕' : c.level === 'warn' ? '!' : '✓';
      li.append(
        el('span', 'sc-check-item__icon', icon),
        (() => {
          const body = el('div');
          body.append(el('strong', 'sc-check-item__title', c.title), el('p', 'sc-check-item__desc', c.desc));
          return body;
        })()
      );
      list.append(li);
    });

    card.append(top, list);

    if (extraLinks.length) {
      const extBar = el('div', 'sc-ext-links');
      extBar.append(el('span', 'sc-ext-links__label', 'Допроверить в реальных антивирусных базах:'));
      extraLinks.forEach(({ label, href }) => {
        const a = el('a', 'btn btn--secondary sc-ext-links__btn', label);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        extBar.append(a);
      });
      card.append(extBar);
    }

    target.append(card);
  };

  const runUrlScan = (raw) => {
    if (!raw.trim()) return;
    urlResultBox.replaceChildren();
    const loader = el('div', 'sc-card sc-scan-progress');
    const stepText = el('p', 'sc-scan-progress__text', 'Сканирование: анализ структуры URL...');
    const bar = el('div', 'sc-progress-bar');
    const fill = el('div', 'sc-progress-bar__fill');
    bar.append(fill);
    loader.append(stepText, bar);
    urlResultBox.append(loader);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reducedMotion ? 10 : 320;

    setTimeout(() => {
      fill.style.width = '55%';
      stepText.textContent = 'Проверка подмены букв и доменной зоны...';
    }, delay);

    setTimeout(() => {
      fill.style.width = '100%';
      stepText.textContent = 'Сверка с базой угроз SafeCheck...';
    }, delay * 2);

    setTimeout(() => {
      const res = analyzeUrl(raw);
      if (res.error) {
        urlResultBox.replaceChildren(el('div', 'sc-callout sc-callout--warn', res.error));
        return;
      }
      renderVerdictCard(
        urlResultBox,
        res.verdict,
        res.host,
        `Протокол: ${res.protocol.replace(':', '')} • Зона: .${res.tld} • Полный адрес: ${res.fullUrl}`,
        res.checks,
        [
          { label: 'Открыть Dr.Web Online', href: 'https://vms.drweb.ru/online/' },
          { label: 'Проверить в VirusTotal', href: 'https://www.virustotal.com/gui/home/url' },
          { label: 'Проверить в urlscan.io', href: `https://urlscan.io/search/#${encodeURIComponent(res.host)}` }
        ]
      );
    }, delay * 3);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runUrlScan(input.value);
  });

  const handleFile = async (file) => {
    if (!file) return;
    fileResultBox.replaceChildren(el('div', 'sc-card sc-muted', 'Вычисляем SHA-256 и проверяем сигнатуру файла...'));
    const res = await analyzeFile(file);
    renderVerdictCard(
      fileResultBox,
      res.verdict,
      `${res.name} (${res.sizeKb} КБ)`,
      `SHA-256: ${res.sha256}`,
      res.checks,
      res.sha256.length === 64
        ? [{ label: 'Проверить SHA-256 в VirusTotal', href: `https://www.virustotal.com/gui/file/${res.sha256}` }]
        : []
    );
  };

  fileInput.addEventListener('change', () => handleFile(fileInput.files?.[0]));
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    handleFile(e.dataTransfer?.files?.[0]);
  });

  tabUrl.addEventListener('click', () => {
    tabUrl.classList.add('is-active');
    tabFile.classList.remove('is-active');
    tabUrl.setAttribute('aria-pressed', 'true');
    tabFile.setAttribute('aria-pressed', 'false');
    urlPanel.hidden = false;
    filePanel.hidden = true;
  });

  tabFile.addEventListener('click', () => {
    tabFile.classList.add('is-active');
    tabUrl.classList.remove('is-active');
    tabFile.setAttribute('aria-pressed', 'true');
    tabUrl.setAttribute('aria-pressed', 'false');
    filePanel.hidden = false;
    urlPanel.hidden = true;
  });

  section.append(urlPanel, filePanel);
  container.append(section);
}
