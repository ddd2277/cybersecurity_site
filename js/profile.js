// js/profile.js
import {
  getStudentProfile,
  saveStudentProfile,
  clearStudentProfile,
  isProfileComplete,
  getLocalAttempts
} from './resultsSync.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderView(container, flashText = '', flashTone = 'safe') {
  container.replaceChildren();
  const profile = getStudentProfile();
  const profileReady = isProfileComplete(profile);
  const attempts = getLocalAttempts();

  const section = el('section', 'sc-page container');

  const head = el('div', 'sc-page__head');
  head.append(
    el('span', 'sc-badge sc-badge--sky', 'Личный профиль'),
    el('h1', 'sc-page__title', 'Карточка ученика'),
    el('p', 'sc-page__lead', 'Заполни имя, фамилию и класс перед тестом — профиль сохранится на этом компьютере, пока ты не нажмёшь «Выйти из профиля».')
  );
  section.append(head);

  const grid = el('div', 'sc-profile-grid');

  // Левая карточка — данные и выход
  const formCard = el('form', 'sc-card sc-profile-form');
  formCard.append(el('h2', 'sc-card__title', profileReady ? 'Активный профиль' : 'Вход в профиль'));

  if (profileReady) {
    const activeInfo = el('div', 'sc-attempt-item');
    activeInfo.style.marginBottom = '16px';
    const infoLeft = el('div');
    infoLeft.append(
      el('div', 'sc-attempt-item__title', `${profile.lastName} ${profile.firstName}`),
      el('div', 'sc-attempt-item__meta', `Класс: ${profile.schoolClass} • Сохранён на этом ПК`)
    );
    activeInfo.append(infoLeft, el('span', 'sc-pill sc-pill--safe', 'Активен'));
    formCard.append(activeInfo);
  }

  const makeField = (id, labelText, placeholder, value) => {
    const wrap = el('div', 'sc-field');
    const label = el('label', 'sc-field__label', labelText);
    label.setAttribute('for', id);
    const input = el('input', 'sc-input');
    input.id = id;
    input.type = 'text';
    input.placeholder = placeholder;
    input.value = value || '';
    input.required = true;
    input.maxLength = 40;
    wrap.append(label, input);
    return { wrap, input };
  };

  const fLast = makeField('prof-last', 'Фамилия', 'Например: Иванов', profile.lastName);
  const fFirst = makeField('prof-first', 'Имя', 'Например: Максим', profile.firstName);
  const fClass = makeField('prof-class', 'Класс', 'Например: 7Б', profile.schoolClass);

  const actions = el('div', 'sc-form-actions');
  const saveBtn = el('button', 'btn btn--primary', profileReady ? 'Обновить данные' : 'Сохранить профиль');
  saveBtn.type = 'submit';

  const goTestLink = el('a', 'btn btn--secondary', 'Перейти к тесту');
  goTestLink.href = '#/test';
  actions.append(saveBtn, goTestLink);

  if (profileReady) {
    const logoutBtn = el('button', 'btn btn--secondary', 'Выйти из профиля');
    logoutBtn.type = 'button';
    logoutBtn.addEventListener('click', () => {
      clearStudentProfile();
      renderView(container, 'Вы вышли из профиля на этом компьютере.', 'danger');
    });
    actions.append(logoutBtn);
  }

  const statusMsg = el('p', flashText ? `sc-form-msg sc-form-msg--${flashTone}` : 'sc-form-msg', flashText);
  statusMsg.setAttribute('aria-live', 'polite');

  formCard.append(fLast.wrap, fFirst.wrap, fClass.wrap, actions, statusMsg);

  formCard.addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = saveStudentProfile({
      firstName: fFirst.input.value,
      lastName: fLast.input.value,
      schoolClass: fClass.input.value
    });
    renderView(
      container,
      `Сохранено: ${saved.lastName} ${saved.firstName}, ${saved.schoolClass} класс. Теперь можно сдавать тест!`,
      'safe'
    );
  });

  // Правая карточка — история оценок ученика
  const historyCard = el('div', 'sc-card');
  historyCard.append(el('h2', 'sc-card__title', 'Мои результаты тестов'));

  if (!profileReady) {
    const warn = el('div', 'sc-callout sc-callout--warn', 'Профиль ещё не заполнен. Укажи фамилию, имя и класс слева, чтобы учитель увидел твою оценку.');
    historyCard.append(warn);
  }

  if (!attempts.length) {
    historyCard.append(el('p', 'sc-muted', 'Ты ещё не завершал финальный тест на этом устройстве.'));
  } else {
    const list = el('div', 'sc-attempt-list');
    attempts.slice(0, 6).forEach((item) => {
      const row = el('div', 'sc-attempt-item');
      const left = el('div');
      left.append(
        el('div', 'sc-attempt-item__title', `Оценка: ${item.grade} (${item.status || 'Тест завершён'})`),
        el('div', 'sc-attempt-item__meta tabular-nums', `${item.date} • ${item.lastName} ${item.firstName} (${item.schoolClass}) • Б: ${item.security}/100 • В: ${item.attention}/100`)
      );
      const badgeCls = item.grade >= 5 ? 'sc-pill--safe' : item.grade >= 4 ? 'sc-pill--sky' : item.grade === 3 ? 'sc-pill--warn' : 'sc-pill--danger';
      row.append(left, el('span', `sc-pill tabular-nums ${badgeCls}`, String(item.grade)));
      list.append(row);
    });
    historyCard.append(list);
  }

  const adminBox = el('div', 'sc-admin-entry');
  const adminLink = el('a', 'sc-link-subtle', 'Вход для администратора / учителя →');
  adminLink.href = '#/admin';
  adminBox.append(adminLink);
  historyCard.append(adminBox);

  grid.append(formCard, historyCard);
  section.append(grid);
  container.append(section);
}

export function renderProfilePage(container) {
  renderView(container);
}
