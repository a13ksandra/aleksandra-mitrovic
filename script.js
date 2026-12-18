(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- INFO PANEL ----------
  const info = document.querySelector('.info');
  const infoToggle = document.getElementById('info-toggle');

  function setInfoOpen(open) {
    info.classList.toggle('open', open);
    infoToggle.setAttribute('aria-expanded', String(open));
    infoToggle.textContent = open ? '\u00D7' : 'About';
    if (open) {
      infoToggle.setAttribute('aria-label', 'Close about panel');
    } else {
      infoToggle.removeAttribute('aria-label');
    }
  }

  if (info && infoToggle) {
    infoToggle.addEventListener('click', () => {
      setInfoOpen(!info.classList.contains('open'));
    });
  }

  // ---------- PROJECT ACCORDION ----------
  const trackButtons = Array.from(document.querySelectorAll('.track-btn'));

  // Embeds (YouTube, Vimeo, SoundCloud) only load the first time a project is opened.
  function loadEmbeds(project) {
    project.querySelectorAll('iframe[data-src]').forEach(frame => {
      frame.src = frame.dataset.src;
      frame.removeAttribute('data-src');
    });
  }

  function closeAllProjects() {
    document.querySelectorAll('.project-content.active')
      .forEach(p => p.classList.remove('active'));
    trackButtons.forEach(b => b.setAttribute('aria-expanded', 'false'));
  }

  function setHash(id) {
    const url = id ? '#' + id : window.location.pathname + window.location.search;
    history.replaceState(null, '', url);
  }

  function toggleProject(btn, { scroll = true, updateHash = true } = {}) {
    const id = btn.dataset.project;
    const project = document.getElementById(id);
    if (!project) {
      console.warn(`No project found for ID: ${id}`);
      return;
    }

    const wasOpen = project.classList.contains('active');
    closeAllProjects();

    if (wasOpen) {
      if (updateHash) setHash(null);
      return;
    }

    loadEmbeds(project);
    project.classList.add('active');
    btn.setAttribute('aria-expanded', 'true');
    if (updateHash) setHash(id);

    // After the panel has finished opening, scroll only if part of it is off-screen.
    if (scroll) {
      window.setTimeout(() => {
        const panel = project.getBoundingClientRect();
        const row = btn.getBoundingClientRect();
        if (panel.bottom > window.innerHeight || row.top < 0) {
          btn.scrollIntoView({
            behavior: reducedMotion.matches ? 'auto' : 'smooth',
            block: 'start'
          });
        }
      }, reducedMotion.matches ? 0 : 420);
    }
  }

  trackButtons.forEach(btn => {
    btn.addEventListener('click', () => toggleProject(btn));
  });

  // On mobile the title truncates in the row, so each panel starts with the
  // full title / type / year. Hidden from screen readers (the heading already says it).
  trackButtons.forEach(btn => {
    const project = document.getElementById(btn.dataset.project);
    if (!project) return;

    const text = sel => btn.querySelector(sel)?.textContent.trim() || '';

    const meta = document.createElement('div');
    meta.className = 'project-meta';
    meta.setAttribute('aria-hidden', 'true');

    const title = document.createElement('span');
    title.className = 'project-meta-title';
    title.textContent = text('.title');

    const sub = document.createElement('span');
    sub.className = 'project-meta-sub';
    sub.textContent = `${text('.type')} \u00B7 ${text('.year')}`;

    meta.append(title, sub);
    project.prepend(meta);
  });

  // Deep links: aleksandra-mitrovic.com/#before-the-storm opens that project.
  function openFromHash() {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const btn = trackButtons.find(b => b.dataset.project === id);
    if (btn && btn.getAttribute('aria-expanded') !== 'true') {
      toggleProject(btn, { updateHash: false });
    }
  }

  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  // ---------- READ MORE ----------
  document.addEventListener('click', e => {
    const btn = e.target.closest('.read-more-btn');
    if (!btn) return;

    const description = btn.closest('.description');
    const expanded = description.classList.toggle('expanded');
    btn.setAttribute('aria-expanded', String(expanded));
    btn.textContent = expanded ? 'Read less' : 'Read more';
  });

  // ---------- IMAGE LIGHTBOX ----------
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const closeBtn = lightbox.querySelector('.lightbox-close');
  const prevBtn = lightbox.querySelector('.lightbox-prev');
  const nextBtn = lightbox.querySelector('.lightbox-next');

  let group = [];
  let index = 0;
  let returnFocusTo = null;

  function showImage(i) {
    index = (i + group.length) % group.length;
    const source = group[index];
    lightboxImg.src = source.src;
    lightboxImg.alt = source.alt;
  }

  function openLightbox(img) {
    const stack = img.closest('.image-stack');
    group = Array.from(stack.querySelectorAll('img'));
    returnFocusTo = document.activeElement;

    prevBtn.hidden = nextBtn.hidden = group.length < 2;
    showImage(group.indexOf(img));

    lightbox.classList.add('open');
    document.documentElement.classList.add('no-scroll');
    closeBtn.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.documentElement.classList.remove('no-scroll');
    lightboxImg.removeAttribute('src');
    if (returnFocusTo) returnFocusTo.focus();
  }

  document.querySelectorAll('.img-btn').forEach(btn => {
    btn.addEventListener('click', () => openLightbox(btn.querySelector('img')));
  });

  lightbox.addEventListener('click', e => {
    if (e.target.closest('.lightbox-prev')) return showImage(index - 1);
    if (e.target.closest('.lightbox-next')) return showImage(index + 1);
    closeLightbox();
  });

  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('open')) {
      if (e.key === 'Escape' && info.classList.contains('open')) {
        setInfoOpen(false);
        infoToggle.focus();
      }
      return;
    }

    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft' && group.length > 1) showImage(index - 1);
    if (e.key === 'ArrowRight' && group.length > 1) showImage(index + 1);

    // keep Tab inside the lightbox while it is open
    if (e.key === 'Tab') {
      const focusable = [closeBtn, prevBtn, nextBtn].filter(b => !b.hidden);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
})();
