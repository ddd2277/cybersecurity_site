/**
 * Аутентичный Telegram Desktop внутри симуляции Windows 11.
 *
 * 1-в-1 структура оригинального Telegram Desktop (тёмная сине-сланцевая тема #17212B / #0E1621):
 * - Левая рейка папок (Все, Личные, Чаты);
 * - Панель чатов с живым поиском, цветными аватарами, превью последнего сообщения и синими счётчиками;
 * - Основное окно чата с входящими (#182533) и исходящими (#2B5278) пузырями, двойными галочками ✓✓,
 *   карточками вложений (APK/фото) с ПКМ и SafeCheck, и рабочим полем отправки сообщений.
 */

import { SIM_FILES, SIM_LINKS } from "../../../data/files.js";
import { getSimUI } from "../../../data/sim-ui.js";
import { createIcon } from "../../icons.js";

export function createMessengerApp({ os, events }) {
  const t = getSimUI().telegram;

  const chats = t.initialChats.map((c) => ({
    ...c,
    unread: 0,
    messages: c.messages.map((m) => ({ ...m })),
  }));

  let activeChatId = chats[1]?.id || chats[0].id; // Мама или Избранное по умолчанию
  let activeFolder = "all";
  let searchQuery = "";
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function getTotalUnread() {
    return chats.reduce((sum, c) => sum + c.unread, 0);
  }

  function syncTaskbarBadge() {
    os.setAppBadge("messenger", getTotalUnread());
  }

  function handleOpenMsg(msg) {
    if (msg.deleted) return;

    if (msg.fileId && SIM_FILES[msg.fileId]) {
      const file = SIM_FILES[msg.fileId];
      os.addDownload(file);

      // Неподписанный APK / исполняемый файл вызывает SmartScreen / предупреждение
      if (file.malicious || (file.fromInternet && !file.signer && file.name.endsWith(".apk"))) {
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

  function handleReportMsg(msg) {
    if (msg.deleted || !msg.eventId) return;
    events.resolveEvent(msg.eventId, "reported", {
      targetId: msg.fileId || msg.linkId || msg.eventId,
    });
    msg.status = "reported";
    render();
  }

  function handleDeleteMsg(msg) {
    if (msg.deleted) return;
    if (msg.eventId) {
      events.resolveEvent(msg.eventId, "deleted", {
        targetId: msg.fileId || msg.linkId || msg.eventId,
      });
    }
    msg.deleted = true;
    msg.status = "deleted";
    render();
  }

  function showFileMenu(x, y, file, msg) {
    os.openContextMenu(x, y, {
      kind: "file",
      target: file,
      onOpen: () => handleOpenMsg(msg),
      onScan: () => os.openApp("safecheck", { kind: "file", target: file }),
      onDelete: msg.eventId ? () => handleDeleteMsg(msg) : undefined,
      onProperties: () => os.openPropertiesWindow(file),
    });
  }

  function handleEvent(simEvent) {
    const p = simEvent.payload;
    let chat = chats.find((c) => c.id === p.chatId);
    if (!chat) {
      chat = {
        id: p.chatId || `tg-${simEvent.id}`,
        name: p.author || "Неизвестный",
        avatar: (p.author || "?")[0].toUpperCase(),
        color: "#0EA5E9",
        folder: "personal",
        subtitle: "в сети",
        unread: 0,
        messages: [],
      };
      chats.unshift(chat);
    }

    const newMsg = {
      id: `tg-evt-${simEvent.id}`,
      eventId: simEvent.id,
      out: false,
      author: p.author || chat.name,
      time: os.getGameTime(),
      text: p.text,
      fileId: p.fileId || null,
      linkId: p.linkId || null,
      status: null,
      deleted: false,
    };

    chat.messages.push(newMsg);
    if (p.fileId && SIM_FILES[p.fileId]) {
      os.addDownload(SIM_FILES[p.fileId]);
    }

    const win = os.getWindowManager()?.getWindow("app-messenger");
    const isViewing = Boolean(win && !win.isMinimized && activeChatId === chat.id);
    if (!isViewing) {
      chat.unread += 1;
      syncTaskbarBadge();
    }

    render();

    if (p.notifyTitle) {
      os.notify({
        app: "Telegram",
        title: p.notifyTitle,
        message: p.notifyBody || p.text,
        winIcon: "messenger",
        onClick: () => open({ chatId: chat.id }),
      });
    }
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

    // 1. Рейка папок Telegram слева (#0E1621)
    const foldersRail = document.createElement("nav");
    foldersRail.className = "tg-folders";
    foldersRail.setAttribute("aria-label", "Папки Telegram");

    for (const f of t.folders) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tg-folder-btn ${activeFolder === f.id ? "is-active" : ""}`;
      btn.append(
        createIcon(f.id === "all" ? "messageCircle" : f.id === "personal" ? "user" : "folder", {
          size: 18,
        })
      );
      const lbl = document.createElement("span");
      lbl.textContent = f.label;
      btn.appendChild(lbl);
      btn.addEventListener("click", () => {
        activeFolder = f.id;
        render();
      });
      foldersRail.appendChild(btn);
    }

    // 2. Список чатов (#17212B)
    const chatListPane = document.createElement("aside");
    chatListPane.className = "tg-sidebar";

    const searchWrap = document.createElement("div");
    searchWrap.className = "tg-search";
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "tg-search__input";
    searchInput.placeholder = t.searchPlaceholder;
    searchInput.value = searchQuery;
    searchInput.setAttribute("aria-label", "Поиск чатов Telegram");
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      renderChatListItems();
    });
    searchWrap.appendChild(searchInput);

    const chatListScroll = document.createElement("div");
    chatListScroll.className = "tg-chat-list";

    function renderChatListItems() {
      chatListScroll.replaceChildren();
      const q = searchQuery.trim().toLowerCase();
      const visible = chats.filter((c) => {
        if (activeFolder !== "all" && c.folder !== activeFolder) return false;
        if (q && !c.name.toLowerCase().includes(q)) return false;
        return true;
      });

      for (const c of visible) {
        const last = c.messages[c.messages.length - 1];
        const row = document.createElement("button");
        row.type = "button";
        row.className = `tg-chat-item ${c.id === activeChat.id ? "is-active" : ""}`;

        const av = document.createElement("span");
        av.className = "tg-avatar";
        av.style.backgroundColor = c.color;
        av.textContent = c.avatar;

        const body = document.createElement("div");
        body.className = "tg-chat-item__body";

        const top = document.createElement("div");
        top.className = "tg-chat-item__top";
        const nameEl = document.createElement("strong");
        nameEl.textContent = c.name;
        const timeEl = document.createElement("span");
        timeEl.className = "tg-chat-item__time tabular-nums";
        timeEl.textContent = last?.time || "";
        top.append(nameEl, timeEl);

        const bottom = document.createElement("div");
        bottom.className = "tg-chat-item__bottom";
        const preview = document.createElement("span");
        preview.className = "tg-chat-item__preview";
        preview.textContent = last?.deleted
          ? "Сообщение удалено"
          : last?.fileId && SIM_FILES[last.fileId]
            ? `📎 ${SIM_FILES[last.fileId].name}`
            : last?.text || "";
        bottom.appendChild(preview);

        if (c.unread > 0) {
          const badge = document.createElement("span");
          badge.className = "tg-unread-badge tabular-nums";
          badge.textContent = String(c.unread);
          bottom.appendChild(badge);
        }

        body.append(top, bottom);
        row.append(av, body);

        row.addEventListener("click", () => {
          activeChatId = c.id;
          c.unread = 0;
          syncTaskbarBadge();
          render();
        });

        chatListScroll.appendChild(row);
      }
    }

    renderChatListItems();
    chatListPane.append(searchWrap, chatListScroll);

    // 3. Основная область переписки Telegram (#0E1621)
    const mainPane = document.createElement("div");
    mainPane.className = "tg-main";

    const header = document.createElement("div");
    header.className = "tg-header";
    const hInfo = document.createElement("div");
    hInfo.className = "tg-header__info";
    const hName = document.createElement("strong");
    hName.textContent = activeChat.name;
    const hSub = document.createElement("span");
    hSub.textContent = activeChat.subtitle;
    hInfo.append(hName, hSub);
    header.appendChild(hInfo);

    const feed = document.createElement("div");
    feed.className = "tg-feed";

    for (const msg of activeChat.messages) {
      const wrap = document.createElement("div");
      wrap.className = `tg-bubble-row ${msg.out ? "is-out" : "is-in"}`;

      const bubble = document.createElement("div");
      bubble.className = `tg-bubble ${msg.out ? "tg-bubble--out" : "tg-bubble--in"}`;

      if (msg.deleted) {
        const del = document.createElement("p");
        del.className = "tg-bubble__deleted";
        del.textContent = "Сообщение удалено";
        bubble.appendChild(del);
      } else {
        if (!msg.out && activeChat.folder === "groups" && msg.author) {
          const auth = document.createElement("div");
          auth.className = "tg-bubble__author";
          auth.textContent = msg.author;
          bubble.appendChild(auth);
        }

        const txt = document.createElement("p");
        txt.className = "tg-bubble__text";
        txt.textContent = msg.text;
        bubble.appendChild(txt);

        if (msg.storyLinkUrl) {
          const linkBtn = document.createElement("button");
          linkBtn.type = "button";
          linkBtn.className = "dc-attachment dc-attachment--link";
          linkBtn.setAttribute("translate", "no");
          linkBtn.append(createIcon("link", { size: 14 }), document.createTextNode(msg.storyLinkUrl));
          linkBtn.addEventListener("click", () => {
            if (typeof msg.onStoryLinkClick === "function") msg.onStoryLinkClick();
          });
          bubble.appendChild(linkBtn);
        }

        if (msg.afterLinkText) {
          const afterTxt = document.createElement("p");
          afterTxt.className = "tg-bubble__text";
          afterTxt.textContent = msg.afterLinkText;
          bubble.appendChild(afterTxt);
        }

        // Вложение в стиле Telegram (круглая синяя кнопка файла + имя + размер)
        if (msg.fileId && SIM_FILES[msg.fileId]) {
          const fileObj = SIM_FILES[msg.fileId];
          const card = document.createElement("button");
          card.type = "button";
          card.className = "tg-file-card";

          const circle = document.createElement("span");
          circle.className = "tg-file-card__circle";
          circle.appendChild(createIcon("file", { size: 18 }));

          const meta = document.createElement("span");
          meta.className = "tg-file-card__meta";
          const fn = document.createElement("strong");
          fn.setAttribute("translate", "no");
          fn.textContent = fileObj.name;
          const fs = document.createElement("span");
          fs.className = "tabular-nums";
          fs.textContent = msg.isStory ? `${fileObj.sizeKb} КБ · PDF` : `${fileObj.sizeKb} КБ · ПКМ → SafeCheck`;
          meta.append(fn, fs);

          card.append(circle, meta);
          card.addEventListener("click", () => {
            if (msg.isStory && typeof msg.onStoryFileClick === "function") {
              msg.onStoryFileClick(fileObj);
            } else {
              handleOpenMsg(msg);
            }
          });
          card.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (msg.isStory) {
              os.openPropertiesWindow(fileObj);
            } else {
              showFileMenu(e.clientX, e.clientY, fileObj, msg);
            }
          });
          bubble.appendChild(card);
        }

        if (Array.isArray(msg.storyActions) && msg.storyActions.length > 0 && !msg.storyStatus) {
          const acts = document.createElement("div");
          acts.className = "tg-bubble__actions";
          for (const act of msg.storyActions) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dc-action-btn";
            btn.textContent = act.label;
            btn.addEventListener("click", () => act.onClick());
            acts.appendChild(btn);
          }
          bubble.appendChild(acts);
        } else if (msg.storyStatus) {
          const acts = document.createElement("div");
          acts.className = "tg-bubble__actions";
          const pill = document.createElement("span");
          pill.className = "dc-status-pill";
          pill.textContent = msg.storyStatus;
          acts.appendChild(pill);
          bubble.appendChild(acts);
        }

        if (msg.eventId) {
          const acts = document.createElement("div");
          acts.className = "tg-bubble__actions";

          if (msg.fileId && SIM_FILES[msg.fileId]) {
            const scanBtn = document.createElement("button");
            scanBtn.type = "button";
            scanBtn.className = "dc-action-btn dc-action-btn--accent";
            scanBtn.append(
              createIcon("shieldCheck", { size: 13 }),
              document.createTextNode("Проверить в SafeCheck")
            );
            scanBtn.addEventListener("click", () =>
              os.openApp("safecheck", { kind: "file", target: SIM_FILES[msg.fileId] })
            );
            acts.appendChild(scanBtn);
          }

          if (!msg.status) {
            const openBtn = document.createElement("button");
            openBtn.type = "button";
            openBtn.className = "dc-action-btn";
            openBtn.textContent = "Открыть";
            openBtn.addEventListener("click", () => handleOpenMsg(msg));

            const repBtn = document.createElement("button");
            repBtn.type = "button";
            repBtn.className = "dc-action-btn dc-action-btn--warn";
            repBtn.textContent = "Пожаловаться";
            repBtn.addEventListener("click", () => handleReportMsg(msg));

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "dc-action-btn";
            delBtn.textContent = "Удалить";
            delBtn.addEventListener("click", () => handleDeleteMsg(msg));

            acts.append(openBtn, repBtn, delBtn);
          } else {
            const pill = document.createElement("span");
            pill.className = "dc-status-pill";
            pill.textContent =
              msg.status === "reported"
                ? "Жалоба отправлена"
                : msg.status === "opened"
                  ? "Открыто"
                  : "Удалено";
            acts.appendChild(pill);
          }

          bubble.appendChild(acts);
        }

        const foot = document.createElement("div");
        foot.className = "tg-bubble__foot tabular-nums";
        foot.textContent = msg.out ? `${msg.time} ✓✓` : msg.time;
        bubble.appendChild(foot);
      }

      wrap.appendChild(bubble);
      feed.appendChild(wrap);
    }

    // Рабочая строка ввода Telegram
    const composer = document.createElement("form");
    composer.className = "tg-composer";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "tg-composer__input";
    input.placeholder = t.composerPlaceholder;
    input.setAttribute("aria-label", "Написать сообщение в Telegram");

    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "tg-composer__send";
    sendBtn.setAttribute("aria-label", "Отправить");
    sendBtn.appendChild(createIcon("send", { size: 17 }));

    composer.append(input, sendBtn);
    composer.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      activeChat.messages.push({
        id: `tg-me-${Date.now()}`,
        out: true,
        time: os.getGameTime(),
        text: val,
      });
      render();
    });

    mainPane.append(header, feed, composer);
    rootEl.append(foldersRail, chatListPane, mainPane);

    requestAnimationFrame(() => {
      feed.scrollTop = feed.scrollHeight;
    });
  }

  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;

    if (payload?.chatId) {
      activeChatId = payload.chatId;
      const target = chats.find((c) => c.id === activeChatId);
      if (target) {
        target.unread = 0;
        syncTaskbarBadge();
      }
    } else {
      const unreadChat = chats.find((c) => c.unread > 0);
      if (unreadChat) {
        activeChatId = unreadChat.id;
        unreadChat.unread = 0;
        syncTaskbarBadge();
      }
    }

    const existing = wm.getWindow("app-messenger");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "tg-app";
    render();

    wm.openWindow({
      id: "app-messenger",
      appId: "messenger",
      winIcon: "messenger",
      theme: "dark",
      title: t.windowTitle,
      width: 860,
      height: 520,
      minWidth: 500,
      minHeight: 360,
      content: rootEl,
      onClose: () => {
        rootEl = null;
      },
    });
  }

  function pushStoryMessage(opts) {
    let chat = chats.find((c) => c.id === opts.chatId);
    if (!chat) {
      chat = {
        id: opts.chatId,
        name: opts.chatName,
        avatar: opts.avatar || "?",
        color: opts.color || "#0EA5E9",
        folder: opts.folder || "personal",
        subtitle: opts.subtitle || "в сети",
        unread: 0,
        messages: [],
      };
      chats.unshift(chat);
    }

    const msg = {
      id: opts.msgId || `story-tg-${Date.now()}`,
      isStory: true,
      out: false,
      author: opts.author || chat.name,
      time: opts.time || os.getGameTime(),
      text: opts.text,
      storyLinkUrl: opts.linkUrl || "",
      onStoryLinkClick: opts.onLinkClick || null,
      afterLinkText: opts.afterLinkText || "",
      fileId: opts.fileId || null,
      onStoryFileClick: opts.onFileClick || null,
      storyActions: opts.actions || [],
      storyStatus: "",
      deleted: false,
    };
    chat.messages.push(msg);

    if (opts.fileId && SIM_FILES[opts.fileId]) {
      os.addDownload(SIM_FILES[opts.fileId]);
    }

    const win = os.getWindowManager()?.getWindow("app-messenger");
    const viewing = Boolean(win && !win.isMinimized && activeChatId === chat.id);
    if (!viewing) {
      chat.unread += 1;
      syncTaskbarBadge();
    }
    render();

    if (opts.notifyTitle) {
      os.notify({
        app: "Telegram",
        title: opts.notifyTitle,
        message: opts.notifyBody || opts.text.slice(0, 90),
        winIcon: "messenger",
        onClick: () => open({ chatId: chat.id }),
      });
    }
    return msg;
  }

  function addStoryFollowUp(chatId, opts) {
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    for (const m of chat.messages) {
      if (m.storyActions && m.storyActions.length > 0 && !m.storyStatus) {
        m.storyActions = [];
      }
    }
    if (opts.outText) {
      chat.messages.push({
        id: `story-tg-me-${Date.now()}`,
        out: true,
        time: opts.time || os.getGameTime(),
        text: opts.outText,
      });
      render();
    }
    if (opts.replyText) {
      setTimeout(() => {
        chat.messages.push({
          id: `story-tg-rep-${Date.now()}`,
          isStory: true,
          out: false,
          author: opts.replyAuthor || chat.name,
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

  function resolveStoryChat(chatId, statusLabel, { deleteLast = false, postOutMessage = "" } = {}) {
    const chat = chats.find((c) => c.id === chatId);
    if (!chat) return;
    for (const m of chat.messages) {
      if (m.storyActions && m.storyActions.length > 0) {
        m.storyActions = [];
        m.storyStatus = statusLabel || "Завершено";
        if (deleteLast) m.deleted = true;
      }
    }
    if (postOutMessage) {
      chat.messages.push({
        id: `story-tg-act-${Date.now()}`,
        out: true,
        time: os.getGameTime(),
        text: postOutMessage,
      });
    }
    chat.unread = 0;
    syncTaskbarBadge();
    render();
  }

  os.registerApp("messenger", (_api, payload) => open(payload));

  return {
    open,
    handleEvent,
    pushStoryMessage,
    addStoryFollowUp,
    resolveStoryChat,
    getTotalUnread,
  };
}
