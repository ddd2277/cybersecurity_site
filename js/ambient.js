/**
 * Живой интерактивный фон SafeCheck Academy.
 * Создаёт атмосферную подложку (мягкие цветные световые поля + сетка точек)
 * и плавный интерактивный луч за курсором на десктопе.
 * Полностью уважает prefers-reduced-motion и отключается на сенсорных экранах.
 */

export function initAmbientBackground() {
  if (document.querySelector(".ambient-bg")) {
    return;
  }

  const bg = document.createElement("div");
  bg.className = "ambient-bg";
  bg.setAttribute("aria-hidden", "true");

  const orb1 = document.createElement("span");
  orb1.className = "ambient-bg__orb ambient-bg__orb--one";

  const orb2 = document.createElement("span");
  orb2.className = "ambient-bg__orb ambient-bg__orb--two";

  const orb3 = document.createElement("span");
  orb3.className = "ambient-bg__orb ambient-bg__orb--three";

  const grid = document.createElement("span");
  grid.className = "ambient-bg__grid";

  const spotlight = document.createElement("span");
  spotlight.className = "ambient-bg__spotlight";

  bg.append(orb1, orb2, orb3, grid, spotlight);
  document.body.prepend(bg);

  // Интерактивное свечение за курсором только при наличии мыши и без снижения движения
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");

  if (reducedMotion.matches || !finePointer.matches) {
    return;
  }

  let targetX = window.innerWidth * 0.5;
  let targetY = window.innerHeight * 0.3;
  let currentX = targetX;
  let currentY = targetY;
  let rafId = 0;
  let active = false;

  function step() {
    currentX += (targetX - currentX) * 0.14;
    currentY += (targetY - currentY) * 0.14;

    bg.style.setProperty("--mx", `${Math.round(currentX)}px`);
    bg.style.setProperty("--my", `${Math.round(currentY)}px`);

    if (Math.abs(targetX - currentX) > 0.6 || Math.abs(targetY - currentY) > 0.6) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = 0;
    }
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (document.body.classList.contains("is-sim-active")) return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!active) {
        active = true;
        bg.classList.add("is-pointer-active");
      }
      if (!rafId) {
        rafId = requestAnimationFrame(step);
      }
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => {
    active = false;
    bg.classList.remove("is-pointer-active");
  });
}
