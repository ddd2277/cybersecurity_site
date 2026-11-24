/**
 * Аутентичный «Блокнот» Windows 11 (Notepad с вкладкой и строкой состояния).
 */

export function createNotepadApp({ os }) {
  function open(payload = null) {
    const wm = os.getWindowManager();
    if (!wm) return;

    const fileName = payload?.name || "Заметки.txt";
    const initialText = payload?.content || "";
    const winId = payload?.id ? `file-${payload.id}` : "app-notepad";

    const wrap = document.createElement("div");
    wrap.className = "np-app";

    const menuBar = document.createElement("div");
    menuBar.className = "np-menubar";
    for (const label of ["Файл", "Правка", "Вид"]) {
      const span = document.createElement("span");
      span.className = "np-menubar__item";
      span.textContent = label;
      menuBar.appendChild(span);
    }

    const textarea = document.createElement("textarea");
    textarea.className = "np-editor";
    textarea.value = initialText;
    textarea.spellcheck = false;
    textarea.setAttribute("aria-label", `Содержимое файла ${fileName}`);

    const statusBar = document.createElement("div");
    statusBar.className = "np-statusbar tabular-nums";

    function updateStatus() {
      const lines = textarea.value.split("\n").length;
      const chars = textarea.value.length;
      statusBar.textContent = `Строк: ${lines}, символов: ${chars}    |    100%    |    Windows (CRLF)    |    UTF-8`;
    }

    textarea.addEventListener("input", updateStatus);
    updateStatus();

    wrap.append(menuBar, textarea, statusBar);

    wm.openWindow({
      id: winId,
      appId: "notepad",
      winIcon: "notepad",
      title: `${fileName} — Блокнот`,
      width: 600,
      height: 400,
      minWidth: 360,
      minHeight: 260,
      content: wrap,
    });
  }

  os.registerApp("notepad", (_api, payload) => open(payload));
  return { open };
}
