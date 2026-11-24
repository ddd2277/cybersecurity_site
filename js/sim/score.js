/**
 * Модуль подсчёта рейтингов и журнала решений игрока в симуляции Windows 11.
 * Управляет:
 * - Безопасностью ПК (0–100)
 * - Статусом аккаунтов (Discord, Почта, Банк: ok / risk / compromised)
 * - Балансом осторожности (0–100%, штрафует за блокировку легитимных событий и лишние пустые проверки)
 * - Бонусом реагирования на инциденты (изоляция сети, снятие процесса, карантин, смена пароля + 2FA)
 * - Общим счётом и журналом действий PlayerAction[]
 */

/**
 * Создаёт менеджер рейтингов для одной игровой сессии.
 * @param {(hudPatch: { security: number, balance: number, accounts: Record<string, string> }) => void} onHudChange
 */
export function createScoreEngine(onHudChange) {
  let security = 100;
  let balance = 100;
  let score = 0;
  let incidentBonus = 0;
  let totalScans = 0;
  let redundantScans = 0;

  /** @type {{ discord: "ok"|"risk"|"compromised", mail: "ok"|"risk"|"compromised", bank: "ok"|"risk"|"compromised" }} */
  const accounts = {
    discord: "ok",
    mail: "ok",
    bank: "ok",
  };

  /** @type {Array<import("../../data/events.js").PlayerAction>} */
  const log = [];

  /** @type {Array<{ id: string, title: string, bonus: number }>} */
  const incidentActions = [];
  const awardedIncidentKeys = new Set();

  /** @type {Map<string, "none"|"quick"|"reputation"|"permissions"|"sandbox">} */
  const scanDepthByTarget = new Map();

  const DEPTH_RANK = {
    none: 0,
    quick: 1,
    reputation: 2,
    permissions: 3,
    sandbox: 4,
  };

  function syncHud() {
    if (typeof onHudChange === "function") {
      onHudChange({
        security,
        balance,
        accounts: { ...accounts },
      });
    }
  }

  function applyDelta(delta = {}) {
    if (typeof delta.security === "number") {
      security = Math.max(0, Math.min(100, Math.round(security + delta.security)));
    }
    if (typeof delta.balance === "number") {
      balance = Math.max(0, Math.min(100, Math.round(balance + delta.balance)));
    }
    if (typeof delta.score === "number") {
      score = Math.max(0, Math.round(score + delta.score));
    }
    if (delta.account && delta.account.name in accounts) {
      accounts[delta.account.name] = delta.account.status;
    }
    syncHud();
  }

  /**
   * Начисляет бонус за правильное реагирование на инцидент (один раз на каждый ключ).
   */
  function recordIncidentResponse(key, title, { securityDelta = 8, bonusScore = 15 } = {}) {
    if (awardedIncidentKeys.has(key)) return false;
    awardedIncidentKeys.add(key);
    incidentBonus += bonusScore;
    incidentActions.push({ id: key, title, bonus: bonusScore });
    applyDelta({ security: securityDelta, score: bonusScore });
    return true;
  }

  function recordScan(targetId, depth, isObviouslyBenign = false) {
    totalScans += 1;
    const prev = scanDepthByTarget.get(targetId) || "none";
    if (DEPTH_RANK[depth] > DEPTH_RANK[prev]) {
      scanDepthByTarget.set(targetId, depth);
    }

    if (isObviouslyBenign && (depth === "reputation" || depth === "sandbox")) {
      redundantScans += 1;
      applyDelta({ balance: -8 });
    } else if (totalScans > 14) {
      applyDelta({ balance: -3 });
    }
  }

  function getScanDepth(targetId) {
    return scanDepthByTarget.get(targetId) || "none";
  }

  function recordAction(entry) {
    log.push(entry);
  }

  /**
   * Вычисляет итоговый процентный рейтинг сессии (0–100).
   */
  function computeFinalRating() {
    const accOkCount = Object.values(accounts).filter((s) => s === "ok").length;
    const accPct = Math.round((accOkCount / 3) * 100);
    const decisionCorrect = log.filter((x) => x.correct).length;
    const decisionPct = log.length > 0 ? Math.round((decisionCorrect / log.length) * 100) : 70;
    const raw = Math.round(
      security * 0.4 + accPct * 0.25 + balance * 0.15 + decisionPct * 0.2 + Math.min(10, incidentBonus / 4)
    );
    return Math.max(0, Math.min(100, raw));
  }

  function getSnapshot() {
    return {
      security,
      balance,
      score,
      incidentBonus,
      incidentActions: [...incidentActions],
      accounts: { ...accounts },
      totalScans,
      redundantScans,
      finalRating: computeFinalRating(),
      log: [...log],
    };
  }

  syncHud();

  return {
    applyDelta,
    recordIncidentResponse,
    recordScan,
    getScanDepth,
    recordAction,
    getSnapshot,
  };
}
