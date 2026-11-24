/**
 * Модуль локального хранения данных SafeCheck Academy.
 * Вся работа с localStorage идёт строго через этот файл под единым ключом "safecheck".
 * Устойчив к пустому, повреждённому или заблокированному хранилищу.
 */

export const STORAGE_KEY = "safecheck";

/**
 * Состояние нового пользователя по умолчанию.
 * Урок 1 доступен сразу, остальные открываются по порядку.
 */
export const DEFAULT_STATE = Object.freeze({
  onboardingCompleted: false,
  playerName: "",
  lessons: Object.freeze({
    "1": "available",
  }),
  xp: 0,
  badges: Object.freeze([]),
  testResults: Object.freeze([]),
  settings: Object.freeze({
    theme: "light",
    sound: true,
  }),
});

/** Резервное состояние в памяти, если localStorage недоступен (например, строгий приватный режим). */
let memoryFallback = null;

/**
 * Создаёт глубокую изменяемую копию значения по умолчанию.
 */
function cloneDefaults() {
  return {
    onboardingCompleted: DEFAULT_STATE.onboardingCompleted,
    playerName: DEFAULT_STATE.playerName,
    lessons: { ...DEFAULT_STATE.lessons },
    xp: DEFAULT_STATE.xp,
    badges: [],
    testResults: [],
    settings: { ...DEFAULT_STATE.settings },
  };
}

/**
 * Проверяет, что значение — обычный объект (не null и не массив).
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Приводит произвольный объект из хранилища к корректной схеме,
 * защищая приложение от битых типов и отсутствующих полей.
 * @param {unknown} raw
 */
function sanitizeState(raw) {
  const base = cloneDefaults();
  if (!isPlainObject(raw)) {
    return base;
  }

  if (typeof raw.onboardingCompleted === "boolean") {
    base.onboardingCompleted = raw.onboardingCompleted;
  }

  if (typeof raw.playerName === "string") {
    base.playerName = raw.playerName.slice(0, 80);
  }

  if (isPlainObject(raw.lessons)) {
    const cleanLessons = { "1": "available" };
    const allowedStatuses = new Set(["locked", "available", "done"]);
    for (const [key, status] of Object.entries(raw.lessons)) {
      if (/^[1-9]\d*$/.test(key) && typeof status === "string" && allowedStatuses.has(status)) {
        cleanLessons[key] = status;
      }
    }
    base.lessons = cleanLessons;
  }

  if (typeof raw.xp === "number" && Number.isFinite(raw.xp) && raw.xp >= 0) {
    base.xp = Math.floor(raw.xp);
  }

  if (Array.isArray(raw.badges)) {
    base.badges = raw.badges.filter((item) => typeof item === "string");
  }

  if (Array.isArray(raw.testResults)) {
    base.testResults = raw.testResults
      .filter((entry) => isPlainObject(entry))
      .map((entry) => ({
        date: typeof entry.date === "string" ? entry.date : "",
        security:
          typeof entry.security === "number" && Number.isFinite(entry.security)
            ? Math.max(0, Math.min(100, Math.round(entry.security)))
            : 0,
        score:
          typeof entry.score === "number" && Number.isFinite(entry.score)
            ? Math.max(0, Math.round(entry.score))
            : 0,
        log: Array.isArray(entry.log) ? entry.log : [],
      }));
  }

  if (isPlainObject(raw.settings)) {
    if (raw.settings.theme === "light" || raw.settings.theme === "dark") {
      base.settings.theme = raw.settings.theme;
    }
    if (typeof raw.settings.sound === "boolean") {
      base.settings.sound = raw.settings.sound;
    }
  }

  return base;
}

/**
 * Безопасно читает строку из localStorage.
 * @returns {string | null}
 */
function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryFallback;
  }
}

/**
 * Безопасно записывает строку в localStorage.
 * @param {string} serialized
 */
function writeRaw(serialized) {
  memoryFallback = serialized;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Если хранилище переполнено или запрещено политикой браузера,
    // данные сохраняются в памяти текущей вкладки без падения интерфейса.
  }
}

/**
 * Загружает текущее состояние пользователя.
 * Никогда не выбрасывает исключение — при ошибке возвращает безопасные значения по умолчанию.
 */
export function load() {
  const rawString = readRaw();
  if (!rawString) {
    return cloneDefaults();
  }

  try {
    const parsed = JSON.parse(rawString);
    return sanitizeState(parsed);
  } catch {
    return cloneDefaults();
  }
}

/**
 * Сохраняет частичное обновление состояния (поверх текущих данных).
 * Вложенные объекты `settings` и `lessons` аккуратно объединяются.
 * @param {Record<string, unknown>} patch
 */
export function save(patch) {
  const current = load();
  if (!isPlainObject(patch)) {
    return current;
  }

  const merged = {
    ...current,
    ...patch,
    lessons: isPlainObject(patch.lessons)
      ? { ...current.lessons, ...patch.lessons }
      : current.lessons,
    settings: isPlainObject(patch.settings)
      ? { ...current.settings, ...patch.settings }
      : current.settings,
  };

  const next = sanitizeState(merged);
  writeRaw(JSON.stringify(next));
  return next;
}

/**
 * Полностью сбрасывает прогресс пользователя к начальному состоянию.
 */
export function reset() {
  const fresh = cloneDefaults();
  memoryFallback = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Игнорируем ошибку недоступности хранилища.
  }
  return fresh;
}
