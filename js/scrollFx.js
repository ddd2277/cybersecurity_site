// js/scrollFx.js
let wheelBound = false;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasInnerVerticalScroll(target) {
  let node = target;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node instanceof Element) {
      const style = window.getComputedStyle(node);
      const oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Плавная инерционная прокрутка колёсиком мыши (отключается в симуляции #/test и при reduced-motion).
 */
export function initSmoothWheelScroll() {
  if (wheelBound || prefersReducedMotion()) return;
  wheelBound = true;

  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let rafId = 0;
  let animating = false;

  const stopAnim = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    animating = false;
    currentY = window.scrollY;
    targetY = window.scrollY;
  };

  const tick = () => {
    currentY += (targetY - currentY) * 0.095;
    if (Math.abs(targetY - currentY) < 0.5) {
      currentY = targetY;
      window.scrollTo({ top: currentY, left: window.scrollX, behavior: 'instant' });
      animating = false;
      rafId = 0;
      return;
    }
    window.scrollTo({ top: currentY, left: window.scrollX, behavior: 'instant' });
    rafId = requestAnimationFrame(tick);
  };

  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < 1) return;
      if (window.location.hash.startsWith('#/test')) return;
      if (hasInnerVerticalScroll(e.target)) return;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll <= 0) return;

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= window.innerHeight;

      e.preventDefault();

      if (!animating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
        animating = true;
        rafId = requestAnimationFrame(tick);
      }
      targetY = Math.max(0, Math.min(maxScroll, targetY + delta));
    },
    { passive: false }
  );

  window.addEventListener('scroll', () => {
    if (!animating) {
      currentY = window.scrollY;
      targetY = window.scrollY;
    }
  }, { passive: true });

  window.addEventListener('pointerdown', stopAnim, { passive: true });
  window.addEventListener('touchstart', stopAnim, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
      stopAnim();
    }
  });
  window.addEventListener('hashchange', stopAnim);
}

/**
 * Добавляет на главную экран с большим переливающимся названием по центру
 * и включает параллакс + плавное выплывание блоков при прокрутке.
 */
export function enhanceHomeHeroAndScroll(container) {
  const splash = document.createElement('section');
  splash.className = 'sc-intro-splash';
  splash.setAttribute('aria-label', 'SafeCheck Academy');

  const inner = document.createElement('div');
  inner.className = 'sc-intro-splash__inner';

  const kicker = document.createElement('span');
  kicker.className = 'sc-intro-splash__kicker';
  kicker.textContent = 'Академия цифровой безопасности';

  const brand = document.createElement('p');
  brand.className = 'sc-intro-splash__brand';
  brand.textContent = 'SafeCheck Academy';

  const sub = document.createElement('p');
  sub.className = 'sc-intro-splash__sub';
  sub.textContent = 'Интерактивный тренажёр защиты от фишинга и интернет-мошенников';

  inner.append(kicker, brand, sub);

  const cue = document.createElement('button');
  cue.type = 'button';
  cue.className = 'sc-intro-splash__cue';
  cue.setAttribute('aria-label', 'Прокрутить к разделам сайта');

  const cueText = document.createElement('span');
  cueText.textContent = 'Листайте вниз';
  const cueLine = document.createElement('span');
  cueLine.className = 'sc-intro-splash__line';
  cueLine.setAttribute('aria-hidden', 'true');
  cue.append(cueText, cueLine);

  cue.addEventListener('click', () => {
    const nextSection = splash.nextElementSibling;
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  splash.append(inner, cue);
  container.prepend(splash);

  // Плавное выплывание блоков главной страницы при прокрутке
  const revealTargets = Array.from(
    container.querySelectorAll('.home-section, .home-hero, .visual-tile, .card')
  );

  let observer = null;
  if (!prefersReducedMotion() && 'IntersectionObserver' in window) {
    revealTargets.forEach((el, idx) => {
      el.classList.add('sc-reveal');
      el.style.setProperty('--reveal-delay', `${Math.min(idx % 3, 2) * 70}ms`);
    });

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }

  // Параллакс-иллюзия для центрального заголовка при прокрутке
  let scrollRaf = 0;
  const updateParallax = () => {
    scrollRaf = 0;
    const vh = Math.max(window.innerHeight, 500);
    const y = Math.max(0, window.scrollY);
    const p = Math.min(1, y / (vh * 0.72));
    splash.style.setProperty('--scroll-p', p.toFixed(4));
    splash.style.setProperty('--scroll-y', `${Math.round(y)}px`);
  };

  const onScroll = () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateParallax);
  };

  if (!prefersReducedMotion()) {
    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  return () => {
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (observer) observer.disconnect();
  };
}
