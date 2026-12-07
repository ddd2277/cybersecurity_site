// js/resultsSync.js
const STORAGE_KEY = 'safecheck_student_v1';

// Вставь сюда URL веб-приложения из Google Apps Script (см. Шаг 5).
// Если оставить пустым — результаты сохраняются локально в браузере (удобно для тестов).
export const RESULTS_API_URL = 'https://script.google.com/macros/s/AKfycbwkwK1AWY7nRbGXr-KDXoU052znFxYd-IBSXy8la49imR1-CMU9Sgd6dzByWOrJmgg/exec';

// Локальный PIN для офлайн-режима админки (для онлайна PIN проверяется ещё и в Google Apps Script)
const LOCAL_ADMIN_PIN = '102026';

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStore(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Игнорируем ошибку переполнения хранилища
  }
}

export function getStudentProfile() {
  const store = readStore();
  return store.profile || { firstName: '', lastName: '', schoolClass: '' };
}

export function isProfileComplete(profile = getStudentProfile()) {
  return Boolean(
    profile.firstName?.trim() &&
    profile.lastName?.trim() &&
    profile.schoolClass?.trim()
  );
}

export function saveStudentProfile({ firstName, lastName, schoolClass }) {
  const store = readStore();
  store.profile = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    schoolClass: schoolClass.trim().toUpperCase(),
    updatedAt: new Date().toISOString()
  };
  writeStore(store);
  return store.profile;
}
export function clearStudentProfile() {
  const store = readStore();
  delete store.profile;
  writeStore(store);
}

export function getLocalAttempts() {
  const store = readStore();
  return Array.isArray(store.attempts) ? store.attempts : [];
}

/**
 * Вызывать в конце теста (в js/sim/results.js)
 * @param {{ grade: number, security: number, attention: number, status?: string, details?: string }} result
 */
export async function submitTestResult(result) {
  const profile = getStudentProfile();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toLocaleString('ru-RU'),
    firstName: profile.firstName || 'Без имени',
    lastName: profile.lastName || 'Гость',
    schoolClass: profile.schoolClass || '—',
    grade: Number(result.grade ?? calcGrade(result.security, result.attention)),
    security: Number(result.security ?? 0),
    attention: Number(result.attention ?? 0),
    status: result.status || '',
    details: result.details || ''
  };

  // 1. Всегда сохраняем локально в историю ученика
  const store = readStore();
  const attempts = Array.isArray(store.attempts) ? store.attempts : [];
  attempts.unshift(entry);
  store.attempts = attempts.slice(0, 50);
  writeStore(store);

  // 2. Если настроен Google Apps Script — отправляем на сервер админам
  if (!RESULTS_API_URL) {
    return { synced: false, entry };
  }

  try {
    // text/plain избавляет от CORS preflight в Google Apps Script
    const res = await fetch(RESULTS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(entry)
    });
    return { synced: res.ok, entry };
  } catch {
    return { synced: false, entry };
  }
}

export function calcGrade(security, attention) {
  const s = Number(security ?? 0);
  const a = Number(attention ?? 0);
  if (s === 100 && a >= 85) return 5;
  if (s === 100 && a < 85) return 4;
  if (s >= 60) return 3;
  return 2;
}

async function fetchAllResults(pin) {
  if (!RESULTS_API_URL) {
    if (pin !== LOCAL_ADMIN_PIN) {
      throw new Error('Неверный PIN-код администратора');
    }
    return { source: 'local', rows: getLocalAttempts() };
  }

  const url = `${RESULTS_API_URL}?pin=${encodeURIComponent(pin)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Ошибка загрузки данных с сервера');
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return { source: 'cloud', rows: Array.isArray(data.rows) ? data.rows : [] };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function exportToCsv(rows) {
  const headers = ['Дата', 'Фамилия', 'Имя', 'Класс', 'Оценка', 'Безопасность', 'Внимательность', 'Статус'];
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escapeCsv).join(';'),
    ...rows.map((r) => [
      r.date, r.lastName, r.firstName, r.schoolClass, r.grade, r.security, r.attention, r.status
    ].map(escapeCsv).join(';'))
  ];
  // UTF-8 BOM чтобы Excel корректно открыл кириллицу
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `safecheck-results-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

/**
 * Рендер админ-панели (#/admin)
 */
export function renderAdminPage(container) {
  container.replaceChildren();
  const section = el('section', 'sc-page container');

  const head = el('div', 'sc-page__head');
  head.append(
    el('span', 'sc-badge sc-badge--violet', 'Панель администратора'),
    el('h1', 'sc-page__title', 'Журнал оценок учеников'),
    el('p', 'sc-page__lead', RESULTS_API_URL
      ? 'Подключена облачная таблица Google Sheets: видны результаты со всех устройств.'
      : 'Локальный режим: отображаются результаты из этого браузера. Подключите Google Apps Script для сбора оценок со всего класса.')
  );
  section.append(head);

  // Форма входа по PIN
  const authCard = el('form', 'sc-card sc-admin-auth');
  const pinLabel = el('label', 'sc-field__label', 'PIN-код администратора');
  pinLabel.setAttribute('for', 'admin-pin-input');

  const pinRow = el('div', 'sc-inline-row');
  const pinInput = el('input', 'sc-input');
  pinInput.id = 'admin-pin-input';
  pinInput.type = 'password';
  pinInput.placeholder = 'Введите PIN-код...';
  pinInput.required = true;

  const loginBtn = el('button', 'btn btn--primary', 'Открыть журнал');
  loginBtn.type = 'submit';
  pinRow.append(pinInput, loginBtn);

  const authError = el('p', 'sc-form-msg sc-form-msg--danger', '');
  authError.setAttribute('aria-live', 'polite');

  authCard.append(pinLabel, pinRow, authError);

  const boardWrap = el('div', 'sc-admin-board');
  boardWrap.hidden = true;

  let currentRows = [];
  let savedPin = '';

  const renderTable = (rows) => {
    boardWrap.replaceChildren();

    // Сводка
    const total = rows.length;
    const avgGrade = total ? (rows.reduce((s, r) => s + Number(r.grade || 0), 0) / total).toFixed(1) : '—';
    const fives = rows.filter((r) => Number(r.grade) === 5).length;

    const stats = el('div', 'sc-stats-grid');
    [
      ['Всего сдано', String(total)],
      ['Средняя оценка', String(avgGrade)],
      ['Пятёрок', String(fives)]
    ].forEach(([label, val]) => {
      const card = el('div', 'sc-stat-card');
      card.append(el('span', 'sc-stat-card__label', label), el('strong', 'sc-stat-card__val tabular-nums', val));
      stats.append(card);
    });

    // Фильтры
    const toolbar = el('div', 'sc-admin-toolbar');
    const searchInput = el('input', 'sc-input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Поиск по фамилии или имени...';

    const classes = [...new Set(rows.map((r) => r.schoolClass).filter(Boolean))].sort();
    const classSelect = el('select', 'sc-input sc-select');
    const allOpt = el('option', '', 'Все классы');
    allOpt.value = '';
    classSelect.append(allOpt);
    classes.forEach((cls) => {
      const opt = el('option', '', cls);
      opt.value = cls;
      classSelect.append(opt);
    });

    const refreshBtn = el('button', 'btn btn--secondary', 'Обновить');
    refreshBtn.type = 'button';
    refreshBtn.addEventListener('click', () => loadData(savedPin));

    const csvBtn = el('button', 'btn btn--primary', 'Скачать Excel (CSV)');
    csvBtn.type = 'button';

    toolbar.append(searchInput, classSelect, refreshBtn, csvBtn);

    const tableWrap = el('div', 'sc-table-wrap');
    const table = el('table', 'sc-table');
    const thead = el('thead');
    const headRow = el('tr');
   ['Дата', 'Фамилия', 'Имя', 'Класс', 'Оценка', 'Безопасность', 'Внимательность', 'Статус'].forEach((h) => {
      headRow.append(el('th', '', h));
    });
    thead.append(headRow);

    const tbody = el('tbody');
    table.append(thead, tbody);
    tableWrap.append(table);

    const fillBody = () => {
      tbody.replaceChildren();
      const q = searchInput.value.trim().toLowerCase();
      const cls = classSelect.value;

      const filtered = rows.filter((r) => {
        const full = `${r.lastName} ${r.firstName}`.toLowerCase();
        const matchQ = !q || full.includes(q);
        const matchCls = !cls || r.schoolClass === cls;
        return matchQ && matchCls;
      });

      csvBtn.onclick = () => exportToCsv(filtered);

      if (!filtered.length) {
        const tr = el('tr');
        const td = el('td', 'sc-table__empty', 'Результатов пока нет.');
        td.colSpan = 8;
        tr.append(td);
        tbody.append(tr);
        return;
      }

      filtered.forEach((r) => {
        const tr = el('tr');
        const gradeNum = Number(r.grade);
        const badgeCls = gradeNum >= 5 ? 'sc-pill--safe' : gradeNum >= 4 ? 'sc-pill--sky' : gradeNum === 3 ? 'sc-pill--warn' : 'sc-pill--danger';

        const gradeTd = el('td');
        gradeTd.append(el('span', `sc-pill tabular-nums ${badgeCls}`, String(r.grade)));

        tr.append(
          el('td', 'tabular-nums', r.date || '—'),
          el('td', 'sc-table__name', r.lastName || '—'),
          el('td', 'sc-table__name', r.firstName || '—'),
          el('td', '', r.schoolClass || '—'),
          gradeTd,
          el('td', 'tabular-nums', `${r.security}/100`),
          el('td', 'tabular-nums', `${r.attention}/100`),
          el('td', '', r.status || '—')
        );
        tbody.append(tr);
      });
    };

    searchInput.addEventListener('input', fillBody);
    classSelect.addEventListener('change', fillBody);
    fillBody();

    boardWrap.append(stats, toolbar, tableWrap);
  };

  const loadData = async (pin) => {
    authError.textContent = '';
    loginBtn.disabled = true;
    loginBtn.textContent = 'Загрузка...';
    try {
      const data = await fetchAllResults(pin);
      savedPin = pin;
      currentRows = data.rows;
      authCard.hidden = true;
      boardWrap.hidden = false;
      renderTable(currentRows);
    } catch (err) {
      authError.textContent = err.message || 'Не удалось загрузить результаты';
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Открыть журнал';
    }
  };

  authCard.addEventListener('submit', (e) => {
    e.preventDefault();
    loadData(pinInput.value.trim());
  });

  section.append(authCard, boardWrap);
  container.append(section);
}
