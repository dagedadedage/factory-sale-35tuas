(function () {
  'use strict';

  var root = document.documentElement;
  var header = document.getElementById('siteHeader');
  var progress = document.getElementById('progressBar');
  var toggle = document.getElementById('langToggle');
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var closeBtn = document.getElementById('lightboxClose');
  var prevBtn = document.getElementById('lightboxPrev');
  var nextBtn = document.getElementById('lightboxNext');
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var current = -1;
  var lastFocus = null;

  /* ------------------------------------------------------------------------
     Language. ?lang=zh wins, then a stored choice, then English.
     ------------------------------------------------------------------------ */
  function setLang(lang, persist) {
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : 'en');
    if (toggle) {
      toggle.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
    }
    if (persist) {
      try { localStorage.setItem('factoryDeckLang', lang); } catch (e) { /* private mode */ }
    }
  }

  function currentLang() {
    return root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
  }

  var params = new URLSearchParams(window.location.search);
  var initial = params.get('lang');
  if (initial !== 'zh' && initial !== 'en') {
    try { initial = localStorage.getItem('factoryDeckLang'); } catch (e) { initial = null; }
  }
  setLang(initial === 'zh' ? 'zh' : 'en', false);

  /* ------------------------------------------------------------------------
     Print/PDF pass. Swap in smaller images, and a cover with the scrim baked
     in, so the exported PDF stays light and keeps its cover contrast even
     when a PDF image optimiser drops CSS gradient patterns.
     ------------------------------------------------------------------------ */
  if (params.get('print') === '1') {
    document.querySelectorAll('[data-print-src]').forEach(function (img) {
      var picture = img.closest ? img.closest('picture') : null;
      if (picture) {
        Array.prototype.slice.call(picture.querySelectorAll('source')).forEach(function (source) {
          source.remove();
        });
      }
      img.src = img.getAttribute('data-print-src');
    });
    var heroMedia = document.querySelector('.hero-media');
    if (heroMedia) heroMedia.classList.add('print-baked');
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = currentLang() === 'zh' ? 'en' : 'zh';
      setLang(next, true);
      if (lightbox && !lightbox.hidden && current >= 0) {
        lightboxCaption.textContent = captionFor(shots[current]);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Header state and reading progress.
     ------------------------------------------------------------------------ */
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('scrolled', y > 24);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
      progress.style.width = pct + '%';
    }
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------------
     Reveal on scroll.
     ------------------------------------------------------------------------ */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ------------------------------------------------------------------------
     Lightbox.
     ------------------------------------------------------------------------ */
  function captionFor(el) {
    return el.getAttribute('data-caption-' + currentLang()) || '';
  }

  function openAt(index) {
    if (!lightbox || index < 0 || index >= shots.length) return;
    current = index;
    var link = shots[index];
    var img = link.querySelector('img');
    lightboxImg.src = link.getAttribute('href');
    lightboxImg.alt = img ? img.alt : '';
    lightboxCaption.textContent = captionFor(link);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function step(delta) {
    if (!shots.length) return;
    openAt((current + delta + shots.length) % shots.length);
  }

  shots.forEach(function (link, index) {
    link.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      lastFocus = link;
      openAt(index);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    }
  });

  /* ------------------------------------------------------------------------
     Print prep — make every reveal visible before the PDF engine runs.
     ------------------------------------------------------------------------ */
  window.addEventListener('beforeprint', function () {
    reveals.forEach(function (el) { el.classList.add('in'); });
  });
})();
