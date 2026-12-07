/**
 * Аутентичный Discord Desktop внутри симуляции Windows 11.
 *
 * - Панель серверов (ЛС + сервер SafeCheck Club), текстовые и голосовые каналы, личные сообщения;
 * - Микрофон / звук / настройки в нижней панели пользователя;
 * - Сюжетный режим: pushStoryMessage / addStoryFollowUp / resolveStoryChannel (вызывается storyDirector.js);
 * - Свободный режим: handleEvent для событий из data/events.js (ПКМ → SafeCheck, Открыть, Пожаловаться, Удалить).
 *
 * Всё состояние каналов хранится внутри модуля (как в messenger.js), DOM строится через createElement
 * без вставки пользовательских строк в innerHTML.
 */

import { SIM_FILES, SIM_LINKS } from "../../../data/files.js";
import { getSimUI } from "../../../data/sim-ui.js";
import { createIcon } from "../../icons.js";

const VOICE_CHANNELS = [
  { id: "vc-general", name: "Общий голосовой" },
  { id: "vc-game", name: "Игровая комната" },
];

const PLAYER_COLOR = "#3B82F6";

/**
 * Быстрое создание DOM-элемента.
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 */
function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function createDiscordApp({ os, events }) {
  const ui = getSimUI().discord;

  /** Каналы сервера + личные сообщения (копия начальных данных на каждую сессию). */
  const channels = ui.channels.map((c) => ({
    id: c.id,
    kind: c.kind === "dm" ? "dm" : "channel",
    name: c.name,
    topic: c.topic || "",
    avatar: c.avatar || (c.name || "?")[0].toUpperCase(),
    avatarColor: c.avatarColor || "#5865F2",
    unread: 0,
    messages: (c.initialMessages || []).map((m, idx) => ({
      id: `${c.id}-init-${idx}`,
      out: false,
      ...m,
    })),
  }));

  let activeServer = "server"; // "server" | "dm"
  let activeChannelId = "ch-general";
  let voiceChannelId = null;
  let muted = false;
  let deafened = false;
  let dmQuery = "";
  let msgSeq = 0;
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function nextId(prefix) {
    msgSeq += 1;
    return `${prefix}-${Date.now()}-${msgSeq}`;
  }

  function getPlayerName() {
    return (typeof os.getPlayerName === "function" && os.getPlayerName()) || "Ученик";
  }

  function getChannel(id) {
    return channels.find((c) => c.id === id) || null;
  }

  function getUnreadCount() {
    return channels.reduce((sum, c) => sum + (c.unread || 0), 0);
  }

  function syncTaskbarBadge() {
    os.setAppBadge("discord", getUnreadCount());
  }

  function isViewing(channelId) {
    const win = os.getWindowManager()?.getWindow("app-discord");
    return Boolean(win && !win.isMinimized && activeChannelId === channelId);
  }

  function selectChannel(channelId) {
    const ch = getChannel(channelId);
    if (!ch) return false;
    activeChannelId = ch.id;
    activeServer = ch.kind === "dm" ? "dm" : "server";
    ch.unread = 0;
    syncTaskbarBadge();
    return true;
  }

  /** Создаёт (или возвращает) ЛС-канал для сюжетного собеседника. */
  function ensureDmChannel({ channelId, channelName, topic, avatar, avatarColor }) {
    let ch = getChannel(channelId);
    if (!ch) {
      ch = {
        id: channelId,
        kind: "dm",
        name: channelName || "Неизвестный",
        topic: topic || "Личная переписка",
        avatar: avatar || (channelName || "?")[0].toUpperCase(),
        avatarColor: avatarColor || "#5865F2",
        unread: 0,
        messages: [],
      };
      // Новые ЛС появляются сверху списка, как в настоящем Discord
      const firstDmIdx = channels.findIndex((c) => c.kind === "dm");
      if (firstDmIdx === -1) channels.push(ch);
      else channels.splice(firstDmIdx, 0, ch);
    }
    return ch;
  }

  function addIncoming(ch, msg, notifyOpts) {
    ch.messages.push(msg);
    if (!isViewing(ch.id)) {
      ch.unread += 1;
      syncTaskbarBadge();
    }
    render();

    if (notifyOpts?.title) {
      os.notify({
        app: "Discord",
        title: notifyOpts.title,
        message: notifyOpts.message || msg.text || "",
        winIcon: "discord",
        onClick: () => open({ channelId: ch.id }),
      });
    }
  }

  // =========================================================================
  // Сюжетный режим (storyDirector.js)
  // =========================================================================

  function pushStoryMessage(opts) {
    const ch = ensureDmChannel(opts);
    const msg = {
      id: opts.msgId || nextId("story-dc"),
      isStory: true,
      out: false,
      author: opts.author || ch.name,
      avatar: opts.avatar || ch.avatar,
      avatarColor: opts.avatarColor || ch.avatarColor,
      time: opts.time || os.getGameTime(),
      text: opts.text || "",
      linkUrl: opts.linkUrl || "",
      onLinkClick: opts.onLinkClick || null,
      afterLinkText: opts.afterLinkText || "",
      fileId: opts.fileId || null,
      onFileClick: opts.onFileClick || null,
      storyActions: Array.isArray(opts.actions) ? opts.actions : [],
      storyStatus: "",
      deleted: false,
    };

    if (opts.fileId && SIM_FILES[opts.fileId]) {
      os.addDownload(SIM_FILES[opts.fileId]);
    }

    addIncoming(ch, msg, {
      title: opts.notifyTitle,
      message: opts.notifyBody || (opts.text || "").slice(0, 90),
    });
    return msg;
  }

  function addStoryFollowUp(channelId, opts = {}) {
    const ch = getChannel(channelId);
    if (!ch) return;

    // Старые кнопки исчезают — диалог продолжается
    for (const m of ch.messages) {
      if (m.storyActions && m.storyActions.length > 0 && !m.storyStatus) {
        m.storyActions = [];
      }
    }

    if (opts.outText) {
      ch.messages.push({
        id: nextId("story-dc-me"),
        out: true,
        author: getPlayerName(),
        time: opts.time || os.getGameTime(),
        text: opts.outText,
      });
    }
    render();

    if (opts.replyText) {
      setTimeout(() => {
        const reply = {
          id: nextId("story-dc-rep"),
          isStory: true,
          out: false,
          author: opts.replyAuthor || ch.name,
          avatar: opts.replyAvatar || ch.avatar,
          avatarColor: opts.replyColor || ch.avatarColor,
          time: opts.time || os.getGameTime(),
          text: opts.replyText,
          linkUrl: opts.linkUrl || "",
          onLinkClick: opts.onLinkClick || null,
          storyActions: Array.isArray(opts.actions) ? opts.actions : [],
          storyStatus: "",
        };
        ch.messages.push(reply);
        if (!isViewing(ch.id)) {
          ch.unread += 1;
          syncTaskbarBadge();
        }
        render();
      }, 700);
    }
  }

  function resolveStoryChannel(channelId, statusLabel, { deleteLast = false } = {}) {
    const ch = getChannel(channelId);
    if (!ch) return;
    for (const m of ch.messages) {
      if (m.storyActions && m.storyActions.length > 0) {
        m.storyActions = [];
        m.storyStatus = statusLabel || "Завершено";
        if (deleteLast) m.deleted = true;
      }
    }
    ch.unread = 0;
    syncTaskbarBadge();
    render();
  }

  // =========================================================================
  // Свободный режим (события из data/events.js)
  // =========================================================================

  function handleEvent(simEvent) {
    const p = simEvent.payload || {};
    let ch = getChannel(p.channelId);
    if (!ch) {
      ch = ensureDmChannel({
        channelId: p.channelId || `dm-${simEvent.id}`,
        channelName: p.author,
        avatar: p.avatar,
      });
    }

    const msg = {
      id: `dc-evt-${simEvent.id}`,
      eventId: simEvent.id,
      out: false,
      author: p.author || ch.name,
      avatar: p.avatar || ch.avatar,
      avatarColor: p.avatarColor || ch.avatarColor,
      time: os.getGameTime(),
      text: p.text || "",
      linkId: p.linkId || null,
      fileId: p.fileId || null,
      isCompromisedSelf: Boolean(p.isCompromisedSelf),
      status: null,
      deleted: false,
    };

    if (p.fileId && SIM_FILES[p.fileId]) {
      os.addDownload(SIM_FILES[p.fileId]);
    }

    addIncoming(ch, msg, { title: p.notifyTitle, message: p.notifyBody || p.text });
  }

  function resolveEventMsg(msg, action) {
    if (!msg.eventId || msg.status) return;
    if (events && typeof events.resolveEvent === "function") {
      events.resolveEvent(msg.eventId, action, {
        targetId: msg.fileId || msg.linkId || msg.eventId,
      });
    }
    msg.status = action;
    if (action === "deleted") msg.deleted = true;
    render();
  }

  function openEventMsg(msg) {
    if (msg.deleted) return;
    const link = msg.linkId ? SIM_LINKS[msg.linkId] : null;
    const file = msg.fileId ? SIM_FILES[msg.fileId] : null;

    if (link) {
      if (msg.eventId && !msg.status && events) {
        events.resolveEvent(msg.eventId, "opened", { targetId: link.id });
      }
      msg.status = msg.status || "opened";
      os.openBrowserLink(link, { eventId: msg.eventId, alreadyResolved: true });
      render();
      return;
    }

    if (file) {
      os.addDownload(file);
      const runFile = () => {
        if (msg.eventId && !msg.status && events) {
          events.resolveEvent(msg.eventId, "opened", { targetId: file.id });
        }
        msg.status = msg.status || "opened";
        render();
      };
      if (file.malicious || (file.fromInternet && !file.signer)) {
        os.showSmartScreenWarning(file, {
          onScan: () => os.openApp("safecheck", { kind: "file", target: file }),
          onRun: runFile,
        });
        return;
      }
      runFile();
      os.openFilePreview(file);
    }
  }

  // =========================================================================
  // Отрисовка
  // =========================================================================

  function render() {
    if (!rootEl) return;

    // Сохраняем набранный текст в поле ввода при перерисовке (например, если пришло новое сообщение)
    const prevInput = rootEl.querySelector(".dc-composer-input");
    const draft = prevInput ? prevInput.value : "";
    const hadFocus = Boolean(prevInput && document.activeElement === prevInput);

    let current = getChannel(activeChannelId);
    if (!current) {
      current = channels.find((c) => (activeServer === "dm" ? c.kind === "dm" : c.kind !== "dm")) || channels[0];
      if (current) activeChannelId = current.id;
    }
    if (current && current.unread) {
      const win = os.getWindowManager()?.getWindow("app-discord");
      if (win && !win.isMinimized) {
        current.unread = 0;
        syncTaskbarBadge();
      }
    }

    rootEl.replaceChildren(buildRail(), buildSidebar(current), buildChat(current));

    const newInput = rootEl.querySelector(".dc-composer-input");
    if (newInput) {
      newInput.value = draft;
      if (hadFocus) newInput.focus();
    }

    const feed = rootEl.querySelector(".dc-feed");
    if (feed) {
      requestAnimationFrame(() => {
        feed.scrollTop = feed.scrollHeight;
      });
    }
  }

  // 1. Крайняя левая панель серверов
  function buildRail() {
    const rail = el("nav", "dc-rail");
    rail.setAttribute("aria-label", "Серверы Discord");

    const dmUnread = channels.filter((c) => c.kind === "dm").reduce((s, c) => s + (c.unread || 0), 0);
    const srvUnread = channels.filter((c) => c.kind !== "dm").reduce((s, c) => s + (c.unread || 0), 0);

    const dmBtn = el("button", `dc-rail__item${activeServer === "dm" ? " is-active" : ""}`);
    dmBtn.type = "button";
    dmBtn.title = "Личные сообщения";
    dmBtn.setAttribute("aria-label", "Личные сообщения");
    dmBtn.appendChild(createIcon("messageCircle", { size: 20 }));
    if (dmUnread > 0) dmBtn.appendChild(el("span", "dc-rail__badge tabular-nums", String(dmUnread)));
    dmBtn.addEventListener("click", () => {
      activeServer = "dm";
      const target = channels.find((c) => c.kind === "dm" && c.unread > 0) || channels.find((c) => c.kind === "dm");
      if (target) selectChannel(target.id);
      render();
    });

    const sep = el("div", "dc-rail__sep");

    const srvBtn = el("button", `dc-rail__item${activeServer === "server" ? " is-active" : ""}`, "SC");
    srvBtn.type = "button";
    srvBtn.title = ui.serverName;
    srvBtn.setAttribute("aria-label", ui.serverName);
    if (srvUnread > 0) srvBtn.appendChild(el("span", "dc-rail__badge tabular-nums", String(srvUnread)));
    srvBtn.addEventListener("click", () => {
      activeServer = "server";
      const target = channels.find((c) => c.kind !== "dm" && c.unread > 0) || channels.find((c) => c.kind !== "dm");
      if (target) selectChannel(target.id);
      render();
    });

    const addBtn = el("button", "dc-rail__item dc-rail__item--util", "+");
    addBtn.type = "button";
    addBtn.title = "Добавить сервер";
    addBtn.addEventListener("click", () => {
      os.notify({
        app: "Discord",
        title: "Добавить сервер",
        message: "В учебной сессии доступны сервер SafeCheck Club и личные сообщения.",
        winIcon: "discord",
      });
    });

    rail.append(dmBtn, sep, srvBtn, addBtn);
    return rail;
  }

  // 2. Панель каналов / список ЛС
  function buildSidebar(current) {
    const sidebar = el("aside", "dc-sidebar");
    const isDm = activeServer === "dm";

    const header = el("div", "dc-server-header");
    const scroll = el("div", "dc-sidebar__scroll");

    if (isDm) {
      const search = el("input", "dc-dm-search");
      search.type = "search";
      search.placeholder = "Найти или начать беседу";
      search.value = dmQuery;
      search.setAttribute("aria-label", "Поиск личных сообщений");
      search.addEventListener("input", () => {
        dmQuery = search.value;
        fillChannelList(scroll, current); // без полной перерисовки — фокус не теряется
      });
      header.appendChild(search);
    } else {
      header.append(el("span", "dc-server-name", ui.serverName));
      const chev = el("span", "dc-server-chevron");
      chev.appendChild(createIcon("chevronDown", { size: 15 }));
      header.appendChild(chev);
    }

    fillChannelList(scroll, current);
    sidebar.append(header, scroll);

    // Плашка голосового подключения
    if (voiceChannelId) {
      const vc = VOICE_CHANNELS.find((v) => v.id === voiceChannelId);
      const bar = el("div", "dc-voice-status");
      const info = el("div", "dc-voice-status__info");
      info.append(
        el("span", "dc-voice-status__ok", "Голосовая связь подключена"),
        el("span", "dc-voice-status__chan", `${vc ? vc.name : ""} / ${ui.serverName}`)
      );
      const hang = el("button", "dc-ctrl-btn dc-icon-btn--danger");
      hang.type = "button";
      hang.title = "Отключиться";
      hang.setAttribute("aria-label", "Отключиться от голосового канала");
      hang.appendChild(createIcon("phoneOff", { size: 15 }));
      hang.addEventListener("click", () => {
        voiceChannelId = null;
        render();
      });
      bar.append(info, hang);
      sidebar.appendChild(bar);
    }

    // Нижняя панель пользователя
    const userBar = el("div", "dc-user-bar");
    const info = el("div", "dc-user-bar__info");
    const av = el("span", "dc-mini-avatar", getPlayerName()[0].toUpperCase());
    av.style.backgroundColor = PLAYER_COLOR;
    av.appendChild(el("span", "dc-online-dot"));
    const txt = el("div", "dc-user-bar__text");
    txt.append(el("strong", "", getPlayerName()), el("span", "", ui.onlineLabel || "В сети"));
    info.append(av, txt);

    const ctrls = el("div", "dc-user-bar__ctrls");
    const micBtn = el("button", `dc-ctrl-btn${muted ? " is-off" : ""}`);
    micBtn.type = "button";
    micBtn.title = muted ? "Включить микрофон" : "Отключить микрофон";
    micBtn.setAttribute("aria-label", micBtn.title);
    micBtn.appendChild(createIcon(muted ? "micOff" : "mic", { size: 16 }));
    micBtn.addEventListener("click", () => {
      muted = !muted;
      if (!muted) deafened = false;
      render();
    });

    const deafBtn = el("button", `dc-ctrl-btn${deafened ? " is-off" : ""}`);
    deafBtn.type = "button";
    deafBtn.title = deafened ? "Включить звук" : "Отключить звук";
    deafBtn.setAttribute("aria-label", deafBtn.title);
    deafBtn.appendChild(createIcon(deafened ? "volumeX" : "headphones", { size: 16 }));
    deafBtn.addEventListener("click", () => {
      deafened = !deafened;
      if (deafened) muted = true;
      render();
    });

    const setBtn = el("button", "dc-ctrl-btn");
    setBtn.type = "button";
    setBtn.title = "Настройки пользователя";
    setBtn.setAttribute("aria-label", setBtn.title);
    setBtn.appendChild(createIcon("settings", { size: 16 }));
    setBtn.addEventListener("click", () => os.openApp("settings", { tab: "accounts" }));

    ctrls.append(micBtn, deafBtn, setBtn);
    userBar.append(info, ctrls);
    sidebar.appendChild(userBar);

    return sidebar;
  }

  function fillChannelList(scroll, current) {
    scroll.replaceChildren();

    if (activeServer === "dm") {
      scroll.appendChild(el("div", "dc-sidebar__heading", ui.dmsHeading));
      const q = dmQuery.trim().toLowerCase();
      const dms = channels.filter((c) => c.kind === "dm" && (!q || c.name.toLowerCase().includes(q)));
      if (dms.length === 0) {
        scroll.appendChild(el("div", "dc-sidebar__empty", "Ничего не найдено"));
      }
      for (const ch of dms) scroll.appendChild(buildChannelBtn(ch, current));
      return;
    }

    scroll.appendChild(el("div", "dc-sidebar__heading", ui.channelsHeading));
    for (const ch of channels.filter((c) => c.kind !== "dm")) {
      scroll.appendChild(buildChannelBtn(ch, current));
    }

    scroll.appendChild(el("div", "dc-sidebar__heading", ui.voiceHeading || "ГОЛОСОВЫЕ КАНАЛЫ"));
    for (const vc of VOICE_CHANNELS) {
      const connected = voiceChannelId === vc.id;
      const btn = el("button", `dc-channel-btn${connected ? " is-voice-connected" : ""}`);
      btn.type = "button";
      const left = el("span", "dc-channel-btn__left");
      const ic = el("span", "dc-channel-hash");
      ic.appendChild(createIcon("volume2", { size: 15 }));
      left.append(ic, el("span", "dc-channel-btn__name", vc.name));
      btn.appendChild(left);
      if (connected) btn.appendChild(el("span", "dc-voice-pill", "LIVE"));
      btn.addEventListener("click", () => {
        voiceChannelId = connected ? null : vc.id;
        render();
      });
      scroll.appendChild(btn);

      if (connected) {
        const member = el("div", "dc-voice-member");
        const mAv = el("span", "dc-mini-avatar dc-avatar--xs", getPlayerName()[0].toUpperCase());
        mAv.style.backgroundColor = PLAYER_COLOR;
        member.append(mAv, el("span", "", getPlayerName()));
        if (muted) {
          const mutedIc = el("span", "dc-voice-muted");
          mutedIc.appendChild(createIcon("micOff", { size: 12 }));
          member.appendChild(mutedIc);
        }
        scroll.appendChild(member);
      }
    }
  }

  function buildChannelBtn(ch, current) {
    const isActive = Boolean(current && current.id === ch.id);
    const btn = el(
      "button",
      `dc-channel-btn${isActive ? " is-active" : ""}${ch.unread > 0 ? " has-unread" : ""}`
    );
    btn.type = "button";

    const left = el("span", "dc-channel-btn__left");
    if (ch.kind === "dm") {
      const av = el("span", "dc-mini-avatar", ch.avatar);
      av.style.backgroundColor = ch.avatarColor;
      av.appendChild(el("span", "dc-online-dot"));
      left.appendChild(av);
    } else {
      left.appendChild(el("span", "dc-channel-hash", "#"));
    }
    left.appendChild(el("span", "dc-channel-btn__name", ch.name));
    btn.appendChild(left);

    if (ch.unread > 0) btn.appendChild(el("span", "dc-unread-badge tabular-nums", String(ch.unread)));

    btn.addEventListener("click", () => {
      selectChannel(ch.id);
      render();
    });
    return btn;
  }

  // 3. Основная область чата
  function buildChat(current) {
    const chat = el("section", "dc-chat");
    if (!current) {
      chat.appendChild(el("div", "dc-chat__empty", "Выберите канал или личное сообщение"));
      return chat;
    }

    const isDm = current.kind === "dm";

    const header = el("header", "dc-chat__header");
    const headLeft = el("div", "dc-chat__head-left");
    headLeft.append(
      el("span", "dc-channel-hash", isDm ? "@" : "#"),
      el("strong", "dc-chat__title", current.name)
    );
    if (current.topic) headLeft.appendChild(el("span", "dc-chat__topic", current.topic));
    header.appendChild(headLeft);

    const split = el("div", "dc-chat__split");
    const feedWrap = el("div", "dc-feed-wrap");
    const feed = el("div", "dc-feed");
    feed.setAttribute("role", "log");
    feed.setAttribute("aria-live", "polite");

    // Приветственный баннер канала
    const welcome = el("div", "dc-channel-welcome");
    welcome.append(
      el("div", "dc-channel-welcome__badge", isDm ? current.avatar : "#"),
      el(
        "h3",
        "",
        isDm ? `Это начало вашей переписки с ${current.name}` : `Добро пожаловать на канал #${current.name}!`
      ),
      el("p", "", current.topic || "Общайтесь и делитесь материалами.")
    );
    if (isDm) welcome.firstChild.style.backgroundColor = current.avatarColor;
    feed.appendChild(welcome);

    for (const msg of current.messages) {
      feed.appendChild(buildMessage(msg));
    }

    // Поле ввода
    const form = el("form", "dc-composer-form");
    const box = el("div", "dc-composer-box");
    const attach = el("button", "dc-composer__attach", "+");
    attach.type = "button";
    attach.title = "Прикрепить файл";
    attach.setAttribute("aria-label", "Прикрепить файл");
    attach.addEventListener("click", () => {
      os.notify({
        app: "Discord",
        title: "Вложения отключены",
        message: "Отправка локальных файлов отключена в целях безопасности тренажёра.",
        winIcon: "discord",
      });
    });

    const input = el("input", "dc-composer-input");
    input.type = "text";
    input.placeholder = ui.composerPlaceholder.replace("{channel}", isDm ? `@${current.name}` : `#${current.name}`);
    input.setAttribute("aria-label", "Написать сообщение в Discord");

    const send = el("button", "dc-composer-send");
    send.type = "submit";
    send.setAttribute("aria-label", "Отправить");
    send.appendChild(createIcon("send", { size: 16 }));

    box.append(attach, input, send);
    form.appendChild(box);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      current.messages.push({
        id: nextId("dc-me"),
        out: true,
        author: getPlayerName(),
        time: os.getGameTime(),
        text: val,
      });
      input.value = "";
      render();
      const fresh = rootEl?.querySelector(".dc-composer-input");
      if (fresh) fresh.focus();
    });

    feedWrap.append(feed, form);
    split.appendChild(feedWrap);

    // 4. Колонка участников (только для каналов сервера)
    if (!isDm) split.appendChild(buildMembers());

    chat.append(header, split);
    return chat;
  }

  function buildMembers() {
    const members = el("aside", "dc-members");
    members.setAttribute("aria-label", "Участники сервера");
    members.appendChild(el("div", "dc-sidebar__heading", ui.membersHeading));

    const list = [
      { name: getPlayerName(), avatar: getPlayerName()[0].toUpperCase(), color: PLAYER_COLOR, act: "Это вы" },
      { name: "Макс (друг)", avatar: "М", color: "#3B82F6", act: "Играет в CS2" },
      { name: "Аня (одногруппница)", avatar: "А", color: "#EC4899", act: "Делает конспект" },
      { name: "Илья (тиммейт)", avatar: "И", color: "#F59E0B", act: "В сети" },
    ];

    for (const m of list) {
      const row = el("div", "dc-member");
      const av = el("span", "dc-mini-avatar", m.avatar);
      av.style.backgroundColor = m.color;
      av.appendChild(el("span", "dc-online-dot"));
      const info = el("div", "dc-member__info");
      info.append(el("span", "dc-member__name", m.name), el("span", "dc-member__act", m.act));
      row.append(av, info);
      members.appendChild(row);
    }
    return members;
  }

  function buildMessage(msg) {
    const row = el("article", `dc-msg${msg.isCompromisedSelf ? " dc-msg--alert" : ""}${msg.out ? " dc-msg--out" : ""}`);

    const authorName = msg.out ? getPlayerName() : msg.author || "Неизвестный";
    const av = el("div", "dc-msg__avatar", msg.out ? authorName[0].toUpperCase() : msg.avatar || authorName[0]);
    av.style.backgroundColor = msg.out ? PLAYER_COLOR : msg.avatarColor || "#5865F2";

    const body = el("div", "dc-msg__body");
    const meta = el("div", "dc-msg__meta");
    meta.append(el("strong", "dc-msg__author", authorName), el("span", "dc-msg__time tabular-nums", msg.time || ""));
    body.appendChild(meta);

    if (msg.deleted) {
      body.appendChild(el("div", "dc-msg__deleted-text", ui.statusDeleted || "Сообщение удалено"));
      row.append(av, body);
      return row;
    }

    if (msg.text) body.appendChild(el("div", "dc-msg__text", msg.text));

    // Сюжетная ссылка (открывается без подсказок)
    if (msg.linkUrl) {
      const linkBtn = el("button", "dc-attachment dc-attachment--link");
      linkBtn.type = "button";
      linkBtn.setAttribute("translate", "no");
      linkBtn.append(createIcon("link", { size: 14 }), document.createTextNode(msg.linkUrl));
      linkBtn.addEventListener("click", () => {
        if (typeof msg.onLinkClick === "function") msg.onLinkClick();
      });
      body.appendChild(linkBtn);
    }

    if (msg.afterLinkText) body.appendChild(el("div", "dc-msg__text", msg.afterLinkText));

    // Вложение-ссылка (свободный режим)
    const linkObj = msg.linkId ? SIM_LINKS[msg.linkId] : null;
    if (linkObj) {
      const card = el("button", "dc-attachment dc-attachment--link");
      card.type = "button";
      card.setAttribute("translate", "no");
      card.append(createIcon("link", { size: 14 }), document.createTextNode(linkObj.url));
      card.addEventListener("click", () => openEventMsg(msg));
      card.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        os.openContextMenu(e.clientX, e.clientY, {
          kind: "link",
          target: linkObj,
          onOpen: () => openEventMsg(msg),
          onScan: () => os.openApp("safecheck", { kind: "link", target: linkObj }),
          onDelete: msg.eventId ? () => resolveEventMsg(msg, "deleted") : undefined,
          onProperties: () => os.openApp("safecheck", { kind: "link", target: linkObj }),
        });
      });
      body.appendChild(card);
    }

    // Вложение-файл
    const fileObj = msg.fileId ? SIM_FILES[msg.fileId] : null;
    if (fileObj) {
      const card = el("button", "dc-attachment dc-attachment--file");
      card.type = "button";
      card.appendChild(createIcon("file", { size: 18 }));
      const info = el("span", "dc-attachment__info");
      const name = el("span", "dc-attachment__name", fileObj.name);
      name.setAttribute("translate", "no");
      info.append(
        name,
        el("span", "dc-attachment__meta", msg.isStory ? `${fileObj.sizeKb} КБ` : `${fileObj.sizeKb} КБ · ПКМ → SafeCheck`)
      );
      card.appendChild(info);
      card.addEventListener("click", () => {
        if (msg.isStory && typeof msg.onFileClick === "function") msg.onFileClick(fileObj);
        else openEventMsg(msg);
      });
      card.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (msg.isStory) {
          os.openPropertiesWindow(fileObj);
          return;
        }
        os.openContextMenu(e.clientX, e.clientY, {
          kind: "file",
          target: fileObj,
          onOpen: () => openEventMsg(msg),
          onScan: () => os.openApp("safecheck", { kind: "file", target: fileObj }),
          onDelete: msg.eventId ? () => resolveEventMsg(msg, "deleted") : undefined,
          onProperties: () => os.openPropertiesWindow(fileObj),
        });
      });
      body.appendChild(card);
    }

    // Сюжетные варианты ответа (без подсказок о баллах)
    if (Array.isArray(msg.storyActions) && msg.storyActions.length > 0 && !msg.storyStatus) {
      const acts = el("div", "dc-msg__actions dc-msg__actions--story");
      for (const act of msg.storyActions) {
        const btn = el("button", "dc-action-btn", act.label);
        btn.type = "button";
        btn.addEventListener("click", () => {
          if (typeof act.onClick === "function") act.onClick();
        });
        acts.appendChild(btn);
      }
      body.appendChild(acts);
    } else if (msg.storyStatus) {
      const acts = el("div", "dc-msg__actions");
      acts.appendChild(el("span", "dc-status-pill", msg.storyStatus));
      body.appendChild(acts);
    }

    // Действия для событий свободного режима
    if (msg.eventId && !msg.isCompromisedSelf) {
      const acts = el("div", "dc-msg__actions");
      if (!msg.status) {
        const target = linkObj || fileObj;
        if (target) {
          const scan = el("button", "dc-action-btn dc-action-btn--accent");
          scan.type = "button";
          scan.append(createIcon("shieldCheck", { size: 13 }), document.createTextNode(ui.actionScan));
          scan.addEventListener("click", () =>
            os.openApp("safecheck", { kind: linkObj ? "link" : "file", target })
          );
          acts.appendChild(scan);
        }
        const openBtn = el("button", "dc-action-btn", ui.actionOpen);
        openBtn.type = "button";
        openBtn.addEventListener("click", () => openEventMsg(msg));
        const rep = el("button", "dc-action-btn dc-action-btn--warn", ui.actionReport);
        rep.type = "button";
        rep.addEventListener("click", () => resolveEventMsg(msg, "reported"));
        const del = el("button", "dc-action-btn", ui.actionDelete);
        del.type = "button";
        del.addEventListener("click", () => resolveEventMsg(msg, "deleted"));
        acts.append(openBtn, rep, del);
      } else {
        acts.appendChild(
          el(
            "span",
            "dc-status-pill",
            msg.status === "reported" ? ui.statusReported : msg.status === "opened" ? ui.statusOpened : ui.statusDeleted
          )
        );
      }
      body.appendChild(acts);
    }

    row.append(av, body);
    return row;
  }

  // =========================================================================
  // Окно приложения
  // =========================================================================

  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return null;

    if (payload?.channelId && getChannel(payload.channelId)) {
      selectChannel(payload.channelId);
    } else {
      // Без явного канала открываем первый непрочитанный (как настоящий Discord после уведомления)
      const unread = channels.find((c) => c.unread > 0);
      if (unread) selectChannel(unread.id);
    }

    const existing = wm.getWindow("app-discord");
    if (existing && rootEl) {
      wm.restoreWindow(existing.id);
      render();
      return existing;
    }

    rootEl = el("div", "dc-app");
    const win = wm.openWindow({
      id: "app-discord",
      appId: "discord",
      winIcon: "discord",
      theme: "dark",
      title: ui.windowTitle,
      width: 980,
      height: 600,
      minWidth: 640,
      minHeight: 420,
      content: rootEl,
      onClose: () => {
        rootEl = null;
      },
    });
    render();
    return win;
  }

  os.registerApp("discord", (_api, payload) => open(payload));

  return {
    open,
    handleEvent,
    pushStoryMessage,
    addStoryFollowUp,
    resolveStoryChannel,
    getUnreadCount,
  };
}
