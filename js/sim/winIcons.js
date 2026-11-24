/**
 * Аутентичные многоцветные векторные иконки Windows 11 (Fluent Design) и приложений.
 * Все SVG собираются безопасно через createElementNS (без innerHTML).
 * Используются на рабочем столе, панели задач, в меню «Пуск», заголовках окон и Проводнике.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
let uidCounter = 0;

/**
 * Создаёт SVG-узел с атрибутами.
 * @param {string} tag
 * @param {Record<string, string | number>} [attrs]
 * @param {Array<SVGElement>} [children]
 */
function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}

/**
 * Создаёт линейный градиент с уникальным id (чтобы несколько иконок на экране не конфликтовали).
 */
function linGrad(id, x1, y1, x2, y2, stops) {
  return el(
    "linearGradient",
    { id, x1, y1, x2, y2 },
    stops.map(([offset, color, opacity]) =>
      el("stop", {
        offset,
        "stop-color": color,
        ...(opacity !== undefined ? { "stop-opacity": opacity } : {}),
      })
    )
  );
}

/**
 * Создаёт корневой SVG 48x48 с нужным размером отображения.
 * @param {number} size
 * @param {string} [className]
 */
function rootSvg(size, className = "") {
  const svg = el("svg", {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    fill: "none",
    "aria-hidden": "true",
    focusable: "false",
  });
  svg.classList.add("win-icon");
  if (className) {
    for (const cls of className.split(/\s+/).filter(Boolean)) {
      svg.classList.add(cls);
    }
  }
  return svg;
}

/**
 * Создаёт аутентичную иконку Windows 11 / приложения по имени.
 * @param {string} name
 * @param {{ size?: number, className?: string }} [options]
 * @returns {SVGSVGElement}
 */
export function createWinIcon(name, { size = 32, className = "" } = {}) {
  uidCounter += 1;
  const u = `wi${uidCounter}`;
  const svg = rootSvg(size, className);

  switch (name) {
    // 1. Кнопка «Пуск» Windows 11 (4 глянцевых синих квадрата с диагональным градиентом)
    case "win11": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}g`, "0%", "0%", "100%", "100%", [
            ["0%", "#4CC2FF"],
            ["48%", "#1B98F5"],
            ["100%", "#0067C0"],
          ]),
        ]),
        el("rect", { x: 4, y: 4, width: 18.5, height: 18.5, rx: 2.2, fill: `url(#${u}g)` }),
        el("rect", { x: 25.5, y: 4, width: 18.5, height: 18.5, rx: 2.2, fill: `url(#${u}g)` }),
        el("rect", { x: 4, y: 25.5, width: 18.5, height: 18.5, rx: 2.2, fill: `url(#${u}g)` }),
        el("rect", { x: 25.5, y: 25.5, width: 18.5, height: 18.5, rx: 2.2, fill: `url(#${u}g)` })
      );
      return svg;
    }

    // 2. Проводник Windows 11 (золотистая папка с синей фирменной скобой снизу)
    case "explorer": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}back`, "0%", "0%", "0%", "100%", [
            ["0%", "#F5B82E"],
            ["100%", "#D98A00"],
          ]),
          linGrad(`${u}front`, "0%", "0%", "100%", "100%", [
            ["0%", "#FFE07D"],
            ["55%", "#FFC83D"],
            ["100%", "#EEA017"],
          ]),
          linGrad(`${u}clip`, "0%", "0%", "100%", "0%", [
            ["0%", "#0078D4"],
            ["100%", "#2899F5"],
          ]),
        ]),
        // Задняя часть папки с ярлычком
        el("path", {
          d: "M5 12C5 9.8 6.8 8 9 8H18.4C19.6 8 20.7 8.5 21.5 9.4L24 12H39C41.2 12 43 13.8 43 16V36C43 38.2 41.2 40 39 40H9C6.8 40 5 38.2 5 36V12Z",
          fill: `url(#${u}back)`,
        }),
        // Лист бумаги внутри
        el("rect", { x: 9, y: 14, width: 30, height: 8, rx: 2, fill: "#FFFFFF", opacity: 0.92 }),
        // Передняя створка папки
        el("path", {
          d: "M4 18.5C4 16.6 5.6 15 7.5 15H40.5C42.4 15 44 16.6 44 18.5V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V18.5Z",
          fill: `url(#${u}front)`,
        }),
        // Верхний блик
        el("path", {
          d: "M7.5 16H40.5C41.9 16 43 17.1 43 18.5V19.5H5V18.5C5 17.1 6.1 16 7.5 16Z",
          fill: "#FFF5CC",
          opacity: 0.55,
        }),
        // Фирменная синяя скоба Проводника Windows 11
        el("path", {
          d: "M15 33.5C15 32.1 16.1 31 17.5 31H30.5C31.9 31 33 32.1 33 33.5V40H15V33.5Z",
          fill: `url(#${u}clip)`,
        }),
        el("rect", { x: 18, y: 34.5, width: 12, height: 2.5, rx: 1.25, fill: "#93D5FF" })
      );
      return svg;
    }

    // 3. Microsoft Edge (фирменная сине-бирюзовая волна-сфера)
    case "browser": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}blue`, "0%", "0%", "100%", "100%", [
            ["0%", "#0C59A4"],
            ["100%", "#114A8B"],
          ]),
          linGrad(`${u}teal`, "10%", "0%", "90%", "90%", [
            ["0%", "#5CE1E6"],
            ["48%", "#22C59E"],
            ["100%", "#0078D4"],
          ]),
          linGrad(`${u}glow`, "0%", "100%", "100%", "0%", [
            ["0%", "#1B75BC"],
            ["55%", "#2CA9E1"],
            ["100%", "#66E6A6"],
          ]),
        ]),
        // Основная сфера
        el("circle", { cx: 24, cy: 24, r: 19.5, fill: `url(#${u}blue)` }),
        // Верхняя бирюзово-зелёная волна
        el("path", {
          d: "M8.5 19.5C10.8 10.2 19.8 4.5 29.4 6.2C37.5 7.6 43.2 14.6 43.2 22.8C43.2 27.6 40.3 31.2 35.8 31.8C31.6 32.3 29.2 29.8 30.8 26.2C32.2 23.1 31.6 18.8 27.6 17.2C22.4 15.1 16.8 18.3 15.8 23.6C14.7 29.4 19.2 35.4 25.8 35.8C30.4 36.1 34.2 34.4 37.3 32.1C34.4 39.2 26.7 43.6 18.7 42.1C10.5 40.5 4.8 32.8 5.2 24.4C5.3 22.6 6.7 20.7 8.5 19.5Z",
          fill: `url(#${u}teal)`,
        }),
        // Внутренний завиток «e»
        el("path", {
          d: "M10.2 25.5C10.2 17.2 16.9 11.4 24.9 11.8C31.4 12.1 36.1 16.5 36.1 22.1C36.1 25.4 34 27.9 30.9 28.4C33.4 24.5 32.6 18.9 28 16.7C22.6 14.1 16.3 17.8 15.6 23.8C14.9 30.2 20.1 36.1 27.2 36.1C30.8 36.1 34.1 34.8 36.8 32.6C33.2 38.7 25.9 42 18.8 40.4C13.4 39.2 10.2 32.8 10.2 25.5Z",
          fill: `url(#${u}glow)`,
          opacity: 0.9,
        }),
        // Тёмный внутренний центр сферы
        el("circle", { cx: 23.5, cy: 25.5, r: 6.2, fill: "#0F3D75" }),
        el("circle", { cx: 24.2, cy: 24.8, r: 5.1, fill: "#FFFFFF", opacity: 0.94 })
      );
      return svg;
    }

    // 4. Discord (оригинальный Blurple #5865F2 + силуэт маскота Clyde)
    case "discord": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}dc`, "0%", "0%", "100%", "100%", [
            ["0%", "#6A77FF"],
            ["100%", "#4E5AE8"],
          ]),
        ]),
        el("rect", { x: 4, y: 4, width: 40, height: 40, rx: 11, fill: `url(#${u}dc)` }),
        // Контур Clyde
        el("path", {
          d: "M33.6 16.4C31.7 15.5 29.7 14.9 27.6 14.5C27.3 15 27 15.7 26.8 16.2C24.6 15.9 22.4 15.9 20.2 16.2C20 15.7 19.7 15 19.4 14.5C17.3 14.9 15.3 15.5 13.4 16.4C9.6 22.1 8.6 27.6 9.1 33.1C11.6 35 14.1 36.1 16.5 36.9C17.1 36.1 17.6 35.2 18.1 34.2C17.2 33.9 16.4 33.5 15.6 33C15.8 32.8 16 32.7 16.2 32.5C21 34.7 26.2 34.7 30.8 32.5C31 32.7 31.2 32.8 31.4 33C30.6 33.5 29.8 33.9 28.9 34.2C29.4 35.2 29.9 36.1 30.5 36.9C32.9 36.1 35.4 35 37.9 33.1C38.5 26.7 36.9 21.2 33.6 16.4Z",
          fill: "#FFFFFF",
        }),
        // Глаза Clyde
        el("ellipse", { cx: 18.8, cy: 26.1, rx: 2.35, ry: 2.75, fill: "#5865F2" }),
        el("ellipse", { cx: 28.4, cy: 26.1, rx: 2.35, ry: 2.75, fill: "#5865F2" })
      );
      return svg;
    }

    // 5. Telegram Desktop (оригинальный голубой круг + бумажный самолётик с тенью крыла)
    case "messenger":
    case "telegram": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}tg`, "0%", "0%", "0%", "100%", [
            ["0%", "#37AEE2"],
            ["100%", "#1E96C8"],
          ]),
        ]),
        el("circle", { cx: 24, cy: 24, r: 20, fill: `url(#${u}tg)` }),
        // Основное тело самолётика
        el("path", {
          d: "M11.6 23.6L34.3 14.8C35.4 14.4 36.3 15.1 36 16.6L32.1 34.8C31.8 36.1 31 36.4 29.9 35.8L23.7 31.2L20.7 34.1C20.4 34.4 20.1 34.7 19.5 34.7L19.9 28.4L31.4 18C31.9 17.6 31.3 17.3 30.6 17.7L16.4 26.7L10.3 24.8C9 24.4 9 23.5 11.6 23.6Z",
          fill: "#FFFFFF",
        }),
        // Внутренняя тень сгиба
        el("path", {
          d: "M19.9 28.4L19.5 34.7C20.1 34.7 20.4 34.4 20.7 34.1L23.7 31.2L19.9 28.4Z",
          fill: "#C8DAEA",
        }),
        el("path", {
          d: "M16.4 26.7L19.5 34.7L19.9 28.4L31.4 18L16.4 26.7Z",
          fill: "#A9C9DD",
          opacity: 0.6,
        })
      );
      return svg;
    }

    // 6. Почта / Outlook Windows 11 (синий конверт + белый лист письма)
    case "mail": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}m1`, "0%", "0%", "100%", "100%", [
            ["0%", "#28A8EA"],
            ["100%", "#0078D4"],
          ]),
          linGrad(`${u}m2`, "0%", "0%", "0%", "100%", [
            ["0%", "#50D9FF"],
            ["100%", "#1490DF"],
          ]),
        ]),
        // Задняя часть конверта
        el("rect", { x: 5, y: 12, width: 38, height: 28, rx: 4, fill: "#0F548C" }),
        // Белый бланк письма внутри
        el("rect", { x: 10, y: 7, width: 28, height: 24, rx: 3, fill: "#FFFFFF" }),
        el("rect", { x: 14, y: 12, width: 14, height: 2.4, rx: 1.2, fill: "#7CC5F8" }),
        el("rect", { x: 14, y: 17, width: 20, height: 2.2, rx: 1.1, fill: "#C7E4FA" }),
        // Нижние створки конверта
        el("path", { d: "M5 17L24 29L43 17V36C43 38.2 41.2 40 39 40H9C6.8 40 5 38.2 5 36V17Z", fill: `url(#${u}m1)` }),
        el("path", { d: "M5 36L20 26L24 29L28 26L43 36C42.5 38.4 40.9 40 39 40H9C7.1 40 5.5 38.4 5 36Z", fill: `url(#${u}m2)` })
      );
      return svg;
    }

    // 7. Защитник Windows (фирменный 4-секторный синий щит Windows Security)
    case "defender": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}d1`, "0%", "0%", "100%", "100%", [
            ["0%", "#50E6FF"],
            ["100%", "#0078D4"],
          ]),
          linGrad(`${u}d2`, "0%", "0%", "100%", "100%", [
            ["0%", "#1B8AE6"],
            ["100%", "#004E8C"],
          ]),
        ]),
        // Левая верхняя четверть
        el("path", { d: "M24 5L8 11V24H24V5Z", fill: "#3CCBF4" }),
        // Правая верхняя четверть
        el("path", { d: "M24 5L40 11V24H24V5Z", fill: `url(#${u}d1)` }),
        // Левая нижняя четверть
        el("path", { d: "M8 24C8 33.4 14.8 40.3 24 43.5V24H8Z", fill: "#1884DB" }),
        // Правая нижняя четверть
        el("path", { d: "M40 24C40 33.4 33.2 40.3 24 43.5V24H40Z", fill: `url(#${u}d2)` }),
        // Контур-блик
        el("path", {
          d: "M24 5L8 11V24C8 33.4 14.8 40.3 24 43.5C33.2 40.3 40 33.4 40 24V11L24 5Z",
          stroke: "#8CE9FF",
          "stroke-width": 1.2,
          opacity: 0.65,
        })
      );
      return svg;
    }

    // 8. SafeCheck (кобальтовый щит безопасности с белой галочкой)
    case "safecheck": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}sc`, "0%", "0%", "100%", "100%", [
            ["0%", "#5374FF"],
            ["100%", "#2844D9"],
          ]),
        ]),
        el("path", {
          d: "M24 4.5L8.5 10.5V23.2C8.5 33.1 15.1 40.5 24 43.5C32.9 40.5 39.5 33.1 39.5 23.2V10.5L24 4.5Z",
          fill: `url(#${u}sc)`,
        }),
        el("path", {
          d: "M17.2 24.4L21.9 29.1L31.4 19.2",
          stroke: "#FFFFFF",
          "stroke-width": 3.6,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );
      return svg;
    }

    // 9. Диспетчер задач Windows 11 (экран производительности с циановым графиком)
    case "taskmgr": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}tm`, "0%", "0%", "0%", "100%", [
            ["0%", "#334155"],
            ["100%", "#1E293B"],
          ]),
        ]),
        el("rect", { x: 4, y: 7, width: 40, height: 34, rx: 5, fill: `url(#${u}tm)`, stroke: "#64748B", "stroke-width": 1.5 }),
        el("rect", { x: 8, y: 12, width: 32, height: 24, rx: 2.5, fill: "#0F172A" }),
        // Сетка
        el("line", { x1: 8, y1: 20, x2: 40, y2: 20, stroke: "#1E3A5F", "stroke-width": 1 }),
        el("line", { x1: 8, y1: 28, x2: 40, y2: 28, stroke: "#1E3A5F", "stroke-width": 1 }),
        el("line", { x1: 19, y1: 12, x2: 19, y2: 36, stroke: "#1E3A5F", "stroke-width": 1 }),
        el("line", { x1: 30, y1: 12, x2: 30, y2: 36, stroke: "#1E3A5F", "stroke-width": 1 }),
        // График активности
        el("path", {
          d: "M9 28H15L18.5 18L22.5 31L26.5 16L30 25H39",
          stroke: "#38BDF8",
          "stroke-width": 2.6,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );
      return svg;
    }

    // 10. Параметры Windows 11 (металлическая 8-зубая шестерня Fluent с голубым центром)
    case "settings": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}st`, "0%", "0%", "100%", "100%", [
            ["0%", "#94A3B8"],
            ["50%", "#64748B"],
            ["100%", "#475569"],
          ]),
          linGrad(`${u}stIn`, "0%", "0%", "100%", "100%", [
            ["0%", "#38BDF8"],
            ["100%", "#0284C7"],
          ]),
        ]),
        el("path", {
          d: "M21.2 5.2C21.5 4.5 22.2 4 23 4H25C25.8 4 26.5 4.5 26.8 5.2L28 8.3C29.3 8.6 30.5 9.1 31.6 9.8L34.7 8.4C35.4 8.1 36.2 8.3 36.8 8.8L38.2 10.2C38.7 10.8 38.9 11.6 38.6 12.3L37.2 15.4C37.9 16.5 38.4 17.7 38.7 19L41.8 20.2C42.5 20.5 43 21.2 43 22V24C43 24.8 42.5 25.5 41.8 25.8L38.7 27C38.4 28.3 37.9 29.5 37.2 30.6L38.6 33.7C38.9 34.4 38.7 35.2 38.2 35.8L36.8 37.2C36.2 37.7 35.4 37.9 34.7 37.6L31.6 36.2C30.5 36.9 29.3 37.4 28 37.7L26.8 40.8C26.5 41.5 25.8 42 25 42H23C22.2 42 21.5 41.5 21.2 40.8L20 37.7C18.7 37.4 17.5 36.9 16.4 36.2L13.3 37.6C12.6 37.9 11.8 37.7 11.2 37.2L9.8 35.8C9.3 35.2 9.1 34.4 9.4 33.7L10.8 30.6C10.1 29.5 9.6 28.3 9.3 27L6.2 25.8C5.5 25.5 5 24.8 5 24V22C5 21.2 5.5 20.5 6.2 20.2L9.3 19C9.6 17.7 10.1 16.5 10.8 15.4L9.4 12.3C9.1 11.6 9.3 10.8 9.8 10.2L11.2 8.8C11.8 8.3 12.6 8.1 13.3 8.4L16.4 9.8C17.5 9.1 18.7 8.6 20 8.3L21.2 5.2Z",
          fill: `url(#${u}st)`,
        }),
        el("circle", { cx: 24, cy: 23, r: 9, fill: "#E2E8F0" }),
        el("circle", { cx: 24, cy: 23, r: 5.5, fill: `url(#${u}stIn)` })
      );
      return svg;
    }

    // 11. Блокнот Windows 11 (голубая тетрадка на кольцах)
    case "notepad": {
      svg.append(
        el("defs", {}, [
          linGrad(`${u}np`, "0%", "0%", "100%", "100%", [
            ["0%", "#4CC2FF"],
            ["100%", "#0078D4"],
          ]),
        ]),
        el("rect", { x: 9, y: 8, width: 30, height: 35, rx: 4, fill: `url(#${u}np)` }),
        el("rect", { x: 12, y: 12, width: 24, height: 27, rx: 2, fill: "#FFFFFF", opacity: 0.94 }),
        // Верхние кольца переплёта
        el("rect", { x: 14, y: 5, width: 3.2, height: 7, rx: 1.6, fill: "#0F548C" }),
        el("rect", { x: 22.4, y: 5, width: 3.2, height: 7, rx: 1.6, fill: "#0F548C" }),
        el("rect", { x: 30.8, y: 5, width: 3.2, height: 7, rx: 1.6, fill: "#0F548C" }),
        // Строки текста
        el("rect", { x: 16, y: 18, width: 16, height: 2.3, rx: 1.1, fill: "#2899F5" }),
        el("rect", { x: 16, y: 24, width: 16, height: 2.3, rx: 1.1, fill: "#7CC5F8" }),
        el("rect", { x: 16, y: 30, width: 11, height: 2.3, rx: 1.1, fill: "#7CC5F8" })
      );
      return svg;
    }

    // 12. Корзина Windows 11 (прозрачная стеклянная корзина с синим ободком)
    case "recycle":
    case "recycle-full": {
      const isFull = name === "recycle-full";
      svg.append(
        el("defs", {}, [
          linGrad(`${u}rb`, "0%", "0%", "100%", "100%", [
            ["0%", "#E0F2FE"],
            ["100%", "#93C5FD"],
          ]),
        ]),
        // Бумага внутри если не пустая
        ...(isFull
          ? [
              el("path", { d: "M15 11L21 6L27 12L17 16Z", fill: "#FFFFFF" }),
              el("path", { d: "M24 12L31 7L35 14L26 17Z", fill: "#F1F5F9" }),
            ]
          : []),
        // Тело корзины
        el("path", {
          d: "M10 13H38L35 40.5C34.8 42.2 33.4 43.5 31.7 43.5H16.3C14.6 43.5 13.2 42.2 13 40.5L10 13Z",
          fill: `url(#${u}rb)`,
          stroke: "#60A5FA",
          "stroke-width": 1.6,
        }),
        // Верхний ободок
        el("rect", { x: 8, y: 10.5, width: 32, height: 4, rx: 2, fill: "#3B82F6" }),
        // Значок переработки
        el("path", {
          d: "M24 21L28.5 29H19.5L24 21Z",
          stroke: "#0284C7",
          "stroke-width": 2.2,
          "stroke-linejoin": "round",
          fill: "none",
        }),
        el("circle", { cx: 24, cy: 26.5, r: 1.8, fill: "#0284C7" })
      );
      return svg;
    }

    // 13. Файловые иконки Windows 11 для Проводника и рабочего стола
    case "file-txt": {
      svg.append(
        el("path", { d: "M10 6H29L38 15V41C38 42.7 36.7 44 35 44H13C11.3 44 10 42.7 10 41V6Z", fill: "#F8FAFC", stroke: "#94A3B8", "stroke-width": 1.5 }),
        el("path", { d: "M29 6V15H38L29 6Z", fill: "#CBD5E1" }),
        el("rect", { x: 15, y: 21, width: 18, height: 2.4, rx: 1.2, fill: "#64748B" }),
        el("rect", { x: 15, y: 27, width: 18, height: 2.4, rx: 1.2, fill: "#94A3B8" }),
        el("rect", { x: 15, y: 33, width: 12, height: 2.4, rx: 1.2, fill: "#94A3B8" })
      );
      return svg;
    }

    case "file-pdf": {
      svg.append(
        el("path", { d: "M10 6H29L38 15V41C38 42.7 36.7 44 35 44H13C11.3 44 10 42.7 10 41V6Z", fill: "#FFFFFF", stroke: "#DC2626", "stroke-width": 1.5 }),
        el("path", { d: "M29 6V15H38L29 6Z", fill: "#FECACA" }),
        el("rect", { x: 12, y: 24, width: 24, height: 12, rx: 3, fill: "#DC2626" }),
        el("path", { d: "M16 32V28H18.5C19.4 28 20 28.5 20 29.3C20 30.1 19.4 30.6 18.5 30.6H17.3V32H16ZM22 32V28H24.3C25.5 28 26.3 28.8 26.3 30C26.3 31.2 25.5 32 24.3 32H22ZM28.3 32V28H31.8V29.1H29.6V29.7H31.5V30.7H29.6V32H28.3Z", fill: "#FFFFFF" })
      );
      return svg;
    }

    case "file-zip": {
      svg.append(
        el("path", { d: "M6 12C6 9.8 7.8 8 10 8H19L22 12H38C40.2 12 42 13.8 42 16V36C42 38.2 40.2 40 38 40H10C7.8 40 6 38.2 6 36V12Z", fill: "#F59E0B" }),
        el("rect", { x: 22, y: 12, width: 4, height: 28, fill: "#78350F", opacity: 0.35 }),
        el("rect", { x: 21, y: 15, width: 6, height: 3, rx: 1, fill: "#FEF3C7" }),
        el("rect", { x: 21, y: 21, width: 6, height: 3, rx: 1, fill: "#FEF3C7" }),
        el("rect", { x: 21, y: 27, width: 6, height: 5, rx: 1.5, fill: "#FFFFFF" })
      );
      return svg;
    }

    case "file-exe": {
      svg.append(
        el("rect", { x: 6, y: 8, width: 36, height: 32, rx: 4, fill: "#E2E8F0", stroke: "#475569", "stroke-width": 1.6 }),
        el("rect", { x: 6, y: 8, width: 36, height: 9, rx: 3, fill: "#2563EB" }),
        el("circle", { cx: 36, cy: 12.5, r: 1.5, fill: "#FFFFFF" }),
        el("circle", { cx: 31, cy: 12.5, r: 1.5, fill: "#93C5FD" }),
        el("rect", { x: 12, y: 23, width: 10, height: 10, rx: 2, fill: "#3B82F6" }),
        el("rect", { x: 26, y: 23, width: 10, height: 4, rx: 1.5, fill: "#64748B" }),
        el("rect", { x: 26, y: 29, width: 7, height: 4, rx: 1.5, fill: "#94A3B8" })
      );
      return svg;
    }

    case "file-apk": {
      svg.append(
        el("rect", { x: 8, y: 6, width: 32, height: 36, rx: 6, fill: "#16A34A" }),
        el("path", { d: "M16 23C16 18.6 19.6 15 24 15C28.4 15 32 18.6 32 23H16Z", fill: "#FFFFFF" }),
        el("circle", { cx: 20.5, cy: 19.5, r: 1.4, fill: "#16A34A" }),
        el("circle", { cx: 27.5, cy: 19.5, r: 1.4, fill: "#16A34A" }),
        el("line", { x1: 18, y1: 13, x2: 20.5, y2: 16, stroke: "#FFFFFF", "stroke-width": 2, "stroke-linecap": "round" }),
        el("line", { x1: 30, y1: 13, x2: 27.5, y2: 16, stroke: "#FFFFFF", "stroke-width": 2, "stroke-linecap": "round" }),
        el("rect", { x: 16, y: 25, width: 16, height: 11, rx: 2, fill: "#DCFCE7" })
      );
      return svg;
    }

    case "file-img": {
      svg.append(
        el("rect", { x: 6, y: 8, width: 36, height: 32, rx: 5, fill: "#0EA5E9" }),
        el("circle", { cx: 16, cy: 17, r: 3.5, fill: "#FDE047" }),
        el("path", { d: "M8 36L18 24L25 31L31 25L40 36H8Z", fill: "#E0F2FE" })
      );
      return svg;
    }

    case "folder-yellow": {
      svg.append(
        el("path", { d: "M5 13C5 10.8 6.8 9 9 9H19L22 13H39C41.2 13 43 14.8 43 17V36C43 38.2 41.2 40 39 40H9C6.8 40 5 38.2 5 36V13Z", fill: "#F5B82E" }),
        el("path", { d: "M4 18C4 16.3 5.3 15 7 15H41C42.7 15 44 16.3 44 18V36C44 38.2 42.2 40 40 40H8C5.8 40 4 38.2 4 36V18Z", fill: "#FFD25A" })
      );
      return svg;
    }

    default: {
      svg.append(
        el("rect", { x: 8, y: 8, width: 32, height: 32, rx: 8, fill: "#3B5BFF" }),
        el("circle", { cx: 24, cy: 24, r: 8, fill: "#FFFFFF", opacity: 0.9 })
      );
      return svg;
    }
  }
}

/**
 * Определяет правильную файловую иконку Windows 11 по имени/типу файла.
 * Учитывает скрытые расширения (например, .pdf.exe при showExtensions=false выглядит как PDF!).
 * @param {any} file
 * @param {boolean} [showExtensions]
 */
export function getFileWinIconName(file, showExtensions = true) {
  const rawName = (file?.name || "").toLowerCase();
  if (!showExtensions && rawName.endsWith(".pdf.exe")) {
    return "file-pdf";
  }
  if (rawName.endsWith(".exe") || rawName.endsWith(".bat") || rawName.endsWith(".ps1")) {
    return "file-exe";
  }
  if (rawName.endsWith(".apk")) return "file-apk";
  if (rawName.endsWith(".zip") || rawName.endsWith(".rar")) return "file-zip";
  if (rawName.endsWith(".pdf")) return "file-pdf";
  if (rawName.endsWith(".jpg") || rawName.endsWith(".png") || rawName.endsWith(".webp")) {
    return "file-img";
  }
  return "file-txt";
}
