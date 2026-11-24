/**
 * Аутентичный Проводник Windows 11 (File Explorer + Корзина).
 *
 * Особенности 1-в-1:
 * - Верхняя командная панель Windows 11 (Проверить в SafeCheck, Свойства, Удалить,
 *   живой переключатель «Расширения имён файлов»);
 * - Адресная строка с «хлебными крошками» (Этот компьютер › Загрузки) и быстрый поиск;
 * - Левая панель навигации: Рабочий стол, Загрузки, Документы, Изображения, Корзина, Диск (C:);
 * - Скрытие расширений по умолчанию (showExtensions=false маскирует .pdf.exe под .pdf!);
 * - Полная работа с Корзиной (просмотр, восстановление, очистка) и контекстным меню ПКМ.
 */

import { createIcon } from "../../icons.js";
import { createWinIcon, getFileWinIconName } from "../winIcons.js";

export function createExplorerApp({ os }) {
  let activeFolder = "downloads"; // "desktop" | "downloads" | "docs" | "pictures" | "recycle"
  let selectedFileId = null;
  let searchQuery = "";
  /** @type {HTMLElement | null} */
  let rootEl = null;

  const FOLDERS = [
    { id: "desktop", label: "Рабочий стол", icon: "monitor" },
    { id: "downloads", label: "Загрузки", icon: "download" },
    { id: "docs", label: "Документы", icon: "fileText" },
    { id: "pictures", label: "Изображения", icon: "folder" },
    { id: "recycle", label: "Корзина", icon: "trash" },
  ];

  function getFilesForFolder(folderId) {
    if (folderId === "recycle") return os.getRecycleBin();
    const all = os.getAllExplorerFiles();
    return all.filter((f) => {
      const loc = (f.location || "Загрузки").toLowerCase();
      if (folderId === "desktop") return loc.includes("рабочий");
      if (folderId === "downloads") return loc.includes("загруз");
      if (folderId === "docs") return loc.includes("докум");
      if (folderId === "pictures") return loc.includes("изображ");
      return false;
    });
  }

  function formatDisplayName(file) {
    const showExt = os.getShowExtensions();
    if (showExt) return file.name;
    // Windows скрывает известные расширения (.txt, .pdf, .exe, .jpg, .zip)
    const idx = file.name.lastIndexOf(".");
    if (idx > 0) {
      return file.name.slice(0, idx);
    }
    return file.name;
  }

  function formatDisplayType(file) {
    const showExt = os.getShowExtensions();
    if (!showExt && file.name.toLowerCase().endsWith(".pdf.exe")) {
      return "Приложение";
    }
    return file.realType || "Файл";
  }

  function openFileFromExplorer(file) {
    if (activeFolder === "recycle") {
      os.openPropertiesWindow(file);
      return;
    }
    if (file.fromInternet && !file.signer && (file.malicious || file.name.endsWith(".exe") || file.name.endsWith(".apk"))) {
      os.showSmartScreenWarning(file, {
        onScan: () => os.openApp("safecheck", { kind: "file", target: file }),
        onRun: () => {
          if (file.malicious) {
            os.addActiveThreat(file);
            os.getScoreEngine()?.applyDelta({ security: -25, score: -20 });
            os.notify({
              app: "Защитник Windows",
              title: "Обнаружена подозрительная активность",
              message: `Запуск «${file.name}» создал фоновый процесс! Проверьте Диспетчер задач.`,
              winIcon: "defender",
              onClick: () => os.openApp("taskmgr"),
            });
          }
        },
        onCancel: () => {},
      });
      return;
    }
    os.openFilePreview(file);
  }

  function render() {
    if (!rootEl) return;
    rootEl.replaceChildren();

    const showExt = os.getShowExtensions();
    const rawFiles = getFilesForFolder(activeFolder);
    const q = searchQuery.trim().toLowerCase();
    const files = q
      ? rawFiles.filter((f) => f.name.toLowerCase().includes(q))
      : rawFiles;
    const selectedFile = files.find((f) => f.id === selectedFileId) || null;

    // 1. Командная панель Windows 11
    const cmdBar = document.createElement("div");
    cmdBar.className = "exp-cmdbar";

    const scanBtn = document.createElement("button");
    scanBtn.type = "button";
    scanBtn.className = "exp-cmd-btn exp-cmd-btn--accent";
    scanBtn.disabled = !selectedFile;
    scanBtn.append(createIcon("shieldCheck", { size: 15 }), document.createTextNode("Проверить в SafeCheck"));
    scanBtn.addEventListener("click", () => {
      if (selectedFile) os.openApp("safecheck", { kind: "file", target: selectedFile });
    });

    const propsBtn = document.createElement("button");
    propsBtn.type = "button";
    propsBtn.className = "exp-cmd-btn";
    propsBtn.disabled = !selectedFile;
    propsBtn.append(createIcon("info", { size: 15 }), document.createTextNode("Свойства"));
    propsBtn.addEventListener("click", () => {
      if (selectedFile) os.openPropertiesWindow(selectedFile);
    });

    cmdBar.append(scanBtn, propsBtn);

    if (activeFolder === "recycle") {
      const restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "exp-cmd-btn";
      restoreBtn.disabled = !selectedFile;
      restoreBtn.textContent = "Восстановить";
      restoreBtn.addEventListener("click", () => {
        if (selectedFile) {
          os.restoreFromRecycle(selectedFile.id);
          selectedFileId = null;
          render();
        }
      });

      const emptyBtn = document.createElement("button");
      emptyBtn.type = "button";
      emptyBtn.className = "exp-cmd-btn";
      emptyBtn.disabled = rawFiles.length === 0;
      emptyBtn.append(createIcon("trash", { size: 15 }), document.createTextNode("Очистить корзину"));
      emptyBtn.addEventListener("click", () => {
        os.emptyRecycleBin();
        selectedFileId = null;
        render();
      });

      cmdBar.append(restoreBtn, emptyBtn);
    } else {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "exp-cmd-btn";
      delBtn.disabled = !selectedFile;
      delBtn.append(createIcon("trash", { size: 15 }), document.createTextNode("Удалить"));
      delBtn.addEventListener("click", () => {
        if (selectedFile) {
          os.moveToRecycle(selectedFile);
          selectedFileId = null;
          render();
        }
      });
      cmdBar.appendChild(delBtn);
    }

    // Переключатель «Расширения имён файлов» (как в меню Вид Windows 11!)
    const extLabel = document.createElement("label");
    extLabel.className = "exp-ext-toggle";
    const extCheck = document.createElement("input");
    extCheck.type = "checkbox";
    extCheck.checked = showExt;
    extCheck.addEventListener("change", () => {
      os.setShowExtensions(extCheck.checked);
    });
    extLabel.append(extCheck, document.createTextNode("Расширения имён файлов"));
    cmdBar.appendChild(extLabel);

    // 2. Адресная строка + поиск
    const addrBar = document.createElement("div");
    addrBar.className = "exp-addrbar";

    const crumb = document.createElement("div");
    crumb.className = "exp-breadcrumb";
    const folderTitle = FOLDERS.find((f) => f.id === activeFolder)?.label || "Загрузки";
    crumb.append(
      createWinIcon("explorer", { size: 16 }),
      document.createTextNode(`Этот компьютер  ›  ${folderTitle}`)
    );

    const searchInp = document.createElement("input");
    searchInp.type = "search";
    searchInp.className = "exp-search";
    searchInp.placeholder = `Поиск: ${folderTitle}`;
    searchInp.value = searchQuery;
    searchInp.setAttribute("aria-label", "Поиск файлов в Проводнике");
    searchInp.addEventListener("input", () => {
      searchQuery = searchInp.value;
      render();
    });

    addrBar.append(crumb, searchInp);

    // 3. Основная область (навигация слева + таблица файлов справа)
    const split = document.createElement("div");
    split.className = "exp-split";

    const nav = document.createElement("aside");
    nav.className = "exp-nav";
    for (const f of FOLDERS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `exp-nav__btn ${activeFolder === f.id ? "is-active" : ""}`;
      btn.append(createIcon(f.icon, { size: 16 }), document.createTextNode(f.label));
      btn.addEventListener("click", () => {
        activeFolder = f.id;
        selectedFileId = null;
        searchQuery = "";
        render();
      });
      nav.appendChild(btn);
    }

    const diskBox = document.createElement("div");
    diskBox.className = "exp-disk";
    const dTitle = document.createElement("div");
    dTitle.className = "exp-disk__title";
    dTitle.textContent = "Локальный диск (C:)";
    const dTrack = document.createElement("div");
    dTrack.className = "exp-disk__track";
    const dFill = document.createElement("div");
    dFill.className = "exp-disk__fill";
    dFill.style.width = "42%";
    dTrack.appendChild(dFill);
    const dSub = document.createElement("div");
    dSub.className = "exp-disk__sub tabular-nums";
    dSub.textContent = "148 ГБ свободно из 256 ГБ";
    diskBox.append(dTitle, dTrack, dSub);
    nav.appendChild(diskBox);

    // Таблица файлов
    const tableWrap = document.createElement("div");
    tableWrap.className = "exp-table-wrap";

    if (files.length === 0) {
      const empty = document.createElement("p");
      empty.className = "exp-empty";
      empty.textContent =
        activeFolder === "recycle"
          ? "Корзина пуста."
          : "Эта папка пуста. Новые загруженные файлы из чатов и почты появятся здесь.";
      tableWrap.appendChild(empty);
    } else {
      const table = document.createElement("table");
      table.className = "exp-table";

      const thead = document.createElement("thead");
      const trH = document.createElement("tr");
      for (const col of ["Имя", "Тип", "Размер", "Источник"]) {
        const th = document.createElement("th");
        th.textContent = col;
        trH.appendChild(th);
      }
      thead.appendChild(trH);

      const tbody = document.createElement("tbody");
      for (const file of files) {
        const tr = document.createElement("tr");
        tr.className = `exp-row ${selectedFileId === file.id ? "is-selected" : ""}`;
        tr.tabIndex = 0;

        const tdName = document.createElement("td");
        tdName.className = "exp-cell-name";
        tdName.append(
          createWinIcon(getFileWinIconName(file, showExt), { size: 22 }),
          document.createTextNode(formatDisplayName(file))
        );

        const tdType = document.createElement("td");
        tdType.textContent = formatDisplayType(file);

        const tdSize = document.createElement("td");
        tdSize.className = "tabular-nums";
        tdSize.textContent = `${file.sizeKb || 1} КБ`;

        const tdSrc = document.createElement("td");
        tdSrc.textContent = file.fromInternet ? "Из интернета" : "Локальный";

        tr.append(tdName, tdType, tdSize, tdSrc);

        tr.addEventListener("click", () => {
          selectedFileId = file.id;
          render();
        });

        tr.addEventListener("dblclick", () => openFileFromExplorer(file));

        tr.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          e.stopPropagation();
          selectedFileId = file.id;
          render();
          os.openContextMenu(e.clientX, e.clientY, {
            kind: "file",
            target: file,
            onOpen: () => openFileFromExplorer(file),
            onScan: () => os.openApp("safecheck", { kind: "file", target: file }),
            onDelete:
              activeFolder !== "recycle"
                ? () => {
                    os.moveToRecycle(file);
                    selectedFileId = null;
                    render();
                  }
                : undefined,
            onProperties: () => os.openPropertiesWindow(file),
          });
        });

        tbody.appendChild(tr);
      }

      table.append(thead, tbody);
      tableWrap.appendChild(table);
    }

    split.append(nav, tableWrap);

    // Строка состояния внизу Проводника
    const status = document.createElement("div");
    status.className = "exp-status tabular-nums";
    status.textContent = `Элементов: ${files.length} · Расширения имён файлов: ${showExt ? "показаны" : "скрыты"}`;

    rootEl.append(cmdBar, addrBar, split, status);
  }

  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;

    if (payload?.folder) {
      activeFolder = payload.folder;
    }

    const existing = wm.getWindow("app-explorer");
    if (existing) {
      render();
      wm.restoreWindow(existing.id);
      return;
    }

    rootEl = document.createElement("div");
    rootEl.className = "exp-app";
    render();

    wm.openWindow({
      id: "app-explorer",
      appId: "explorer",
      winIcon: activeFolder === "recycle" ? "recycle" : "explorer",
      title: activeFolder === "recycle" ? "Корзина" : "Проводник",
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
  os.registerApp("explorer", (_api, payload) => open(payload));
  os.registerApp("recycle", () => open({ folder: "recycle" }));

  return { open };
}
