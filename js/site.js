(() => {
  'use strict';

  const dialogs = [...document.querySelectorAll('dialog')];
  const intro = document.querySelector('#message');
  const film = document.querySelector('#gadget video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;

  function updateLoop() {
    if (!visible || document.hidden || dialogs.some(dialog => dialog.open) || reduced.matches) {
      intro.pause();
    } else {
      intro.play().catch(() => { intro.controls = true; });
    }
  }

  // Кадр на паузе остаётся видимым при отключённой анимации.
  function motionChanged() {
    intro.controls = reduced.matches;
    updateLoop();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  });
  observer.observe(intro);
  reduced.addEventListener('change', motionChanged);
  document.addEventListener('visibilitychange', updateLoop);
  motionChanged();

  // Ссылки на оба окна можно отправлять и открывать напрямую.
  function syncDialogs() {
    const target = dialogs.find(dialog => '#' + dialog.id === location.hash);
    for (const dialog of dialogs) {
      if (dialog.open && dialog !== target) {
        film.pause();
        dialog.close();
      }
    }
    if (target && !target.open) {
      if (target.id === 'gadget') film.preload = 'metadata';
      target.showModal();
      target.scrollTop = 0;
    }
    updateLoop();
  }

  function dismiss() {
    if (history.state?.modal === location.hash) {
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      syncDialogs();
    }
  }

  for (const dialog of dialogs) {
    for (const link of document.querySelectorAll('a[href="#' + dialog.id + '"]')) {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        history.pushState({ modal: link.hash }, '', link.hash);
        syncDialogs();
      });
    }
    dialog.querySelector('.close').addEventListener('click', dismiss);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      dismiss();
    });
  }
  window.addEventListener('hashchange', syncDialogs);
  window.addEventListener('popstate', syncDialogs);
  syncDialogs();

  const helmet = document.querySelector('.helmet');
  const flip = helmet.querySelector('button');
  flip.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') helmet.classList.add('preview');
  });
  flip.addEventListener('pointerleave', () => helmet.classList.remove('preview'));
  flip.addEventListener('click', () => {
    helmet.classList.remove('preview');
    flip.setAttribute('aria-pressed', helmet.classList.toggle('is-outside'));
  });

  const gallery = document.querySelector('.gallery');
  const photos = [...gallery.querySelectorAll('img')];
  let index = 0;
  function showPhoto(delta) {
    index = (index + delta + photos.length) % photos.length;
    photos.forEach((photo, i) => photo.setAttribute('aria-hidden', i !== index));
  }
  gallery.querySelectorAll('button').forEach((arrow, i) => {
    arrow.addEventListener('click', () => showPhoto(i ? 1 : -1));
  });
  document.querySelector('#gadget').addEventListener('keydown', event => {
    if (event.target === film || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft') showPhoto(-1);
    if (event.key === 'ArrowRight') showPhoto(1);
  });
  let origin;
  gallery.addEventListener('pointerdown', event => {
    if (event.target !== gallery || !event.isPrimary) return;
    gallery.setPointerCapture(event.pointerId);
    origin = event.clientX;
  });
  gallery.addEventListener('pointercancel', () => { origin = undefined; });
  gallery.addEventListener('pointerup', event => {
    if (origin === undefined || !event.isPrimary) return;
    const dx = event.clientX - origin;
    if (Math.abs(dx) > 40) showPhoto(dx > 0 ? -1 : 1);
    origin = undefined;
  });

  // При прокрутке оставляем ссылки под фотографиями доступными для нажатия.
  // Обёртка задаёт исходную позицию. Смещается только кнопка внутри неё.
  const player = document.querySelector('.player');
  const captions = [...document.querySelectorAll('.caption')];
  let lift = 0;
  function keepLinksClear() {
    const bounds = player.getBoundingClientRect();
    let next = 0;
    for (const caption of captions) {
      const area = caption.getBoundingClientRect();
      if (area.top < bounds.bottom + 12 && area.bottom > bounds.top - 16) {
        next = Math.ceil(bounds.bottom + 12 - area.top);
        break;
      }
    }
    if (lift === next) return;
    lift = next;
    player.style.setProperty('--shift', -lift + 'px');
  }
  window.addEventListener('scroll', keepLinksClear, { passive: true });
  window.addEventListener('resize', keepLinksClear);
  window.addEventListener('pageshow', keepLinksClear);
  document.fonts.ready.then(keepLinksClear);

  // Один шаг анимации равен ширине текста. Дубликаты скрыты от скринридеров.
  const track = document.querySelector('.track');
  const line = track.firstElementChild;
  for (let i = 1; i < 4; i++) {
    const copy = line.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
  }
  new ResizeObserver(() => {
    track.style.setProperty('--period', line.offsetWidth / 90 + 's');
  }).observe(line);
})();
