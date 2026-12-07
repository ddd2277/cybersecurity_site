/**
 * Аутентичная Почта Windows 11 (Outlook) внутри симуляции.
 *
 * 3-колоночная раскладка:
 * - Левая панель папок (Входящие, Отправленные, Спам, Удалённые) со счётчиком;
 * - Список писем с превью, временем и значком вложения;
 * - Область чтения с полным адресом отправителя, карточками вложений (учитывает показ
 *   расширений Windows — .pdf.exe маскируется под .pdf!), ссылками и кнопками SafeCheck / Спам.
 */

import { SIM_FILES, SIM_LINKS } from "../../../data/files.js";
import { getSimUI } from "../../../data/sim-ui.js";
import { createIcon as icon } from "../../icons.js";

function createWinIcon(name, { size = 20 } = {}) {
  const map = {
    mail: "mail",
    pdf: "fileText",
    exe: "terminal",
    zip: "archive",
    image: "image",
    doc: "fileText",
    file: "file",
  };
  return icon(map[name] || "file", size);
}

function getFileWinIconName(fileOrName) {
  const rawName = typeof fileOrName === "string" ? fileOrName : fileOrName?.name || "";
  const lower = rawName.toLowerCase();
  if (lower.endsWith(".exe")) return "exe";
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".zip") || lower.endsWith(".rar") || lower.endsWith(".7z")) return "zip";
  if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp")) {
    return "image";
  }
  if (lower.endsWith(".doc") || lower.endsWith(".docx") || lower.endsWith(".txt")) return "doc";
  return "file";
}

export function createMailApp({ os, events }) {
  const t = getSimUI().mail;

  const messages = t.initialMessages.map((m) => ({ ...m }));
  let activeFolder = "inbox";
  let selectedId = messages[0]?.id || null;
  /** @type {HTMLElement | null} */
  let rootEl = null;

  function getUnreadCount() {
    return messages.filter((m) => m.folder === "inbox" && m.unread).length;
  }

  function syncTaskbarBadge() {
    os.setAppBadge("mail", getUnreadCount());
  }

  function formatDisplayFileName(file) {
    if (!os.getShowExtensions() && file.name.toLowerCase().endsWith(".pdf.exe")) {
      return file.name.slice(0, -4); // Скрываем .exe, пока игрок не включит расширения!
    }
    return file.name;
  }

  function handleOpenAttachmentOrLink(mail) {
    if (mail.fileId && SIM_FILES[mail.fileId]) {
      const file = SIM_FILES[mail.fileId];
      os.addDownload(file);

      if (file.fromInternet && !file.signer) {
        os.showSmartScreenWarning(file, {
          onScan: () => os.openApp("safecheck", { kind: "file", target: file }),
          onRun: () => {
            if (mail.eventId) {
              events.resolveEvent(mail.eventId, "opened", { targetId: file.id });
            }
            mail.status = "opened";
            render();
          },
          onCancel: () => {},
        });
        return;
      }

      if (mail.eventId) {
        events.resolveEvent(mail.eventId, "opened", { targetId: file.id });
      }
      mail.status = "opened";
      os.openFilePreview(file);
      render();
      return;
    }

    if (mail.linkId && SIM_LINKS[mail.linkId]) {
      const link = SIM_LINKS[mail.linkId];
      if (mail.eventId) {
        events.resolveEvent(mail.eventId, "opened", { targetId: link.id });
      }
      mail.status = "opened";
      os.openBrowserLink(link, { eventId: mail.eventId, alreadyResolved: true });
      render();
    }
  }

  function handleSpam(mail) {
    if (mail.eventId) {
      events.resolveEvent(mail.eventId, "reported", {
        targetId: mail.fileId || mail.linkId || mail.eventId,
      });
    }
    mail.folder = "spam";
    mail.unread = false;
    mail.status = "reported";
    syncTaskbarBadge();
    render();
  }

  function handleDelete(mail) {
    if (mail.eventId) {
      events.resolveEvent(mail.eventId, "deleted", {
        targetId: mail.fileId || mail.linkId || mail.eventId,
      });
    }
    mail.folder = "trash";
    mail.unread = false;
    mail.status = "deleted";
    syncTaskbarBadge();
    render();
  }

  function handleEvent(simEvent) {
    const p = simEvent.payload;
    const mail = {
      id: `mail-evt-${simEvent.id}`,
      eventId: simEvent.id,
      folder: "inbox",
      fromName: p.fromName,
      fromEmail: p.fromEmail,
      subject: p.subject,
      time: os.getGameTime(),
      unread: true,
      body: p.body,
      fileId: p.fileId || null,
      linkId: p.linkId || null,
      status: null,
    };

    messages.unshift(mail);
    if (p.fileId && SIM_FILES[p.fileId]) {
      os.addDownload(SIM_FILES[p.fileId]);
    }
    syncTaskbarBadge();
    render();

    if (p.notifyTitle) {
      os.notify({
        app: "Почта",
        title: p.notifyTitle,
        message: p.notifyBody || p.subject,
        winIcon: "mail",
        onClick: () => open({ mailId: mail.id }),
      });
    }
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const folderItems = messages.filter((m) => m.folder === activeFolder);
    let selected = folderItems.find((m) => m.id === selectedId) || folderItems[0] || null;
    if (selected) {
      selectedId = selected.id;
      if (selected.unread) {
        selected.unread = false;
        syncTaskbarBadge();
      }
    }

    // 1. Папки слева
    const nav = document.createElement("aside");
    nav.className = "mail-folders";

    const acct = document.createElement("div");
    acct.className = "mail-acct";
    acct.append(createWinIcon("mail", { size: 20 }), document.createTextNode("student@school-edu.org"));
    nav.appendChild(acct);

    for (const f of t.folders) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mail-folder-btn ${activeFolder === f.id ? "is-active" : ""}`;
      const lbl = document.createElement("span");
      lbl.textContent = f.label;
      btn.appendChild(lbl);

      const cnt =
        f.id === "inbox"
          ? messages.filter((m) => m.folder === "inbox" && m.unread).length
          : messages.filter((m) => m.folder === f.id).length;
      if (cnt > 0) {
        const badge = document.createElement("span");
        badge.className = "mail-folder-btn__count tabular-nums";
        badge.textContent = String(cnt);
        btn.appendChild(badge);
      }

      btn.addEventListener("click", () => {
        activeFolder = f.id;
        selectedId = null;
        render();
      });
      nav.appendChild(btn);
    }

    // 2. Список писем
    const listPane = document.createElement("div");
    listPane.className = "mail-list";

    if (folderItems.length === 0) {
      const emp = document.createElement("p");
      emp.className = "mail-empty";
      emp.textContent = "В этой папке пока пусто.";
      listPane.appendChild(emp);
    } else {
      for (const m of folderItems) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = `mail-row ${m.id === selected?.id ? "is-active" : ""} ${m.unread ? "is-unread" : ""}`;

        const top = document.createElement("div");
        top.className = "mail-row__top";
        const from = document.createElement("strong");
        from.textContent = m.fromName;
        const time = document.createElement("span");
        time.className = "tabular-nums";
        time.textContent = m.time;
        top.append(from, time);

        const subj = document.createElement("div");
        subj.className = "mail-row__subj";
        subj.textContent = m.subject;

        const snip = document.createElement("div");
        snip.className = "mail-row__snip";
        snip.textContent = m.fileId ? `📎 Вложение · ${m.body}` : m.body;

        item.append(top, subj, snip);
        item.addEventListener("click", () => {
          selectedId = m.id;
          m.unread = false;
          syncTaskbarBadge();
          render();
        });
        listPane.appendChild(item);
      }
    }

    // 3. Область чтения
    const readPane = document.createElement("div");
    readPane.className = "mail-read";

    if (!selected) {
      const emp = document.createElement("p");
      emp.className = "mail-empty";
      emp.textContent = "Выберите письмо для просмотра.";
      readPane.appendChild(emp);
    } else {
      const subj = document.createElement("h2");
      subj.className = "mail-read__subj";
      subj.textContent = selected.subject;

      const senderBox = document.createElement("div");
      senderBox.className = "mail-sender";
      const av = document.createElement("span");
      av.className = "mail-sender__av";
      av.textContent = selected.fromName[0].toUpperCase();

      const meta = document.createElement("div");
      meta.className = "mail-sender__meta";
      const name = document.createElement("strong");
      name.textContent = selected.fromName;
      const addr = document.createElement("span");
      addr.className = "mail-sender__email";
      addr.setAttribute("translate", "no");
      addr.textContent = `<${selected.fromEmail}> · ${selected.time}`;
      meta.append(name, addr);
      senderBox.append(av, meta);

      const body = document.createElement("p");
      body.className = "mail-read__body";
      body.textContent = selected.body;

      readPane.append(subj, senderBox, body);

      if (selected.isStory) {
        if (selected.storyLinkUrl) {
          const linkBtn = document.createElement("button");
          linkBtn.type = "button";
          linkBtn.className = "mail-link-card";
          linkBtn.setAttribute("translate", "no");
          linkBtn.append(icon("link", 15), document.createTextNode(selected.storyLinkUrl));
          linkBtn.addEventListener("click", () => {
            if (typeof selected.onStoryLinkClick === "function") selected.onStoryLinkClick();
          });
          readPane.appendChild(linkBtn);
        }

        if (selected.afterLinkText) {
          const afterP = document.createElement("p");
          afterP.className = "mail-read__body";
          afterP.textContent = selected.afterLinkText;
          readPane.appendChild(afterP);
        }

        if (selected.fileId && SIM_FILES[selected.fileId]) {
          const fileObj = SIM_FILES[selected.fileId];
          const att = document.createElement("button");
          att.type = "button";
          att.className = "mail-att-card";
          att.appendChild(createWinIcon(getFileWinIconName(fileObj.name), { size: 28 }));

          const info = document.createElement("span");
          info.className = "mail-att-card__info";
          const fn = document.createElement("strong");
          fn.setAttribute("translate", "no");
          fn.textContent = formatDisplayFileName(fileObj);
          const fs = document.createElement("span");
          fs.className = "tabular-nums";
          fs.textContent = `${(fileObj.sizeKb / 1024).toFixed(1)} МБ · Нажмите, чтобы открыть`;
          info.append(fn, fs);
          att.appendChild(info);

          att.addEventListener("click", () => {
            if (typeof selected.onStoryFileClick === "function") selected.onStoryFileClick(fileObj);
          });
          att.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            e.stopPropagation();
            os.openPropertiesWindow(fileObj);
          });
          readPane.appendChild(att);
        }

        const bar = document.createElement("div");
        bar.className = "mail-actions";
        if (Array.isArray(selected.storyActions) && selected.storyActions.length > 0 && !selected.storyStatus) {
          for (const act of selected.storyActions) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn--secondary btn--sm";
            btn.textContent = act.label;
            btn.addEventListener("click", () => act.onClick());
            bar.appendChild(btn);
          }
        } else if (selected.storyStatus) {
          const pill = document.createElement("span");
          pill.className = "badge badge--info";
          pill.textContent = selected.storyStatus;
          bar.appendChild(pill);
        }
        readPane.appendChild(bar);
      } else if (selected.fileId && SIM_FILES[selected.fileId]) {
        const fileObj = SIM_FILES[selected.fileId];
        const att = document.createElement("button");
        att.type = "button";
        att.className = "mail-att-card";
        att.appendChild(
          createWinIcon(getFileWinIconName(fileObj, os.getShowExtensions()), { size: 30 })
        );
        const info = document.createElement("span");
        info.className = "mail-att-card__info";
        const fn = document.createElement("strong");
        fn.textContent = formatDisplayFileName(fileObj);
        const fs = document.createElement("span");
        fs.className = "tabular-nums";
        fs.textContent = `${fileObj.sizeKb} КБ · ПКМ → SafeCheck / Свойства`;
        info.append(fn, fs);
        att.appendChild(info);

        att.addEventListener("click", () => handleOpenAttachmentOrLink(selected));
        att.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          e.stopPropagation();
          os.openContextMenu(e.clientX, e.clientY, {
            kind: "file",
            target: fileObj,
            onOpen: () => handleOpenAttachmentOrLink(selected),
            onScan: () => os.openApp("safecheck", { kind: "file", target: fileObj }),
            onDelete: () => handleDelete(selected),
            onProperties: () => os.openPropertiesWindow(fileObj),
          });
        });
        readPane.appendChild(att);
      }

      if (selected.linkId && SIM_LINKS[selected.linkId]) {
        const linkObj = SIM_LINKS[selected.linkId];
        const linkBtn = document.createElement("button");
        linkBtn.type = "button";
        linkBtn.className = "mail-link-card";
        linkBtn.setAttribute("translate", "no");
        linkBtn.append(icon("link", 15), document.createTextNode(linkObj.url));
        linkBtn.addEventListener("click", () => handleOpenAttachmentOrLink(selected));
        linkBtn.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          e.stopPropagation();
          os.openContextMenu(e.clientX, e.clientY, {
            kind: "link",
            target: linkObj,
            onOpen: () => handleOpenAttachmentOrLink(selected),
            onScan: () => os.openApp("safecheck", { kind: "link", target: linkObj }),
            onDelete: () => handleDelete(selected),
          });
        });
        readPane.appendChild(linkBtn);
      }

      if (selected.eventId) {
        const bar = document.createElement("div");
        bar.className = "mail-actions";

        const scanTarget =
          selected.fileId && SIM_FILES[selected.fileId]
            ? { kind: "file", target: SIM_FILES[selected.fileId] }
            : selected.linkId && SIM_LINKS[selected.linkId]
              ? { kind: "link", target: SIM_LINKS[selected.linkId] }
              : null;

        if (scanTarget) {
          const scanBtn = document.createElement("button");
          scanBtn.type = "button";
          scanBtn.className = "btn btn--primary btn--sm";
          scanBtn.append(
            icon("shieldCheck", 14),
            document.createTextNode("Проверить в SafeCheck")
          );
          scanBtn.addEventListener("click", () => os.openApp("safecheck", scanTarget));
          bar.appendChild(scanBtn);
        }

        if (!selected.status) {
          const openBtn = document.createElement("button");
          openBtn.type = "button";
          openBtn.className = "btn btn--secondary btn--sm";
          openBtn.textContent = "Открыть";
          openBtn.addEventListener("click", () => handleOpenAttachmentOrLink(selected));

          const spamBtn = document.createElement("button");
          spamBtn.type = "button";
          spamBtn.className = "btn btn--secondary btn--sm";
          spamBtn.textContent = "В спам / Пожаловаться";
          spamBtn.addEventListener("click", () => handleSpam(selected));

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn btn--secondary btn--sm";
          delBtn.textContent = "Удалить";
          delBtn.addEventListener("click", () => handleDelete(selected));

          bar.append(openBtn, spamBtn, delBtn);
        } else {
          const pill = document.createElement("span");
          pill.className = "badge badge--info";
          pill.textContent =
            selected.status === "reported"
              ? "Отправлено в спам"
              : selected.status === "opened"
                ? "Открыто"
                : "Удалено";
          bar.appendChild(pill);
        }

        readPane.appendChild(bar);
      }
    }

    rootEl.append(nav, listPane, readPane);
  }

  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;

    if (payload?.mailId) {
      activeFolder = "inbox";
      selectedId = payload.mailId;
      const target = messages.find((m) => m.id === selectedId);
      if (target) {
        target.unread = false;
        syncTaskbarBadge();
      }
    } else {
      const unreadMail = messages.find((m) => m.folder === "inbox" && m.unread);
      if (unreadMail) {
        activeFolder = "inbox";
        selectedId = unreadMail.id;
        unreadMail.unread = false;
        syncTaskbarBadge();
      }
    }

    const existing = wm.getWindow("app-mail");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "mail-app";
    render();

    wm.openWindow({
      id: "app-mail",
      appId: "mail",
      winIcon: "mail",
      title: t.windowTitle,
      width: 880,
      height: 520,
      minWidth: 520,
      minHeight: 360,
      content: rootEl,
      onClose: () => {
        rootEl = null;
      },
    });
  }

  function pushStoryMail(opts) {
    const mail = {
      id: opts.mailId || `story-mail-${Date.now()}`,
      isStory: true,
      folder: "inbox",
      fromName: opts.fromName,
      fromEmail: opts.fromEmail,
      subject: opts.subject,
      time: opts.time || os.getGameTime(),
      unread: true,
      body: opts.body,
      storyLinkUrl: opts.linkUrl || "",
      onStoryLinkClick: opts.onLinkClick || null,
      afterLinkText: opts.afterLinkText || "",
      fileId: opts.fileId || null,
      onStoryFileClick: opts.onFileClick || null,
      storyActions: opts.actions || [],
      storyStatus: "",
    };

    messages.unshift(mail);
    if (opts.fileId && SIM_FILES[opts.fileId]) {
      os.addDownload(SIM_FILES[opts.fileId]);
    }
    syncTaskbarBadge();
    render();

    if (opts.notifyTitle) {
      os.notify({
        app: "Почта",
        title: opts.notifyTitle,
        message: opts.notifyBody || opts.subject,
        winIcon: "mail",
        onClick: () => open({ mailId: mail.id }),
      });
    }
    return mail;
  }

  function resolveStoryMail(mailId, statusLabel, moveToFolder = null) {
    const target = messages.find((m) => m.id === mailId);
    if (!target) return;
    target.storyActions = [];
    target.storyStatus = statusLabel || "Готово";
    target.unread = false;
    if (moveToFolder) {
      target.folder = moveToFolder;
    }
    syncTaskbarBadge();
    render();
  }

  os.subscribeState(() => render());
  os.registerApp("mail", (_api, payload) => open(payload));

  return {
    open,
    handleEvent,
    pushStoryMail,
    resolveStoryMail,
    getUnreadCount,
  };
}
