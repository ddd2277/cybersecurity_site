/**
 * Движок событий симуляции Windows 11 (всё на данных из data/events.js).
 */

import { SIM_EVENTS } from "../../data/events.js";

/**
 * Создаёт планировщик событий для текущей сессии симуляции.
 * @param {{
 *   score: ReturnType<import("./score.js").createScoreEngine>,
 *   getElapsedSeconds: () => number,
 *   onDispatch: (event: import("../../data/events.js").SimEvent) => void,
 *   onOutcomeToast?: (event: import("../../data/events.js").SimEvent, action: string, outcome: any) => void,
 *   onMalwareSpawn?: (fileId: string, simEvent: any) => void
 * }} deps
 */
export function createEventEngine(deps) {
  const { score, getElapsedSeconds, onDispatch, onOutcomeToast, onMalwareSpawn } = deps;

  /** @type {Set<string>} */
  const triggeredIds = new Set();
  /** @type {Map<string, number>} */
  const triggeredAt = new Map();
  /** @type {Map<string, string>} */
  const resolvedActions = new Map();

  function fireEvent(simEvent) {
    if (triggeredIds.has(simEvent.id)) return;
    triggeredIds.add(simEvent.id);
    triggeredAt.set(simEvent.id, getElapsedSeconds());
    onDispatch(simEvent);
  }

  function tick(elapsedSec) {
    for (const simEvent of SIM_EVENTS) {
      if (triggeredIds.has(simEvent.id)) continue;
      if (typeof simEvent.trigger.time === "number" && elapsedSec >= simEvent.trigger.time) {
        fireEvent(simEvent);
      }
    }
  }

  function resolveEvent(eventId, action, meta = {}) {
    const simEvent = SIM_EVENTS.find((e) => e.id === eventId);
    if (!simEvent) return null;
    if (resolvedActions.has(eventId)) {
      return resolvedActions.get(eventId);
    }

    resolvedActions.set(eventId, action);
    const outcome = simEvent.outcomes?.[action] || {};
    const startedAt = triggeredAt.get(eventId) ?? getElapsedSeconds();
    const timeToDecide = Math.max(1, getElapsedSeconds() - startedAt);

    const correct = simEvent.malicious
      ? action === "reported" || action === "deleted"
      : action === "opened";

    const targetKey = meta.targetId || simEvent.payload?.linkId || simEvent.payload?.fileId || eventId;
    const scanDepth = score.getScanDepth(targetKey);

    score.applyDelta(outcome);
    score.recordAction({
      eventId: simEvent.id,
      eventTitle: simEvent.title,
      action,
      scanDepth,
      correct,
      timeToDecide,
      clues: simEvent.clues || [],
      malicious: simEvent.malicious,
      summary: outcome.feedback || "",
    });

    if (outcome.malwareFileId && typeof onMalwareSpawn === "function") {
      onMalwareSpawn(outcome.malwareFileId, simEvent);
    }

    if (typeof onOutcomeToast === "function" && outcome.feedback) {
      onOutcomeToast(simEvent, action, outcome);
    }

    const chainKey = `${eventId}:${action}`;
    for (const candidate of SIM_EVENTS) {
      if (triggeredIds.has(candidate.id)) continue;
      if (candidate.id === outcome.spawn || candidate.trigger.after === chainKey) {
        setTimeout(() => fireEvent(candidate), 1800);
      }
    }

    return outcome;
  }

  return {
    tick,
    resolveEvent,
    isResolved: (eventId) => resolvedActions.has(eventId),
    getResolution: (eventId) => resolvedActions.get(eventId) || null,
    getTriggeredEvents: () => SIM_EVENTS.filter((e) => triggeredIds.has(e.id)),
  };
}
