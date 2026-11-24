/**
 * Аутентичные «Параметры» Windows 11 (Settings).
 *
 * Разделы 1-в-1:
 * - «Система» — включение/выключение показа расширений имён файлов (.pdf.exe!), звук уведомлений;
 * - «Сеть и Интернет» — тумблер Wi-Fi / режим изоляции ПК (останавливает утечку данных вируса);
 * - «Персонализация» — переключение официальных обоев Windows 11 (Тёмный Bloom / Светлый Bloom);
 * - «Учётные записи» — смена паролей и включение 2FA для Discord, Почты и Банка (восстановление после взлома!).
 */

import { createIcon } from "../../icons.js";

export function createSettingsApp({ os }) {
  let activeTab = "system"; // "system" | "network" | "personalize" | "accounts"
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function createToggleRow(title, desc, checked, onChange) {
    const row = document.createElement("div");
    row.className = "set-card";

    const info = document.createElement("div");
    info.className = "set-card__info";
    const tEl = document.createElement("strong");
    tEl.textContent = title;
    const dEl = document.createElement("span");
    dEl.textContent = desc;
    info.append(tEl, dEl);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = `win-toggle ${checked ? "is-on" : ""}`;
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-checked", String(checked));
    toggle.setAttribute("aria-label", title);
    const knob = document.createElement("span");
    knob.className = "win-toggle__knob";
    toggle.appendChild(knob);

    toggle.addEventListener("click", () => onChange(!checked));

    row.append(info, toggle);
    return row;
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const sidebar = document.createElement("aside");
    sidebar.className = "set-sidebar";

    const userCard = document.createElement("div");
    userCard.className = "set-user";
    const av = document.createElement("span");
    av.className = "set-user__av";
    av.textContent = (os.getPlayerName() || "У")[0].toUpperCase();
    const uMeta = document.createElement("div");
    const uName = document.createElement("strong");
    uName.textContent = os.getPlayerName() || "Ученик SafeCheck";
    const uMail = document.createElement("span");
    uMail.textContent = "student@school-edu.org";
    uMeta.append(uName, uMail);
    userCard.append(av, uMeta);
    sidebar.appendChild(userCard);

    const tabs = [
      { id: "system", label: "Система", icon: "monitor" },
      { id: "network", label: "Сеть и Интернет", icon: "wifi" },
      { id: "personalize", label: "Персонализация", icon: "sparkles" },
      { id: "accounts", label: "Учётные записи", icon: "user" },
    ];

    for (const tab of tabs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `set-nav-btn ${activeTab === tab.id ? "is-active" : ""}`;
      btn.append(createIcon(tab.icon, { size: 16 }), document.createTextNode(tab.label));
      btn.addEventListener("click", () => {
        activeTab = tab.id;
        render();
      });
      sidebar.appendChild(btn);
    }

    const main = document.createElement("div");
    main.className = "set-main";

    if (activeTab === "system") {
      const h = document.createElement("h2");
      h.className = "set-title";
      h.textContent = "Система";

      main.append(
        h,
        createToggleRow(
          "Показывать расширения имён файлов",
          "Рекомендуется включить: так Windows сразу покажет скрытое «.exe» в файлах вроде Расписание.pdf.exe.",
          os.getShowExtensions(),
          (next) => os.setShowExtensions(next)
        ),
        createToggleRow(
          "Звук уведомлений Windows",
          "Короткий мягкий сигнал при входящих сообщениях в Discord, Telegram и Почте.",
          os.getSoundEnabled(),
          (next) => os.setSoundEnabled(next)
        )
      );
    } else if (activeTab === "network") {
      const h = document.createElement("h2");
      h.className = "set-title";
      h.textContent = "Сеть и Интернет";

      const online = os.isNetworkOnline();
      const statusBox = document.createElement("div");
      statusBox.className = `set-banner ${online ? "set-banner--ok" : "set-banner--warn"}`;
      statusBox.append(
        createIcon(online ? "wifi" : "wifiOff", { size: 20 }),
        document.createTextNode(
          online
            ? "Wi-Fi SafeCheck_Home — подключено к интернету."
            : "Сеть отключена (режим изоляции): вирусы не могут отправлять ваши данные наружу."
        )
      );

      main.append(
        h,
        statusBox,
        createToggleRow(
          "Подключение Wi-Fi",
          "Отключите сеть, если подозреваете, что на ПК запустился стилер или троян — это остановит утечку данных.",
          online,
          (next) => os.setNetworkOnline(next)
        )
      );
    } else if (activeTab === "personalize") {
      const h = document.createElement("h2");
      h.className = "set-title";
      h.textContent = "Персонализация · Обои Windows 11";

      const currentWp = os.getWallpaper();
      const wpGrid = document.createElement("div");
      wpGrid.className = "set-wp-grid";

      for (const wp of [
        { id: "bloom-dark", label: "Windows 11 Bloom (Тёмные)", img: "assets/img/win11-bloom.webp" },
        { id: "bloom-light", label: "Windows 11 Bloom (Светлые)", img: "assets/img/win11-bloom-light.webp" },
      ]) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `set-wp-card ${currentWp === wp.id ? "is-active" : ""}`;
        const img = document.createElement("img");
        img.src = wp.img;
        img.alt = wp.label;
        const lbl = document.createElement("span");
        lbl.textContent = wp.label;
        card.append(img, lbl);
        card.addEventListener("click", () => os.setWallpaper(wp.id));
        wpGrid.appendChild(card);
      }

      main.append(h, wpGrid);
    } else if (activeTab === "accounts") {
      const h = document.createElement("h2");
      h.className = "set-title";
      h.textContent = "Учётные записи и защита (2FA)";

      const lead = document.createElement("p");
      lead.className = "set-lead";
      lead.textContent =
        "Если один из аккаунтов попал под угрозу или взломан, смените пароль и включите двухфакторную аутентификацию (2FA), чтобы восстановить защиту.";

      const snap = os.getScoreEngine()?.getSnapshot();
      const prot = os.getAccountProtection();

      const list = document.createElement("div");
      list.className = "set-acc-list";

      for (const acc of [
        { id: "discord", label: "Discord" },
        { id: "mail", label: "Почта (student@school-edu.org)" },
        { id: "bank", label: "Банк Онлайн" },
      ]) {
        const status = snap?.accounts?.[acc.id] || "ok";
        const pState = prot[acc.id] || { passwordChanged: false, twoFA: false };

        const card = document.createElement("div");
        card.className = "set-acc-card";

        const head = document.createElement("div");
        head.className = "set-acc-card__head";
        const nameEl = document.createElement("strong");
        nameEl.textContent = acc.label;
        const pill = document.createElement("span");
        pill.className = `badge ${status === "ok" ? "badge--safe" : status === "risk" ? "badge--warn" : "badge--danger"}`;
        pill.textContent =
          status === "ok" ? "Защищён" : status === "risk" ? "Под угрозой" : "Взломан!";
        head.append(nameEl, pill);

        const btns = document.createElement("div");
        btns.className = "set-acc-card__actions";

        const pwdBtn = document.createElement("button");
        pwdBtn.type = "button";
        pwdBtn.className = "btn btn--secondary btn--sm";
        pwdBtn.textContent = pState.passwordChanged ? "Пароль обновлён ✓" : "Сменить пароль";
        pwdBtn.disabled = pState.passwordChanged && status === "ok";
        pwdBtn.addEventListener("click", () => os.secureAccount(acc.id, "password"));

        const tfaBtn = document.createElement("button");
        tfaBtn.type = "button";
        tfaBtn.className = "btn btn--primary btn--sm";
        tfaBtn.textContent = pState.twoFA ? "2FA включена ✓" : "Включить 2FA";
        tfaBtn.disabled = pState.twoFA;
        tfaBtn.addEventListener("click", () => os.secureAccount(acc.id, "twoFA"));

        btns.append(pwdBtn, tfaBtn);
        card.append(head, btns);
        list.appendChild(card);
      }

      main.append(h, lead, list);
    }

    rootEl.append(sidebar, main);
  }

  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;
    if (payload?.tab) activeTab = payload.tab;

    const existing = wm.getWindow("app-settings");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "set-app";
    render();

    wm.openWindow({
      id: "app-settings",
      appId: "settings",
      winIcon: "settings",
      title: "Параметры",
      width: 820,
      height: 500,
      minWidth: 480,
      minHeight: 340,
      content: rootEl,
      onClose: () => {
        rootEl = null;
      },
    });
  }

  os.subscribeState(() => render());
  os.registerApp("settings", (_api, payload) => open(payload));

  return { open };
}
