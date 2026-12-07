/**
 * Реалистичный клиент Discord для симуляции Windows 11.
 * Поддерживает панель серверов, текстовые и голосовые каналы, ЛС,
 * управление микрофоном/звуком, реакцию на события и сюжетный режим.
 */

import { SIM_FILES, SIM_LINKS } from "../../../data/files.js";
import { getSimUI } from "../../../data/sim-ui.js";
import { createIcon as icon } from "../../icons.js";

export function createDiscordApp({ os, events }) {
  os.registerApp("discord", (_api, payload) => openDiscord(os, payload || {}));
  return {
    open: (payload) => openDiscord(os, payload || {}),
    handleEvent: () => {},
    pushStoryMessage: () => {},
    resolveStoryMessage: () => {},
    getUnreadCount: () => 0,
  };
}

export function openDiscord(os, params = {}) {
  const ui = getSimUI();
  const wm = os.getWindowManager();
  if (!wm) return null;

  const existing = wm.getWindow("app-discord");
  if (existing) {
    wm.restoreWindow(existing.id);
    if (params.channelId && existing._selectChannel) {
      existing._selectChannel(params.channelId);
    }
    return existing;
  }

  let activeServer = "server-main"; // "dm" | "server-main"
  let activeChannelId = params.channelId || "ch-general";
  let voiceChannelId = null;
  let muted = false;
  let deafened = false;
  let searchDmQuery = "";

  const rootEl = document.createElement("div");
  rootEl.className = "dc-window-root";
  rootEl.style.height = "100%";
  rootEl.style.display = "flex";
  rootEl.style.flexDirection = "column";

  const win = wm.openWindow({
    id: "app-discord",
    winIcon: "discord",
    appId: "discord",
    title: ui.discord.windowTitle,
    icon: "discord",
    width: 960,
    height: 600,
    minWidth: 700,
    minHeight: 440,
    content: rootEl,
  });

  if (!win) return null;
  win.bodyEl = rootEl;

  renderDiscord(rootEl);

  win._selectChannel = (channelId) => {
    activeChannelId = channelId;
    const ch = os.state.discordChannels?.find((c) => c.id === channelId);
    if (ch) {
      ch.unread = 0;
      activeServer = ch.kind === "dm" ? "dm" : "server-main";
    }
    renderDiscord(rootEl);
  };

  const unsubscribe = typeof os.subscribe === "function" ? os.subscribe(() => renderDiscord(rootEl)) : null;
  const prevOnClose = win.onClose;
  win.onClose = () => {
    if (typeof unsubscribe === "function") unsubscribe();
    if (typeof prevOnClose === "function") prevOnClose();
  };

  function renderDiscord(body) {
    if (!body) return;
    const channels = os.state.discordChannels || [];
    const current = channels.find((c) => c.id === activeChannelId) || channels[0];
    if (current) current.unread = 0;

    const isDmMode = activeServer === "dm" || (current && current.kind === "dm");
    const totalDmUnread = channels
      .filter((c) => c.kind === "dm")
      .reduce((acc, c) => acc + (c.unread || 0), 0);

    body.innerHTML = "";
    const root = document.createElement("div");
    root.className = "dc-app";
    root.style.flex = "1";
    root.style.minHeight = "0";

    // 1. Крайняя левая панель серверов (Guild Rail)
    const rail = document.createElement("aside");
    rail.className = "dc-rail";
    rail.setAttribute("aria-label", "Серверы Discord");

    const dmBtn = document.createElement("button");
    dmBtn.type = "button";
    dmBtn.className = `dc-rail__item dc-rail__item--dm${isDmMode ? " is-active" : ""}`;
    dmBtn.title = "Личные сообщения";
    dmBtn.innerHTML = `${icon("discord", 22)}${
      totalDmUnread > 0 ? `<span class="dc-rail__badge">${totalDmUnread}</span>` : ""
    }`;
    dmBtn.addEventListener("click", () => {
      activeServer = "dm";
      const firstDm = channels.find((c) => c.kind === "dm");
      if (firstDm) activeChannelId = firstDm.id;
      renderDiscord(body);
    });
    rail.appendChild(dmBtn);

    const railSep = document.createElement("div");
    railSep.className = "dc-rail__sep";
    rail.appendChild(railSep);

    const srvBtn = document.createElement("button");
    srvBtn.type = "button";
    srvBtn.className = `dc-rail__item${!isDmMode ? " is-active" : ""}`;
    srvBtn.title = ui.discord.serverName;
    srvBtn.textContent = "SC";
    srvBtn.addEventListener("click", () => {
      activeServer = "server-main";
      const firstCh = channels.find((c) => c.kind !== "dm");
      if (firstCh) activeChannelId = firstCh.id;
      renderDiscord(body);
    });
    rail.appendChild(srvBtn);

    const addSrvBtn = document.createElement("button");
    addSrvBtn.type = "button";
    addSrvBtn.className = "dc-rail__item dc-rail__item--util";
    addSrvBtn.title = "Добавить сервер";
    addSrvBtn.textContent = "+";
    addSrvBtn.addEventListener("click", () => {
      os.pushToast({
        title: "Discord",
        body: "В учебной сессии доступен сервер SafeCheck Club и личные сообщения.",
      });
    });
    rail.appendChild(addSrvBtn);

    root.appendChild(rail);

    // 2. Панель каналов / списка ЛС
    const sidebar = document.createElement("aside");
    sidebar.className = "dc-sidebar";

    const srvHeader = document.createElement("div");
    srvHeader.className = "dc-server-header";
    if (isDmMode) {
      srvHeader.innerHTML = `
        <input type="search" class="dc-dm-search" placeholder="Найти или начать беседу" value="${escapeAttr(searchDmQuery)}" />
      `;
      const searchInput = srvHeader.querySelector("input");
      searchInput?.addEventListener("input", () => {
        searchDmQuery = searchInput.value;
        renderDiscord(body);
      });
    } else {
      srvHeader.innerHTML = `
        <span class="dc-server-name">${escapeHtml(ui.discord.serverName)}</span>
        <span class="dc-server-chevron">${icon("chevronDown", 15)}</span>
      `;
    }
    sidebar.appendChild(srvHeader);

    const list = document.createElement("div");
    list.className = "dc-channel-list";

    if (isDmMode) {
      const dmHeading = document.createElement("div");
      dmHeading.className = "dc-cat-heading";
      dmHeading.textContent = ui.discord.dmsHeading;
      list.appendChild(dmHeading);

      const q = searchDmQuery.trim().toLowerCase();
      channels
        .filter((c) => c.kind === "dm" && (!q || c.name.toLowerCase().includes(q)))
        .forEach((ch) => list.appendChild(buildChannelRow(ch)));
    } else {
      const textHeading = document.createElement("div");
      textHeading.className = "dc-cat-heading";
      textHeading.textContent = ui.discord.channelsHeading;
      list.appendChild(textHeading);

      channels
        .filter((c) => c.kind !== "dm")
        .forEach((ch) => list.appendChild(buildChannelRow(ch)));

      // Голосовые каналы как в настоящем Discord
      const voiceHeading = document.createElement("div");
      voiceHeading.className = "dc-cat-heading";
      voiceHeading.textContent = ui.discord.voiceHeading || "ГОЛОСОВЫЕ КАНАЛЫ";
      list.appendChild(voiceHeading);

      [
        { id: "vc-general", name: "Общий голосовой" },
        { id: "vc-game", name: "Игровая комната" },
      ].forEach((vc) => {
        const isConnected = voiceChannelId === vc.id;
        const row = document.createElement("button");
        row.type = "button";
        row.className = `dc-channel-item dc-channel-item--voice${isConnected ? " is-voice-active" : ""}`;
        row.innerHTML = `
          <span class="dc-hash">${icon("volume2", 15)}</span>
          <span class="dc-channel-name">${escapeHtml(vc.name)}</span>
        `;
        row.addEventListener("click", () => {
          voiceChannelId = isConnected ? null : vc.id;
          renderDiscord(body);
        });
        list.appendChild(row);

        if (isConnected) {
          const connectedUser = document.createElement("div");
          connectedUser.className = "dc-voice-member";
          connectedUser.innerHTML = `
            <span class="dc-avatar dc-avatar--xs" style="background:#3B82F6">У</span>
            <span>${escapeHtml(os.state.userName || "Ученик")}</span>
            ${muted ? `<span class="dc-voice-muted">${icon("micOff", 12)}</span>` : ""}
          `;
          list.appendChild(connectedUser);
        }
      });
    }

    function buildChannelRow(ch) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = `dc-channel-item${current && current.id === ch.id ? " is-active" : ""}`;
      if (ch.kind === "dm") {
        item.innerHTML = `
          <span class="dc-avatar dc-avatar--sm" style="background:${ch.avatarColor || "#5865F2"}">
            ${escapeHtml(ch.avatar || ch.name[0])}
            <span class="dc-status-dot is-online"></span>
          </span>
          <span class="dc-channel-name">${escapeHtml(ch.name)}</span>
          ${ch.unread ? `<span class="dc-unread-badge">${ch.unread}</span>` : ""}
        `;
      } else {
        item.innerHTML = `
          <span class="dc-hash">#</span>
          <span class="dc-channel-name">${escapeHtml(ch.name)}</span>
          ${ch.unread ? `<span class="dc-unread-badge">${ch.unread}</span>` : ""}
        `;
      }
      item.addEventListener("click", () => {
        activeChannelId = ch.id;
        ch.unread = 0;
        renderDiscord(body);
      });
      return item;
    }

    sidebar.appendChild(list);

    // Плашка активного голосового подключения (над панелью профиля)
    if (voiceChannelId) {
      const vcName = voiceChannelId === "vc-game" ? "Игровая комната" : "Общий голосовой";
      const voiceBar = document.createElement("div");
      voiceBar.className = "dc-voice-status";
      voiceBar.innerHTML = `
        <div class="dc-voice-status__info">
          <span class="dc-voice-status__ok">Голосовая связь подключена</span>
          <span class="dc-voice-status__chan">${escapeHtml(vcName)} / ${escapeHtml(ui.discord.serverName)}</span>
        </div>
        <button type="button" class="dc-icon-btn dc-icon-btn--danger" data-action="disconnect" title="Отключиться">
          ${icon("phoneOff", 15)}
        </button>
      `;
      voiceBar.querySelector('[data-action="disconnect"]')?.addEventListener("click", () => {
        voiceChannelId = null;
        renderDiscord(body);
      });
      sidebar.appendChild(voiceBar);
    }

    // Нижняя панель пользователя (микрофон + наушники + настройки)
    const userBar = document.createElement("div");
    userBar.className = "dc-user-bar";
    const accOk = os.state.accounts?.discord !== "compromised";
    userBar.innerHTML = `
      <span class="dc-avatar dc-avatar--sm" style="background:#3B82F6">
        У
        <span class="dc-status-dot ${accOk ? "is-online" : "is-danger"}"></span>
      </span>
      <div class="dc-user-meta">
        <div class="dc-user-name">${escapeHtml(os.state.userName || "Ученик")}</div>
        <div class="dc-user-tag">${accOk ? "В сети" : "Аккаунт под угрозой"}</div>
      </div>
      <div class="dc-user-controls">
        <button type="button" class="dc-icon-btn${muted ? " is-off" : ""}" data-action="mute" title="${muted ? "Включить микрофон" : "Отключить микрофон"}">
          ${icon(muted ? "micOff" : "mic", 15)}
        </button>
        <button type="button" class="dc-icon-btn${deafened ? " is-off" : ""}" data-action="deafen" title="${deafened ? "Включить звук" : "Отключить звук"}">
          ${icon(deafened ? "volumeX" : "headphones", 15)}
        </button>
        <button type="button" class="dc-icon-btn" data-action="settings" title="Настройки пользователя">
          ${icon("settings", 15)}
        </button>
      </div>
    `;
    userBar.querySelector('[data-action="mute"]')?.addEventListener("click", () => {
      muted = !muted;
      if (!muted && deafened) deafened = false;
      renderDiscord(body);
    });
    userBar.querySelector('[data-action="deafen"]')?.addEventListener("click", () => {
      deafened = !deafened;
      if (deafened) muted = true;
      renderDiscord(body);
    });
    userBar.querySelector('[data-action="settings"]')?.addEventListener("click", () => {
      os.openApp("settings", { tab: "accounts" });
    });
    sidebar.appendChild(userBar);

    root.appendChild(sidebar);

    // 3. Основная область чата
    const main = document.createElement("section");
    main.className = "dc-main";

    if (current) {
      const header = document.createElement("header");
      header.className = "dc-chat-header";
      header.innerHTML = `
        <span class="dc-hash">${current.kind === "dm" ? "@" : "#"}</span>
        <strong class="dc-chat-title">${escapeHtml(current.name)}</strong>
        ${current.topic ? `<span class="dc-chat-topic">${escapeHtml(current.topic)}</span>` : ""}
      `;
      main.appendChild(header);

      const feed = document.createElement("div");
      feed.className = "dc-feed";

      // Приветственный баннер канала в стиле Discord
      const welcome = document.createElement("div");
      welcome.className = "dc-channel-welcome";
      welcome.innerHTML = `
        <div class="dc-channel-welcome__badge">${current.kind === "dm" ? "@" : "#"}</div>
        <h3>${
          current.kind === "dm"
            ? `Это начало вашей переписки с ${escapeHtml(current.name)}`
            : `Добро пожаловать на канал #${escapeHtml(current.name)}!`
        }</h3>
        <p>${escapeHtml(current.topic || "Общайтесь и делитесь материалами.")}</p>
      `;
      feed.appendChild(welcome);

      (current.messages || []).forEach((msg) => {
        if (msg.status === "deleted") return;
        feed.appendChild(renderDiscordMessage(os, ui, current, msg));
      });
      main.appendChild(feed);

      // Поле ввода сообщения
      const composer = document.createElement("form");
      composer.className = "dc-composer";
      const placeholder = ui.discord.composerPlaceholder.replace(
        "{channel}",
        current.kind === "dm" ? `@${current.name}` : `#${current.name}`
      );
      composer.innerHTML = `
        <button type="button" class="dc-composer__attach" title="Прикрепить файл">+</button>
        <input type="text" class="dc-composer-input" placeholder="${escapeAttr(placeholder)}" />
        <button type="submit" class="dc-composer-send" aria-label="Отправить">${icon("send", 15)}</button>
      `;
      composer.querySelector(".dc-composer__attach")?.addEventListener("click", () => {
        os.pushToast({
          title: "Discord",
          body: "Отправка локальных файлов отключена в целях безопасности тренажёра.",
        });
      });
      composer.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = composer.querySelector("input");
        const val = input.value.trim();
        if (!val) return;
        os.sendDiscordMessage(current.id, val);
        input.value = "";
      });
      main.appendChild(composer);

      requestAnimationFrame(() => {
        feed.scrollTop = feed.scrollHeight;
      });
    }

    root.appendChild(main);

    // 4. Правая колонка участников (только для каналов сервера)
    if (current && current.kind !== "dm") {
      const members = document.createElement("aside");
      members.className = "dc-members";
      members.innerHTML = `
        <div class="dc-members-heading">${escapeHtml(ui.discord.membersHeading)}</div>
        <div class="dc-member-row">
          <span class="dc-avatar dc-avatar--sm" style="background:#3B82F6">У<span class="dc-status-dot is-online"></span></span>
          <span>${escapeHtml(os.state.userName || "Ученик")}</span>
        </div>
        <div class="dc-member-row">
          <span class="dc-avatar dc-avatar--sm" style="background:#3B82F6">М<span class="dc-status-dot is-online"></span></span>
          <span>Макс (друг)</span>
        </div>
        <div class="dc-member-row">
          <span class="dc-avatar dc-avatar--sm" style="background:#EC4899">А<span class="dc-status-dot is-online"></span></span>
          <span>Аня</span>
        </div>
        <div class="dc-member-row">
          <span class="dc-avatar dc-avatar--sm" style="background:#F59E0B">И<span class="dc-status-dot is-online"></span></span>
          <span>Илья</span>
        </div>
      `;
      root.appendChild(members);
    }

    body.appendChild(root);
  }

  return win;
}

function renderDiscordMessage(os, ui, channel, msg) {
  const row = document.createElement("article");
  row.className = `dc-msg${msg.isCompromisedSelf ? " is-warning" : ""}`;

  const linkObj = msg.linkId ? SIM_LINKS[msg.linkId] : null;
  const fileObj = msg.fileId ? SIM_FILES[msg.fileId] : null;

  row.innerHTML = `
    <div class="dc-avatar" style="background:${msg.avatarColor || "#5865F2"}">
      ${escapeHtml(msg.avatar || msg.author[0])}
    </div>
    <div class="dc-msg-body">
      <div class="dc-msg-head">
        <strong class="dc-msg-author">${escapeHtml(msg.author)}</strong>
        <span class="dc-msg-time">${escapeHtml(msg.time || "")}</span>
        ${
          msg.status === "reported"
            ? `<span class="dc-msg-badge is-safe">${escapeHtml(ui.discord.statusReported)}</span>`
            : msg.status === "opened"
              ? `<span class="dc-msg-badge">${escapeHtml(ui.discord.statusOpened)}</span>`
              : ""
        }
      </div>
      <div class="dc-msg-text">${escapeHtml(msg.text)}</div>
      ${
        msg.storyLink
          ? `<a href="#story-link" class="dc-link-card dc-link-card--story">${escapeHtml(msg.storyLink)}</a>`
          : ""
      }
    </div>
  `;

  const bodyCol = row.querySelector(".dc-msg-body");

  // Сюжетная ссылка — открывается сразу без подсказок
  if (msg.storyLink) {
    const storyAnchor = bodyCol.querySelector(".dc-link-card--story");
    storyAnchor?.addEventListener("click", (e) => {
      e.preventDefault();
      if (typeof os.onStoryLinkClick === "function") {
        os.onStoryLinkClick(msg.storyLink, msg.storyChoiceId);
      }
    });
  }

  // Вложение-ссылка (свободная симуляция)
  if (linkObj) {
    const linkCard = document.createElement("div");
    linkCard.className = "dc-attachment-card";
    linkCard.innerHTML = `
      <div class="dc-att-icon">${icon("link", 16)}</div>
      <div class="dc-att-info">
        <div class="dc-att-title">${escapeHtml(linkObj.preview?.title || linkObj.url)}</div>
        <div class="dc-att-url">${escapeHtml(linkObj.url)}</div>
      </div>
    `;
    linkCard.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      os.openContextMenu(e.clientX, e.clientY, {
        kind: "link",
        id: linkObj.id,
        name: linkObj.url,
        eventId: msg.eventId,
      });
    });
    bodyCol.appendChild(linkCard);
  }

  // Вложение-файл (свободная симуляция)
  if (fileObj) {
    const fileCard = document.createElement("div");
    fileCard.className = "dc-attachment-card";
    fileCard.innerHTML = `
      <div class="dc-att-icon">${icon("file", 16)}</div>
      <div class="dc-att-info">
        <div class="dc-att-title">${escapeHtml(fileObj.name)}</div>
        <div class="dc-att-url">${fileObj.sizeKb} КБ · Нажмите ПКМ для проверки</div>
      </div>
    `;
    fileCard.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      os.openContextMenu(e.clientX, e.clientY, {
        kind: "file",
        id: fileObj.id,
        name: fileObj.name,
        eventId: msg.eventId,
      });
    });
    bodyCol.appendChild(fileCard);
  }

  // Панель действий только для обычных событий (в сюжетном режиме кнопок-подсказок нет)
  if (msg.eventId && !msg.isStory && !msg.status) {
    const actions = document.createElement("div");
    actions.className = "dc-msg-actions";
    actions.innerHTML = `
      <button type="button" class="dc-act-btn is-primary" data-act="scan">${escapeHtml(ui.discord.actionScan)}</button>
      <button type="button" class="dc-act-btn" data-act="open">${escapeHtml(ui.discord.actionOpen)}</button>
      <button type="button" class="dc-act-btn is-safe" data-act="report">${escapeHtml(ui.discord.actionReport)}</button>
      <button type="button" class="dc-act-btn" data-act="delete">${escapeHtml(ui.discord.actionDelete)}</button>
    `;
    actions.querySelector('[data-act="scan"]').addEventListener("click", () => {
      if (linkObj) os.scanTarget("link", linkObj.id, msg.eventId);
      else if (fileObj) os.scanTarget("file", fileObj.id, msg.eventId);
    });
    actions.querySelector('[data-act="open"]').addEventListener("click", () => {
      os.resolveEventAction(msg.eventId, "opened");
    });
    actions.querySelector('[data-act="report"]').addEventListener("click", () => {
      os.resolveEventAction(msg.eventId, "reported");
    });
    actions.querySelector('[data-act="delete"]').addEventListener("click", () => {
      os.resolveEventAction(msg.eventId, "deleted");
    });
    bodyCol.appendChild(actions);
  }

  // Сюжетные кнопки ответа
  if (msg.isStory && Array.isArray(msg.storyChoices) && msg.storyChoices.length > 0) {
    const storyActions = document.createElement("div");
    storyActions.className = "dc-story-choices";
    msg.storyChoices.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dc-story-choice-btn";
      btn.textContent = ch.label;
      btn.addEventListener("click", () => {
        if (typeof os.onStoryChoice === "function") {
          os.onStoryChoice(ch.id);
        }
      });
      storyActions.appendChild(btn);
    });
    bodyCol.appendChild(storyActions);
  }

  return row;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return escapeHtml(str);
}
