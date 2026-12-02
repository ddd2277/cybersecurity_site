/**
 * Аутентичный Discord Desktop внутри симуляции Windows 11.
 *
 * 1-в-1 структура оригинального Discord:
 * - Левая вертикальная рейка серверов (Домой/ЛС, SafeCheck Club, Геймеры 10Б);
 * - Панель каналов (ТЕКСТОВЫЕ КАНАЛЫ, ГОЛОСОВЫЕ КАНАЛЫ, ЛИЧНЫЕ СООБЩЕНИЯ)
 *   + нижняя панель профиля с кнопками микрофона, наушников и настроек;
 * - Центральная лента сообщений с вложениями, ссылками, контекстным меню ПКМ и рабочим полем ввода;
 * - Правая колонка участников в сети (скрывается на узких окнах).
 */

import { SIM_FILES, SIM_LINKS } from "../../../data/files.js";
import { getSimUI } from "../../../data/sim-ui.js";
import { createIcon } from "../../icons.js";
import { createWinIcon } from "../winIcons.js";

export function createDiscordApp({ os, events }) {
  const t = getSimUI().discord;

  const channels = t.channels.map((ch) => ({
    ...ch,
    unread: 0,
    messages: ch.initialMessages.map((msg, i) => ({
      id: `${ch.id}-init-${i}`,
      ...msg,
    })),
  }));

  let activeChannelId = channels[0].id;
  let activeServer = "club"; // "dm" | "club" | "games"
  let micMuted = false;
  let deafened = false;
  let inVoice = false;
  let showMembers = true;
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function getTotalUnread() {
    return channels.reduce((sum, ch) => sum + ch.unread, 0);
  }

  function syncTaskbarBadge() {
    os.setAppBadge("discord", getTotalUnread());
  }

  function handleOpenMessage(msg) {
    if (msg.deleted) return;

    // 1. Вложенный файл
    if (msg.fileId && SIM_FILES[msg.fileId]) {
      const file = SIM_FILES[msg.fileId];
      os.addDownload(file);

      if (file.fromInternet && !file.signer) {
        os.showSmartScreenWarning(file, {
          onScan: () => os.openApp("safecheck", { kind: "file", target: file }),
          onRun: () => {
            if (msg.eventId) {
              events.resolveEvent(msg.eventId, "opened", { targetId: file.id });
            }
            msg.status = "opened";
            render();
          },
          onCancel: () => {},
        });
        return;
      }

      if (msg.eventId) {
        events.resolveEvent(msg.eventId, "opened", { targetId: file.id });
      }
      msg.status = "opened";
      os.openFilePreview(file);
      render();
      return;
    }

    // 2. Ссылка — открывается в Microsoft Edge
    if (msg.linkId && SIM_LINKS[msg.linkId]) {
      const link = SIM_LINKS[msg.linkId];
      if (msg.eventId) {
        events.resolveEvent(msg.eventId, "opened", { targetId: link.id });
      }
      msg.status = "opened";
      os.openBrowserLink(link, { eventId: msg.eventId, alreadyResolved: true });
      render();
    }
  }

  function handleReportMessage(msg) {
    if (msg.deleted || !msg.eventId) return;
    events.resolveEvent(msg.eventId, "reported", {
      targetId: msg.linkId || msg.fileId || msg.eventId,
    });
    msg.status = "reported";
    render();
  }

  function handleDeleteMessage(msg) {
    if (msg.deleted) return;
    if (msg.eventId) {
      events.resolveEvent(msg.eventId, "deleted", {
        targetId: msg.linkId || msg.fileId || msg.eventId,
      });
    }
    msg.deleted = true;
    msg.status = "deleted";
    render();
  }

  function showAttachmentContextMenu(x, y, kind, target, msg) {
    os.openContextMenu(x, y, {
      kind,
      target,
      onOpen: () => handleOpenMessage(msg),
      onScan: () => os.openApp("safecheck", { kind, target }),
      onDelete: msg.eventId ? () => handleDeleteMessage(msg) : undefined,
      onProperties: () =>
        os.openPropertiesWindow(
          kind === "file"
            ? target
            : {
                id: target.id,
                name: target.url,
                realType: "Веб-ссылка (URL)",
                sizeKb: 0,
                location: "Discord",
                source: "Внешняя ссылка",
                fromInternet: true,
                signer: "",
              }
        ),
    });
  }

  function handleEvent(simEvent) {
    const p = simEvent.payload;
    const channel = channels.find((c) => c.id === p.channelId) || channels[0];

    const newMsg = {
      id: `evt-msg-${simEvent.id}`,
      eventId: simEvent.id,
      author: p.author,
      avatar: p.avatar || "?",
      avatarColor: p.isCompromisedSelf ? "#EF4444" : channel.avatarColor || "#5865F2",
      time: os.getGameTime(),
      text: p.text,
      linkId: p.linkId || null,
      fileId: p.fileId || null,
      isCompromisedSelf: Boolean(p.isCompromisedSelf),
      status: null,
      deleted: false,
    };

    channel.messages.push(newMsg);
    if (p.fileId && SIM_FILES[p.fileId]) {
      os.addDownload(SIM_FILES[p.fileId]);
    }

    const win = os.getWindowManager()?.getWindow("app-discord");
    const isViewingChannel = Boolean(win && !win.isMinimized && activeChannelId === channel.id);
    if (!isViewingChannel) {
      channel.unread += 1;
      syncTaskbarBadge();
    }

    render();

    if (p.notifyTitle) {
      os.notify({
        app: "Discord",
        title: p.notifyTitle,
        message: p.notifyBody || p.text,
        winIcon: "discord",
        onClick: () => open({ channelId: channel.id }),
      });
    }
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0];
    const dmUnread = channels.filter((c) => c.kind === "dm").reduce((s, c) => s + c.unread, 0);
    const chUnread = channels.filter((c) => c.kind === "channel").reduce((s, c) => s + c.unread, 0);

    // 1. Рейка серверов (самая левая колонка #1E1F22)
    const rail = document.createElement("nav");
    rail.className = "dc-rail";
    rail.setAttribute("aria-label", "Серверы Discord");

    function addRailBtn({ id, title, badgeCount, isHome, label, color, onClick }) {
      const wrap = document.createElement("div");
      wrap.className = "dc-rail__item";
      if (activeServer === id) wrap.classList.add("is-active");

      const pill = document.createElement("span");
      pill.className = "dc-rail__pill";
      pill.setAttribute("aria-hidden", "true");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dc-rail__btn";
      if (isHome) btn.classList.add("dc-rail__btn--home");
      btn.title = title;
      btn.setAttribute("aria-label", title);
      if (color) btn.style.backgroundColor = color;

      if (isHome) {
        btn.appendChild(createWinIcon("discord", { size: 28 }));
      } else {
        btn.textContent = label;
      }

      btn.addEventListener("click", onClick);
      wrap.append(pill, btn);

      if (badgeCount > 0) {
        const b = document.createElement("span");
        b.className = "dc-rail__badge tabular-nums";
        b.textContent = String(badgeCount);
        wrap.appendChild(b);
      }

      rail.appendChild(wrap);
    }

    addRailBtn({
      id: "dm",
      title: "Личные сообщения",
      badgeCount: dmUnread,
      isHome: true,
      onClick: () => {
        activeServer = "dm";
        const firstDm = channels.find((c) => c.kind === "dm");
        if (firstDm) {
          activeChannelId = firstDm.id;
          firstDm.unread = 0;
          syncTaskbarBadge();
        }
        render();
      },
    });

    const divider = document.createElement("div");
    divider.className = "dc-rail__sep";
    rail.appendChild(divider);

    addRailBtn({
      id: "club",
      title: t.serverName,
      badgeCount: chUnread,
      label: "SC",
      color: "#5865F2",
      onClick: () => {
        activeServer = "club";
        const firstCh = channels.find((c) => c.kind === "channel");
        if (firstCh) {
          activeChannelId = firstCh.id;
          firstCh.unread = 0;
          syncTaskbarBadge();
        }
        render();
      },
    });

    addRailBtn({
      id: "games",
      title: "Геймеры 10Б",
      badgeCount: 0,
      label: "10Б",
      color: "#23A55A",
      onClick: () => {
        activeServer = "club";
        activeChannelId = "ch-games";
        const g = channels.find((c) => c.id === "ch-games");
        if (g) g.unread = 0;
        syncTaskbarBadge();
        render();
      },
    });

    // 2. Левая панель каналов + нижний блок пользователя
    const sidebar = document.createElement("aside");
    sidebar.className = "dc-sidebar";

    const serverBar = document.createElement("div");
    serverBar.className = "dc-server-header";
    const srvName = document.createElement("span");
    srvName.textContent = activeServer === "dm" ? "Личные сообщения" : t.serverName;
    serverBar.append(srvName, createIcon("chevronDown", { size: 15 }));

    const listWrap = document.createElement("div");
    listWrap.className = "dc-sidebar__scroll";

    function addGroup(headingText, list) {
      const h = document.createElement("div");
      h.className = "dc-sidebar__heading";
      h.textContent = headingText;
      listWrap.appendChild(h);

      for (const ch of list) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dc-channel-btn";
        if (ch.id === activeChannel.id) btn.classList.add("is-active");
        if (ch.unread > 0) btn.classList.add("has-unread");

        const left = document.createElement("span");
        left.className = "dc-channel-btn__left";
        if (ch.kind === "dm") {
          const av = document.createElement("span");
          av.className = "dc-mini-avatar";
          av.style.backgroundColor = ch.avatarColor || "#5865F2";
          av.textContent = ch.avatar || "U";
          const dot = document.createElement("span");
          dot.className = "dc-online-dot";
          av.appendChild(dot);
          left.appendChild(av);
        } else {
          const hash = document.createElement("span");
          hash.className = "dc-channel-hash";
          hash.textContent = "#";
          left.appendChild(hash);
        }
        const label = document.createElement("span");
        label.className = "dc-channel-btn__name";
        label.textContent = ch.name;
        left.appendChild(label);

        btn.appendChild(left);

        if (ch.unread > 0) {
          const badge = document.createElement("span");
          badge.className = "dc-unread-badge tabular-nums";
          badge.textContent = String(ch.unread);
          btn.appendChild(badge);
        }

        btn.addEventListener("click", () => {
          activeChannelId = ch.id;
          activeServer = ch.kind === "dm" ? "dm" : "club";
          ch.unread = 0;
          syncTaskbarBadge();
          render();
        });

        listWrap.appendChild(btn);
      }
    }

    addGroup(
      t.channelsHeading,
      channels.filter((c) => c.kind === "channel")
    );

    // Голосовой канал (интерактивное подключение как в настоящем Discord)
    const voiceHead = document.createElement("div");
    voiceHead.className = "dc-sidebar__heading";
    voiceHead.textContent = t.voiceHeading;
    listWrap.appendChild(voiceHead);

    const voiceBtn = document.createElement("button");
    voiceBtn.type = "button";
    voiceBtn.className = `dc-channel-btn ${inVoice ? "is-voice-connected" : ""}`;
    const vLeft = document.createElement("span");
    vLeft.className = "dc-channel-btn__left";
    vLeft.append(
      createIcon("volume2", { size: 15 }),
      document.createTextNode("Общий голос")
    );
    voiceBtn.appendChild(vLeft);
    if (inVoice) {
      const livePill = document.createElement("span");
      livePill.className = "dc-voice-pill";
      livePill.textContent = "LIVE";
      voiceBtn.appendChild(livePill);
    }
    voiceBtn.addEventListener("click", () => {
      inVoice = !inVoice;
      render();
    });
    listWrap.appendChild(voiceBtn);

    addGroup(
      t.dmsHeading,
      channels.filter((c) => c.kind === "dm")
    );

    // Нижняя панель пользователя Discord (#232428)
    const userPanel = document.createElement("div");
    userPanel.className = "dc-user-bar";

    const uInfo = document.createElement("div");
    uInfo.className = "dc-user-bar__info";
    const uAv = document.createElement("span");
    uAv.className = "dc-mini-avatar";
    uAv.style.backgroundColor = "#3B5BFF";
    uAv.textContent = (os.getPlayerName() || "У")[0].toUpperCase();
    const uDot = document.createElement("span");
    uDot.className = "dc-online-dot";
    uAv.appendChild(uDot);

    const uText = document.createElement("div");
    uText.className = "dc-user-bar__text";
    const uName = document.createElement("strong");
    uName.textContent = os.getPlayerName() || "Ученик";
    const uStatus = document.createElement("span");
    uStatus.textContent = inVoice ? "В голосовом канале" : t.onlineLabel;
    uText.append(uName, uStatus);
    uInfo.append(uAv, uText);

    const uCtrls = document.createElement("div");
    uCtrls.className = "dc-user-bar__ctrls";

    const micBtn = document.createElement("button");
    micBtn.type = "button";
    micBtn.className = `dc-ctrl-btn ${micMuted ? "is-off" : ""}`;
    micBtn.title = micMuted ? "Включить микрофон" : "Выключить микрофон";
    micBtn.setAttribute("aria-label", micBtn.title);
    micBtn.appendChild(createIcon(micMuted ? "volumeX" : "volume2", { size: 14 }));
    micBtn.addEventListener("click", () => {
      micMuted = !micMuted;
      render();
    });

    const gearBtn = document.createElement("button");
    gearBtn.type = "button";
    gearBtn.className = "dc-ctrl-btn";
    gearBtn.title = "Настройки защиты аккаунта";
    gearBtn.setAttribute("aria-label", gearBtn.title);
    gearBtn.appendChild(createIcon("settings", { size: 14 }));
    gearBtn.addEventListener("click", () => os.openApp("settings", { tab: "accounts" }));

    uCtrls.append(micBtn, gearBtn);
    userPanel.append(uInfo, uCtrls);

    sidebar.append(serverBar, listWrap, userPanel);

    // 3. Правая область сообщений (#313338)
    const chatPane = document.createElement("div");
    chatPane.className = "dc-chat";

    const chatHead = document.createElement("div");
    chatHead.className = "dc-chat__header";
    const headLeft = document.createElement("div");
    headLeft.className = "dc-chat__head-left";
    const headTitle = document.createElement("div");
    headTitle.className = "dc-chat__title";
    headTitle.textContent =
      activeChannel.kind === "channel" ? `# ${activeChannel.name}` : `@ ${activeChannel.name}`;
    const headTopic = document.createElement("div");
    headTopic.className = "dc-chat__topic";
    headTopic.textContent = activeChannel.topic;
    headLeft.append(headTitle, headTopic);

    const headTools = document.createElement("div");
    headTools.className = "dc-chat__tools";
    const membersToggle = document.createElement("button");
    membersToggle.type = "button";
    membersToggle.className = `dc-ctrl-btn ${showMembers ? "is-active" : ""}`;
    membersToggle.title = "Список участников";
    membersToggle.setAttribute("aria-label", "Список участников");
    membersToggle.appendChild(createIcon("user", { size: 15 }));
    membersToggle.addEventListener("click", () => {
      showMembers = !showMembers;
      render();
    });
    headTools.appendChild(membersToggle);

    chatHead.append(headLeft, headTools);

    const chatBodySplit = document.createElement("div");
    chatBodySplit.className = "dc-chat__split";

    const feedWrap = document.createElement("div");
    feedWrap.className = "dc-feed-wrap";

    const feed = document.createElement("div");
    feed.className = "dc-feed";

    for (const msg of activeChannel.messages) {
      const row = document.createElement("article");
      row.className = "dc-msg";
      if (msg.isCompromisedSelf) row.classList.add("dc-msg--alert");
      if (msg.deleted) row.classList.add("dc-msg--deleted");

      const avatar = document.createElement("div");
      avatar.className = "dc-msg__avatar";
      if (msg.avatarColor) avatar.style.backgroundColor = msg.avatarColor;
      avatar.textContent = msg.avatar;

      const body = document.createElement("div");
      body.className = "dc-msg__body";

      const meta = document.createElement("div");
      meta.className = "dc-msg__meta";
      const authorEl = document.createElement("strong");
      authorEl.className = "dc-msg__author";
      authorEl.textContent = msg.author;
      const timeEl = document.createElement("span");
      timeEl.className = "dc-msg__time tabular-nums";
      timeEl.textContent = `Сегодня, в ${msg.time}`;
      meta.append(authorEl, timeEl);

      body.appendChild(meta);

      if (msg.deleted) {
        const deletedNote = document.createElement("p");
        deletedNote.className = "dc-msg__deleted-text";
        deletedNote.textContent = t.statusDeleted;
        body.appendChild(deletedNote);
      } else {
        const textEl = document.createElement("p");
        textEl.className = "dc-msg__text";
        textEl.textContent = msg.text;
        body.appendChild(textEl);

        if (msg.linkId && SIM_LINKS[msg.linkId]) {
          const linkObj = SIM_LINKS[msg.linkId];
          const linkBtn = document.createElement("button");
          linkBtn.type = "button";
          linkBtn.className = "dc-attachment dc-attachment--link";
          linkBtn.setAttribute("translate", "no");
          linkBtn.append(
            createIcon("link", { size: 15 }),
            document.createTextNode(linkObj.url)
          );

          linkBtn.addEventListener("click", () => handleOpenMessage(msg));
          linkBtn.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            event.stopPropagation();
            showAttachmentContextMenu(event.clientX, event.clientY, "link", linkObj, msg);
          });
          linkBtn.addEventListener("keydown", (event) => {
            if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
              event.preventDefault();
              const r = linkBtn.getBoundingClientRect();
              showAttachmentContextMenu(r.left + 16, r.bottom + 4, "link", linkObj, msg);
            }
          });

          body.appendChild(linkBtn);
        }

        if (msg.fileId && SIM_FILES[msg.fileId]) {
          const fileObj = SIM_FILES[msg.fileId];
          const fileBtn = document.createElement("button");
          fileBtn.type = "button";
          fileBtn.className = "dc-attachment dc-attachment--file";

          const fileIcon = createIcon("file", { size: 18 });
          const fileInfo = document.createElement("span");
          fileInfo.className = "dc-attachment__info";
          const fileName = document.createElement("span");
          fileName.className = "dc-attachment__name";
          fileName.textContent = fileObj.name;
          const fileSize = document.createElement("span");
          fileSize.className = "dc-attachment__meta tabular-nums";
          fileSize.textContent = `${fileObj.sizeKb} КБ · ПКМ для проверки`;
          fileInfo.append(fileName, fileSize);

          fileBtn.append(fileIcon, fileInfo);

          fileBtn.addEventListener("click", () => handleOpenMessage(msg));
          fileBtn.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            event.stopPropagation();
            showAttachmentContextMenu(event.clientX, event.clientY, "file", fileObj, msg);
          });
          fileBtn.addEventListener("keydown", (event) => {
            if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
              event.preventDefault();
              const r = fileBtn.getBoundingClientRect();
              showAttachmentContextMenu(r.left + 16, r.bottom + 4, "file", fileObj, msg);
            }
          });

          body.appendChild(fileBtn);
        }

        if (msg.storyLinkUrl) {
          const sLinkBtn = document.createElement("button");
          sLinkBtn.type = "button";
          sLinkBtn.className = "dc-attachment dc-attachment--link";
          sLinkBtn.setAttribute("translate", "no");
          sLinkBtn.append(createIcon("link", { size: 15 }), document.createTextNode(msg.storyLinkUrl));
          sLinkBtn.addEventListener("click", () => {
            if (typeof msg.onStoryLinkClick === "function") msg.onStoryLinkClick();
          });
          body.appendChild(sLinkBtn);
        }

        if (Array.isArray(msg.storyActions) && msg.storyActions.length > 0 && !msg.storyStatus) {
          const actionBar = document.createElement("div");
          actionBar.className = "dc-msg__actions";
          for (const act of msg.storyActions) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dc-action-btn";
            btn.textContent = act.label;
            btn.addEventListener("click", () => act.onClick());
            actionBar.appendChild(btn);
          }
          body.appendChild(actionBar);
        } else if (msg.storyStatus) {
          const actionBar = document.createElement("div");
          actionBar.className = "dc-msg__actions";
          const pill = document.createElement("span");
          pill.className = "dc-status-pill";
          pill.textContent = msg.storyStatus;
          actionBar.appendChild(pill);
          body.appendChild(actionBar);
        }

        if (msg.eventId && !msg.isCompromisedSelf) {
          const actionBar = document.createElement("div");
          actionBar.className = "dc-msg__actions";

          const scanTarget =
            msg.fileId && SIM_FILES[msg.fileId]
              ? { kind: "file", target: SIM_FILES[msg.fileId] }
              : msg.linkId && SIM_LINKS[msg.linkId]
                ? { kind: "link", target: SIM_LINKS[msg.linkId] }
                : null;

          if (scanTarget) {
            const scanBtn = document.createElement("button");
            scanBtn.type = "button";
            scanBtn.className = "dc-action-btn dc-action-btn--accent";
            scanBtn.append(
              createIcon("shieldCheck", { size: 13 }),
              document.createTextNode(t.actionScan)
            );
            scanBtn.addEventListener("click", () => os.openApp("safecheck", scanTarget));
            actionBar.appendChild(scanBtn);
          }

          if (!msg.status) {
            const openBtn = document.createElement("button");
            openBtn.type = "button";
            openBtn.className = "dc-action-btn";
            openBtn.textContent = t.actionOpen;
            openBtn.addEventListener("click", () => handleOpenMessage(msg));

            const reportBtn = document.createElement("button");
            reportBtn.type = "button";
            reportBtn.className = "dc-action-btn dc-action-btn--warn";
            reportBtn.textContent = t.actionReport;
            reportBtn.addEventListener("click", () => handleReportMessage(msg));

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "dc-action-btn";
            delBtn.textContent = t.actionDelete;
            delBtn.addEventListener("click", () => handleDeleteMessage(msg));

            actionBar.append(openBtn, reportBtn, delBtn);
          } else {
            const statusPill = document.createElement("span");
            statusPill.className = "dc-status-pill";
            statusPill.textContent =
              msg.status === "reported"
                ? t.statusReported
                : msg.status === "opened"
                  ? t.statusOpened
                  : t.statusDeleted;
            actionBar.appendChild(statusPill);
          }

          body.appendChild(actionBar);
        }
      }

      row.append(avatar, body);
      feed.appendChild(row);
    }

    // Рабочая строка ввода сообщений (безопасно через textContent)
    const composerForm = document.createElement("form");
    composerForm.className = "dc-composer-form";
    const composerInput = document.createElement("input");
    composerInput.type = "text";
    composerInput.className = "dc-composer-input";
    composerInput.placeholder = t.composerPlaceholder.replace(
      "{channel}",
      activeChannel.kind === "channel" ? `#${activeChannel.name}` : activeChannel.name
    );
    composerInput.setAttribute("aria-label", "Написать сообщение в Discord");
    composerForm.appendChild(composerInput);

    composerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = composerInput.value.trim();
      if (!val) return;
      activeChannel.messages.push({
        id: `user-${Date.now()}`,
        author: os.getPlayerName() || "Вы",
        avatar: (os.getPlayerName() || "В")[0].toUpperCase(),
        avatarColor: "#3B5BFF",
        time: os.getGameTime(),
        text: val,
      });
      render();
    });

    feedWrap.append(feed, composerForm);
    chatBodySplit.appendChild(feedWrap);

    // 4. Панель участников справа (как в оригинальном Discord)
    if (showMembers && activeChannel.kind === "channel") {
      const members = document.createElement("aside");
      members.className = "dc-members";

      const mHead = document.createElement("div");
      mHead.className = "dc-sidebar__heading";
      mHead.textContent = t.membersHeading;
      members.appendChild(mHead);

      const memberList = [
        { name: os.getPlayerName() || "Вы", avatar: "В", color: "#3B5BFF", activity: "SafeCheck Academy" },
        { name: "Аня", avatar: "А", color: "#EC4899", activity: "Готовит презентацию" },
        { name: "Илья", avatar: "И", color: "#F59E0B", activity: "В игре" },
        { name: "Макс", avatar: "М", color: "#3B82F6", activity: "В сети" },
      ];

      for (const m of memberList) {
        const item = document.createElement("div");
        item.className = "dc-member";
        const av = document.createElement("span");
        av.className = "dc-mini-avatar";
        av.style.backgroundColor = m.color;
        av.textContent = m.avatar;
        const dot = document.createElement("span");
        dot.className = "dc-online-dot";
        av.appendChild(dot);

        const info = document.createElement("div");
        info.className = "dc-member__info";
        const n = document.createElement("span");
        n.className = "dc-member__name";
        n.textContent = m.name;
        const a = document.createElement("span");
        a.className = "dc-member__act";
        a.textContent = m.activity;
        info.append(n, a);

        item.append(av, info);
        members.appendChild(item);
      }

      chatBodySplit.appendChild(members);
    }

    chatPane.append(chatHead, chatBodySplit);
    rootEl.append(rail, sidebar, chatPane);

    requestAnimationFrame(() => {
      feed.scrollTop = feed.scrollHeight;
    });
  }

  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;

    if (payload?.channelId) {
      activeChannelId = payload.channelId;
      const target = channels.find((c) => c.id === activeChannelId);
      if (target) {
        activeServer = target.kind === "dm" ? "dm" : "club";
        target.unread = 0;
        syncTaskbarBadge();
      }
    } else {
      const unreadCh = channels.find((c) => c.unread > 0);
      if (unreadCh) {
        activeChannelId = unreadCh.id;
        activeServer = unreadCh.kind === "dm" ? "dm" : "club";
        unreadCh.unread = 0;
        syncTaskbarBadge();
      }
    }

    const existing = wm.getWindow("app-discord");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "dc-app";
    render();

    wm.openWindow({
      id: "app-discord",
      appId: "discord",
      winIcon: "discord",
      theme: "dark",
      title: t.windowTitle,
      width: 900,
      height: 540,
      minWidth: 520,
      minHeight: 360,
      content: rootEl,
      onClose: () => {
        rootEl = null;
      },
    });
  }

  function pushStoryMessage(opts) {
    let ch = channels.find((c) => c.id === opts.channelId);
    if (!ch) {
      ch = {
        id: opts.channelId,
        kind: "dm",
        name: opts.channelName || opts.author,
        topic: opts.topic || "Личные сообщения",
        avatar: opts.avatar || "?",
        avatarColor: opts.avatarColor || "#5865F2",
        unread: 0,
        messages: [],
      };
      channels.push(ch);
    }

    const msg = {
      id: opts.msgId || `story-dc-${Date.now()}`,
      author: opts.author,
      avatar: opts.avatar || "?",
      avatarColor: opts.avatarColor || "#5865F2",
      time: opts.time || os.getGameTime(),
      text: opts.text,
      storyLinkUrl: opts.linkUrl || "",
      onStoryLinkClick: opts.onLinkClick || null,
      storyActions: opts.actions || [],
      storyStatus: "",
      deleted: false,
    };
    ch.messages.push(msg);

    const win = os.getWindowManager()?.getWindow("app-discord");
    const viewing = Boolean(win && !win.isMinimized && activeChannelId === ch.id);
    if (!viewing) {
      ch.unread += 1;
      syncTaskbarBadge();
    }
    render();

    if (opts.notifyTitle) {
      os.notify({
        app: "Discord",
        title: opts.notifyTitle,
        message: opts.notifyBody || opts.text.slice(0, 90),
        winIcon: "discord",
        onClick: () => open({ channelId: ch.id }),
      });
    }
    return msg;
  }

  function addStoryFollowUp(channelId, opts) {
    const ch = channels.find((c) => c.id === channelId);
    if (!ch) return;
    // Скрываем кнопки на старом сообщении
    for (const m of ch.messages) {
      if (m.storyActions && m.storyActions.length > 0 && !m.storyStatus) {
        m.storyActions = [];
      }
    }
    if (opts.outText) {
      ch.messages.push({
        id: `story-dc-me-${Date.now()}`,
        author: os.getPlayerName() || "Вы",
        avatar: (os.getPlayerName() || "В")[0].toUpperCase(),
        avatarColor: "#3B5BFF",
        time: opts.time || os.getGameTime(),
        text: opts.outText,
      });
      render();
    }

    if (opts.replyText) {
      setTimeout(() => {
        ch.messages.push({
          id: `story-dc-rep-${Date.now()}`,
          author: opts.replyAuthor,
          avatar: opts.replyAvatar || "?",
          avatarColor: opts.replyColor || "#5865F2",
          time: opts.time || os.getGameTime(),
          text: opts.replyText,
          storyLinkUrl: opts.linkUrl || "",
          onStoryLinkClick: opts.onLinkClick || null,
          storyActions: opts.actions || [],
          storyStatus: "",
        });
        render();
      }, 550);
    }
  }

  function resolveStoryChannel(channelId, statusLabel) {
    const ch = channels.find((c) => c.id === channelId);
    if (!ch) return;
    for (const m of ch.messages) {
      if (m.storyActions && m.storyActions.length > 0) {
        m.storyActions = [];
        m.storyStatus = statusLabel || "Завершено";
      }
    }
    ch.unread = 0;
    syncTaskbarBadge();
    render();
  }

  os.registerApp("discord", (_api, payload) => open(payload));

  return {
    open,
    handleEvent,
    pushStoryMessage,
    addStoryFollowUp,
    resolveStoryChannel,
    getTotalUnread,
  };
}
