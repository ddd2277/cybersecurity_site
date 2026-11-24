/**
 * Аутентичный «Диспетчер задач» Windows 11.
 *
 * Вкладки:
 * - «Процессы» (ЦП, Память, Сеть, Издатель + кнопка «Снять задачу» для завершения вредоносных процессов);
 * - «Производительность» (живые SVG-графики ЦП, памяти и сети);
 * - «Сеть» (таблица исходящих соединений с подсветкой подозрительных C2-адресов).
 */

import { createIcon } from "../../icons.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const BASE_PROCESSES = [
  { name: "Проводник (explorer.exe)", cpu: 2, memMb: 94, netMbps: 0.0, publisher: "Microsoft Windows", system: true },
  { name: "Microsoft Edge", cpu: 5, memMb: 342, netMbps: 0.8, publisher: "Microsoft Corporation", system: false },
  { name: "Discord", cpu: 3, memMb: 268, netMbps: 0.4, publisher: "Discord Inc.", system: false },
  { name: "Telegram Desktop", cpu: 1, memMb: 124, netMbps: 0.2, publisher: "Telegram FZ-LLC", system: false },
  { name: "Антивирус Microsoft Defender", cpu: 2, memMb: 186, netMbps: 0.1, publisher: "Microsoft Windows", system: true },
  { name: "SafeCheck Сканер", cpu: 1, memMb: 82, netMbps: 0.0, publisher: "SafeCheck Academy", system: false },
  { name: "Системные прерывания", cpu: 1, memMb: 12, netMbps: 0.0, publisher: "Microsoft Windows", system: true },
];

export function createTaskManagerApp({ os }) {
  let activeTab = "processes"; // "processes" | "perf" | "network"
  let selectedProcName = null;
  let cpuHistory = [12, 14, 13, 15, 14, 16, 15, 14, 15, 13];
  let liveTimer = null;
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function buildSparkline(values, color) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 240 72");
    svg.setAttribute("class", "tm-chart");
    svg.setAttribute("aria-hidden", "true");

    // Сетка
    for (const y of [18, 36, 54]) {
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", "0");
      line.setAttribute("y1", String(y));
      line.setAttribute("x2", "240");
      line.setAttribute("y2", String(y));
      line.setAttribute("stroke", "currentColor");
      line.setAttribute("stroke-opacity", "0.14");
      svg.appendChild(line);
    }

    const pts = values.map((v, i) => {
      const x = Math.round((i / Math.max(1, values.length - 1)) * 240);
      const y = Math.round(68 - (Math.min(100, Math.max(0, v)) / 100) * 60);
      return `${x},${y}`;
    });

    const area = document.createElementNS(SVG_NS, "polygon");
    area.setAttribute("points", `0,72 ${pts.join(" ")} 240,72`);
    area.setAttribute("fill", color);
    area.setAttribute("fill-opacity", "0.16");

    const poly = document.createElementNS(SVG_NS, "polyline");
    poly.setAttribute("points", pts.join(" "));
    poly.setAttribute("fill", "none");
    poly.setAttribute("stroke", color);
    poly.setAttribute("stroke-width", "2.2");
    poly.setAttribute("stroke-linejoin", "round");

    svg.append(area, poly);
    return svg;
  }

  function getAllProcesses() {
    const threats = os.getActiveThreats();
    const online = os.isNetworkOnline();

    const maliciousRows = threats.map((th) => ({
      name: th.procName,
      cpu: th.cpu,
      memMb: th.memMb,
      netMbps: online ? th.netMbps : 0.0,
      publisher: "Неизвестный издатель ⚠",
      malicious: true,
      remoteIp: th.remoteIp,
      desc: th.desc,
    }));

    return [...maliciousRows, ...BASE_PROCESSES];
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const procs = getAllProcesses();
    const threats = os.getActiveThreats();
    const online = os.isNetworkOnline();
    const totalCpu = Math.min(99, procs.reduce((s, p) => s + p.cpu, 0));
    const totalNet = online ? procs.reduce((s, p) => s + p.netMbps, 0) : 0;

    // Левая навигация Windows 11 Task Manager
    const nav = document.createElement("aside");
    nav.className = "tm-nav";

    for (const tab of [
      { id: "processes", label: "Процессы", icon: "activity" },
      { id: "perf", label: "Производительность", icon: "monitor" },
      { id: "network", label: "Сеть", icon: "wifi" },
    ]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tm-nav__btn ${activeTab === tab.id ? "is-active" : ""}`;
      btn.append(createIcon(tab.icon, { size: 16 }), document.createTextNode(tab.label));
      btn.addEventListener("click", () => {
        activeTab = tab.id;
        render();
      });
      nav.appendChild(btn);
    }

    const main = document.createElement("div");
    main.className = "tm-main";

    if (activeTab === "processes") {
      const top = document.createElement("div");
      top.className = "tm-topbar";
      const h = document.createElement("h2");
      h.className = "tm-title";
      h.textContent = `Процессы (${procs.length})`;

      const killBtn = document.createElement("button");
      killBtn.type = "button";
      killBtn.className = "btn btn--secondary btn--sm";
      const selProc = procs.find((p) => p.name === selectedProcName);
      killBtn.disabled = !selProc;
      killBtn.textContent = "Снять задачу";
      killBtn.addEventListener("click", () => {
        if (!selProc) return;
        if (selProc.malicious) {
          os.terminateThreat(selProc.name);
          selectedProcName = null;
          render();
        } else if (selProc.system) {
          os.notify({
            app: "Диспетчер задач",
            title: "Системный процесс защищён",
            message: `«${selProc.name}» нужен для работы Windows 11 и безопасен.`,
            winIcon: "taskmgr",
          });
        } else {
          os.notify({
            app: "Диспетчер задач",
            title: "Обычное приложение",
            message: `«${selProc.name}» имеет проверенную подпись (${selProc.publisher}).`,
            winIcon: "taskmgr",
          });
        }
      });

      top.append(h, killBtn);

      const wrap = document.createElement("div");
      wrap.className = "tm-table-wrap";
      const table = document.createElement("table");
      table.className = "tm-table";

      const thead = document.createElement("thead");
      const trh = document.createElement("tr");
      for (const col of ["Имя процесса", "ЦП", "Память", "Сеть", "Издатель"]) {
        const th = document.createElement("th");
        th.textContent = col;
        trh.appendChild(th);
      }
      thead.appendChild(trh);

      const tbody = document.createElement("tbody");
      for (const p of procs) {
        const tr = document.createElement("tr");
        tr.className = `tm-row ${selectedProcName === p.name ? "is-selected" : ""} ${p.malicious ? "is-danger" : ""}`;
        tr.tabIndex = 0;

        const c1 = document.createElement("td");
        c1.textContent = p.name;
        const c2 = document.createElement("td");
        c2.className = "tabular-nums";
        c2.textContent = `${p.cpu}%`;
        const c3 = document.createElement("td");
        c3.className = "tabular-nums";
        c3.textContent = `${p.memMb} МБ`;
        const c4 = document.createElement("td");
        c4.className = "tabular-nums";
        c4.textContent = `${p.netMbps.toFixed(1)} Мбит/с`;
        const c5 = document.createElement("td");
        c5.textContent = p.publisher;

        tr.append(c1, c2, c3, c4, c5);
        tr.addEventListener("click", () => {
          selectedProcName = p.name;
          render();
        });
        tbody.appendChild(tr);
      }

      table.append(thead, tbody);
      wrap.appendChild(table);
      main.append(top, wrap);
    } else if (activeTab === "perf") {
      const h = document.createElement("h2");
      h.className = "tm-title";
      h.textContent = "Производительность системы";

      const grid = document.createElement("div");
      grid.className = "tm-perf-grid";

      const cpuCard = document.createElement("div");
      cpuCard.className = "tm-perf-card";
      cpuCard.innerHTML = "";
      const cHead = document.createElement("div");
      cHead.className = "tm-perf-card__head";
      const cLbl = document.createElement("strong");
      cLbl.textContent = "ЦП (Процессор)";
      const cVal = document.createElement("span");
      cVal.className = "tabular-nums";
      cVal.textContent = `${totalCpu}%`;
      cHead.append(cLbl, cVal);
      cpuCard.append(cHead, buildSparkline(cpuHistory, threats.length > 0 ? "#EF4444" : "#3B82F6"));

      const netCard = document.createElement("div");
      netCard.className = "tm-perf-card";
      const nHead = document.createElement("div");
      nHead.className = "tm-perf-card__head";
      const nLbl = document.createElement("strong");
      nLbl.textContent = online ? "Wi-Fi (Сеть)" : "Wi-Fi (Отключено)";
      const nVal = document.createElement("span");
      nVal.className = "tabular-nums";
      nVal.textContent = `${totalNet.toFixed(1)} Мбит/с`;
      nHead.append(nLbl, nVal);
      netCard.append(
        nHead,
        buildSparkline(
          online ? cpuHistory.map((v) => Math.min(95, threats.length > 0 ? v + 22 : Math.round(v * 0.4))) : [0, 0, 0, 0, 0, 0],
          threats.length > 0 && online ? "#F59E0B" : "#10B981"
        )
      );

      grid.append(cpuCard, netCard);
      main.append(h, grid);
    } else {
      const h = document.createElement("h2");
      h.className = "tm-title";
      h.textContent = online ? "Исходящие сетевые соединения" : "Сеть отключена (режим изоляции)";

      const wrap = document.createElement("div");
      wrap.className = "tm-table-wrap";
      const table = document.createElement("table");
      table.className = "tm-table";

      const thead = document.createElement("thead");
      const trh = document.createElement("tr");
      for (const col of ["Процесс", "Удалённый адрес", "Статус"]) {
        const th = document.createElement("th");
        th.textContent = col;
        trh.appendChild(th);
      }
      thead.appendChild(trh);

      const tbody = document.createElement("tbody");
      const connections = [
        ...threats.map((th) => ({
          proc: th.procName,
          remote: th.remoteIp,
          status: online ? "⚠ Передача данных наружу!" : "Заблокировано (сеть выкл.)",
          danger: online,
        })),
        { proc: "Discord", remote: "gateway.discord.gg:443", status: online ? "TLS 1.3 · Безопасно" : "Нет сети", danger: false },
        { proc: "Telegram Desktop", remote: "149.154.167.91:443", status: online ? "MTProto · Безопасно" : "Нет сети", danger: false },
        { proc: "Microsoft Edge", remote: "docs.safecheck-edu.org:443", status: online ? "HTTPS · Безопасно" : "Нет сети", danger: false },
      ];

      for (const c of connections) {
        const tr = document.createElement("tr");
        if (c.danger) tr.className = "tm-row is-danger";
        const td1 = document.createElement("td");
        td1.textContent = c.proc;
        const td2 = document.createElement("td");
        td2.setAttribute("translate", "no");
        td2.textContent = c.remote;
        const td3 = document.createElement("td");
        td3.textContent = c.status;
        tr.append(td1, td2, td3);
        tbody.appendChild(tr);
      }

      table.append(thead, tbody);
      wrap.appendChild(table);
      main.append(h, wrap);
    }

    rootEl.append(nav, main);
  }

  function open() {
    const wm = os.getWindowManager();
    if (!wm) return;
    const existing = wm.getWindow("app-taskmgr");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "tm-app";
    render();

    clearInterval(liveTimer);
    liveTimer = setInterval(() => {
      if (!rootEl) return;
      const threats = os.getActiveThreats();
      const base = threats.length > 0 ? 44 + threats.length * 14 : 14;
      const next = Math.max(4, Math.min(96, base + Math.round((Math.random() - 0.5) * 8)));
      cpuHistory = [...cpuHistory.slice(1), next];
      if (activeTab === "perf") render();
    }, 1500);

    wm.openWindow({
      id: "app-taskmgr",
      appId: "taskmgr",
      winIcon: "taskmgr",
      title: "Диспетчер задач",
      width: 780,
      height: 480,
      minWidth: 480,
      minHeight: 340,
      content: rootEl,
      onClose: () => {
        clearInterval(liveTimer);
        liveTimer = null;
        rootEl = null;
      },
    });
  }

  os.subscribeState(() => render());
  os.registerApp("taskmgr", () => open());

  return { open };
}
