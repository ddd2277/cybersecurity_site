/**
 * Аутентичный «Защитник Windows» (Безопасность Windows 11).
 *
 * Показывает состояние защиты ПК, учётных записей, брандмауэра и SmartScreen,
 * запускает анимированную «Быструю проверку» и позволяет поместить активные угрозы
 * в карантин (с начислением бонуса реагирования на инциденты).
 */

import { createIcon } from "../../icons.js";
import { createWinIcon } from "../winIcons.js";

export function createDefenderApp({ os }) {
  let scanning = false;
  let scanProgress = 0;
  let lastScanText = "Проверка в этой сессии ещё не запускалась.";
  let scanTimer = null;
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function startQuickScan() {
    if (scanning) return;
    scanning = true;
    scanProgress = 8;
    render();

    clearInterval(scanTimer);
    scanTimer = setInterval(() => {
      scanProgress = Math.min(100, scanProgress + 16);
      if (scanProgress >= 100) {
        clearInterval(scanTimer);
        scanTimer = null;
        scanning = false;
        const threats = os.getActiveThreats();
        lastScanText =
          threats.length > 0
            ? `Найдено угроз: ${threats.length}. Рекомендуется немедленно поместить их в карантин!`
            : `Быстрая проверка завершена в ${os.getGameTime()}: активных угроз не найдено (проверено 14 280 файлов).`;
      }
      render();
    }, 260);
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const threats = os.getActiveThreats();
    const scoreSnap = os.getScoreEngine()?.getSnapshot();
    const accOk = Object.values(scoreSnap?.accounts || {}).every((s) => s === "ok");

    // Левая панель Безопасности Windows
    const side = document.createElement("aside");
    side.className = "def-sidebar";
    const brand = document.createElement("div");
    brand.className = "def-brand";
    brand.append(createWinIcon("defender", { size: 24 }), document.createTextNode("Безопасность Windows"));
    side.appendChild(brand);

    for (const item of [
      { label: "Главная", active: true, icon: "shieldCheck" },
      { label: "Защита от вирусов", active: false, icon: "shieldAlert" },
      { label: "Защита учётных записей", active: false, icon: "user" },
      { label: "Брандмауэр и сеть", active: false, icon: "wifi" },
    ]) {
      const b = document.createElement("div");
      b.className = `def-nav-item ${item.active ? "is-active" : ""}`;
      b.append(createIcon(item.icon, { size: 16 }), document.createTextNode(item.label));
      side.appendChild(b);
    }

    // Основная панель
    const main = document.createElement("div");
    main.className = "def-main";

    const h = document.createElement("h2");
    h.className = "def-title";
    h.textContent = "Краткий обзор безопасности";

    const statusGrid = document.createElement("div");
    statusGrid.className = "def-grid";

    const cards = [
      {
        title: "Защита от вирусов и угроз",
        ok: threats.length === 0,
        desc:
          threats.length > 0
            ? `Обнаружены активные вредоносные процессы (${threats.length})!`
            : "Угроз в памяти не обнаружено.",
      },
      {
        title: "Защита учётных записей",
        ok: accOk,
        desc: accOk
          ? "Discord, Почта и Банк защищены."
          : "Есть скомпрометированные аккаунты — смените пароль в Параметрах.",
        onClick: () => os.openApp("settings", { tab: "accounts" }),
      },
      {
        title: "Брандмауэр и безопасность сети",
        ok: true,
        desc: os.isNetworkOnline()
          ? "Брандмауэр активен. Сеть подключена."
          : "Сеть изолирована — утечка данных заблокирована.",
      },
      {
        title: "Управление приложениями (SmartScreen)",
        ok: true,
        desc: "Фильтр SmartScreen предупреждает о неподписанных файлах.",
      },
    ];

    for (const c of cards) {
      const card = document.createElement("div");
      card.className = `def-card ${c.ok ? "def-card--ok" : "def-card--danger"}`;
      const top = document.createElement("div");
      top.className = "def-card__top";
      top.append(
        createIcon(c.ok ? "checkCircle" : "xOctagon", { size: 18 }),
        document.createTextNode(c.title)
      );
      const d = document.createElement("p");
      d.textContent = c.desc;
      card.append(top, d);
      if (c.onClick) {
        const go = document.createElement("button");
        go.type = "button";
        go.className = "btn btn--secondary btn--sm";
        go.textContent = "Открыть учётные записи";
        go.addEventListener("click", c.onClick);
        card.appendChild(go);
      }
      statusGrid.appendChild(card);
    }

    // Блок сканирования и карантина
    const scanBox = document.createElement("div");
    scanBox.className = "def-scan-box";
    const st = document.createElement("div");
    st.className = "def-scan-box__title";
    st.textContent = "Быстрая проверка Microsoft Defender";
    const sp = document.createElement("p");
    sp.className = "def-scan-box__note";
    sp.textContent = scanning ? `Сканирование памяти и системных папок… ${scanProgress}%` : lastScanText;

    if (scanning) {
      const bar = document.createElement("div");
      bar.className = "def-progress";
      const fill = document.createElement("div");
      fill.className = "def-progress__fill";
      fill.style.width = `${scanProgress}%`;
      bar.appendChild(fill);
      scanBox.append(st, sp, bar);
    } else {
      const row = document.createElement("div");
      row.className = "def-scan-box__actions";

      const scanBtn = document.createElement("button");
      scanBtn.type = "button";
      scanBtn.className = "btn btn--primary btn--sm";
      scanBtn.textContent = "Быстрая проверка";
      scanBtn.addEventListener("click", startQuickScan);
      row.appendChild(scanBtn);

      if (threats.length > 0) {
        const cleanBtn = document.createElement("button");
        cleanBtn.type = "button";
        cleanBtn.className = "btn btn--secondary btn--sm";
        cleanBtn.textContent = `Поместить угрозы в карантин (${threats.length})`;
        cleanBtn.addEventListener("click", () => {
          os.quarantineAllThreats();
          lastScanText = `Все обнаруженные угрозы (${threats.length}) помещены в карантин и удалены.`;
          render();
        });
        row.appendChild(cleanBtn);
      }

      scanBox.append(st, sp, row);
    }

    if (threats.length > 0) {
      const list = document.createElement("ul");
      list.className = "def-threat-list";
      for (const th of threats) {
        const li = document.createElement("li");
        li.textContent = `⚠ ${th.procName} (${th.fileName}) — ${th.desc}`;
        list.appendChild(li);
      }
      scanBox.appendChild(list);
    }

    main.append(h, statusGrid, scanBox);
    rootEl.append(side, main);
  }

  function open() {
    const wm = os.getWindowManager();
    if (!wm) return;
    const existing = wm.getWindow("app-defender");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "def-app";
    render();

    wm.openWindow({
      id: "app-defender",
      appId: "defender",
      winIcon: "defender",
      title: "Безопасность Windows",
      width: 820,
      height: 500,
      minWidth: 480,
      minHeight: 340,
      content: rootEl,
      onClose: () => {
        clearInterval(scanTimer);
        scanTimer = null;
        scanning = false;
        rootEl = null;
      },
    });
  }

  os.subscribeState(() => render());
  os.registerApp("defender", () => open());

  return { open };
}
