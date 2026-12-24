/* Sarvion shared script. Vanilla JavaScript, no dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Copyright year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Shrinking header ---------- */
  var header = $('.header');
  if (header) {
    var onScroll = function () {
      var y = window.scrollY;
      // Two thresholds stop the header flickering when its height changes.
      if (y > 80) header.classList.add('is-scrolled');
      else if (y < 40) header.classList.remove('is-scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobile menu ---------- */
  var toggle = $('.nav-toggle');
  var nav = $('#site-nav');
  var backdrop = $('.nav-backdrop');
  if (toggle && nav && backdrop) {
    var desktop = window.matchMedia('(min-width: 992px)');
    var outside = $$('.skip-link, .topbar, main, .footer, .bottom-bar, .logo');
    var setMenu = function (open, returnFocus) {
      nav.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      root.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      outside.forEach(function (el) { el.inert = open; });
      if (open) {
        nav.setAttribute('role', 'dialog');
        nav.setAttribute('aria-modal', 'true');
        window.setTimeout(function () { $('.nav__close', nav).focus(); }, 50);
      } else {
        nav.removeAttribute('role');
        nav.removeAttribute('aria-modal');
        if (returnFocus) toggle.focus();
      }
    };
    toggle.addEventListener('click', function () { setMenu(true); });
    $('.nav__close', nav).addEventListener('click', function () { setMenu(false, true); });
    backdrop.addEventListener('click', function () { setMenu(false, true); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false, true); return; }
      if (e.key !== 'Tab') return;
      var items = $$('a[href], button', nav).filter(function (el) { return el.offsetParent !== null; });
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    desktop.addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Swipe helper ---------- */
  function onSwipe(el, callback) {
    var x = null;
    var y = null;
    el.addEventListener('touchstart', function (e) { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x === null) return;
      var dx = e.changedTouches[0].clientX - x;
      var dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) callback(dx < 0 ? 1 : -1);
      x = null;
    }, { passive: true });
  }

  /* ---------- Hero slider ---------- */
  var hero = $('.hero');
  if (hero) {
    var slides = $$('.slide', hero);
    var dots = $$('.dot', hero);
    var pauseBtn = $('[data-hero="pause"]', hero);
    var current = 0;
    var timer = null;
    var paused = reducedMotion;
    var held = false;

    var schedule = function () {
      window.clearTimeout(timer);
      if (!paused && !held && !document.hidden) {
        timer = window.setTimeout(function () { show(current + 1); }, 6000);
      }
    };
    var show = function (index) {
      var next = (index + slides.length) % slides.length;
      if (next !== current && next === 0) slides[0].classList.add('slide--animate');
      current = next;
      slides.forEach(function (slide, i) {
        var active = i === current;
        slide.classList.toggle('is-active', active);
        slide.inert = !active;
        slide.setAttribute('aria-hidden', String(!active));
      });
      dots.forEach(function (dot, i) { dot.setAttribute('aria-current', String(i === current)); });
      schedule();
    };
    var setPaused = function (value) {
      paused = value;
      hero.classList.toggle('is-paused', value);
      pauseBtn.setAttribute('aria-label', value ? 'Play slideshow' : 'Pause slideshow');
      $('.i-pause', pauseBtn).style.display = value ? 'none' : '';
      $('.i-play', pauseBtn).style.display = value ? '' : 'none';
      schedule();
    };

    $('[data-hero="prev"]', hero).addEventListener('click', function () { show(current - 1); });
    $('[data-hero="next"]', hero).addEventListener('click', function () { show(current + 1); });
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    dots.forEach(function (dot, i) { dot.addEventListener('click', function () { show(i); }); });
    // Hold autoplay while a keyboard user is reading or using a slide.
    hero.addEventListener('focusin', function (e) {
      if (e.target.matches(':focus-visible')) { held = true; schedule(); }
    });
    hero.addEventListener('focusout', function (e) {
      if (!hero.contains(e.relatedTarget)) { held = false; schedule(); }
    });
    document.addEventListener('visibilitychange', schedule);
    onSwipe(hero, function (dir) { show(current + dir); });
    setPaused(paused);
    show(0);
  }

  /* ---------- Testimonials ---------- */
  var track = $('.quotes');
  var quotesNav = $('.quotes-nav');
  if (track && quotesNav) {
    var items = $$(':scope > li', track);
    var dotBox = $('.dots', quotesNav);
    var page = 0;
    var perView = 1;
    var pages = items.length;

    var go = function (index) {
      var target = (index + pages) % pages;
      var item = items[Math.min(target * perView, items.length - 1)];
      track.scrollTo({ left: item.offsetLeft - items[0].offsetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
      mark(target);
    };
    var mark = function (index) {
      page = index;
      $$('.dot', dotBox).forEach(function (dot, i) { dot.setAttribute('aria-current', String(i === page)); });
    };
    var build = function () {
      perView = window.matchMedia('(min-width: 992px)').matches ? 2 : 1;
      pages = Math.ceil(items.length / perView);
      dotBox.textContent = '';
      for (var i = 0; i < pages; i++) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'dot';
        dot.setAttribute('aria-label', 'Show reviews page ' + (i + 1));
        dot.addEventListener('click', go.bind(null, i));
        dotBox.appendChild(dot);
      }
      go(0);
    };
    $('[data-quotes="prev"]', quotesNav).addEventListener('click', function () { go(page - 1); });
    $('[data-quotes="next"]', quotesNav).addEventListener('click', function () { go(page + 1); });
    var scrollTimer;
    track.addEventListener('scroll', function () {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(function () {
        var step = track.clientWidth + 24;
        mark(Math.min(pages - 1, Math.round(track.scrollLeft / step)));
      }, 100);
    }, { passive: true });
    window.matchMedia('(min-width: 992px)').addEventListener('change', build);
    build();
  }

  /* ---------- Count up ---------- */
  function countUp(el) {
    var final = el.textContent.trim();
    var match = final.match(/^(\D*)(\d[\d,]*)(\D*)$/);
    // Placeholders and non-numeric values stay as written.
    if (!match || reducedMotion) return;
    var target = parseInt(match[2].replace(/,/g, ''), 10);
    var start = null;
    var frame = function (time) {
      if (start === null) start = time;
      var progress = Math.min(1, (time - start) / 1800);
      el.textContent = match[1] + Math.round(target * progress).toLocaleString('en-CA') + match[3];
      if (progress < 1) window.requestAnimationFrame(frame);
      else el.textContent = final;
    };
    window.requestAnimationFrame(frame);
  }

  /* ---------- Scroll reveal, steps line and counters ---------- */
  var revealEls = $$('.reveal, .steps, [data-count]');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        el.classList.add('is-visible');
        if (el.hasAttribute('data-count')) countUp(el);
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) {
      // Cards in the same row follow each other by 100ms.
      if (el.classList.contains('reveal') && !el.dataset.from && el.parentElement.hasAttribute('data-stagger')) {
        var index = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.setProperty('--delay', (index % 4) * 100 + 'ms');
      }
      observer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- FAQ: animate closing ---------- */
  $$('.faq details').forEach(function (details) {
    var summary = $('summary', details);
    var timeout;
    summary.addEventListener('click', function (e) {
      if (reducedMotion || !details.open) {
        details.classList.remove('is-closing');
        return;
      }
      e.preventDefault();
      if (details.classList.contains('is-closing')) {
        window.clearTimeout(timeout);
        details.classList.remove('is-closing');
        return;
      }
      details.classList.add('is-closing');
      timeout = window.setTimeout(function () {
        details.open = false;
        details.classList.remove('is-closing');
      }, 300);
    });
  });

  /* ---------- Video pop-up ----------
     Add a button with class "play" and data-video="URL" to enable. */
  $$('.play[data-video]').forEach(function (button) {
    button.addEventListener('click', function () {
      var url = button.getAttribute('data-video');
      var youtube = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
      var vimeo = url.match(/vimeo\.com\/(\d+)/);
      if (youtube) url = 'https://www.youtube-nocookie.com/embed/' + youtube[1] + '?autoplay=1';
      else if (vimeo) url = 'https://player.vimeo.com/video/' + vimeo[1] + '?autoplay=1';

      var dialog = document.createElement('dialog');
      dialog.className = 'video-dialog';
      dialog.setAttribute('aria-label', 'Company video');
      dialog.innerHTML = '<div class="video-dialog__bar"><button type="button" aria-label="Close video">' +
        '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
        '<div class="video-dialog__frame"></div>';
      var player = document.createElement(/\.(mp4|webm)(\?|$)/i.test(url) ? 'video' : 'iframe');
      player.src = url;
      if (player.tagName === 'VIDEO') { player.controls = true; player.autoplay = true; }
      else { player.title = 'Company video'; player.allow = 'autoplay; fullscreen'; }
      $('.video-dialog__frame', dialog).appendChild(player);
      document.body.appendChild(dialog);
      $('button', dialog).addEventListener('click', function () { dialog.close(); });
      dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
      dialog.addEventListener('close', function () { dialog.remove(); button.focus(); });
      dialog.showModal();
    });
  });

  /* ---------- Preselect service from ?service=ID ---------- */
  var requested = new URLSearchParams(window.location.search).get('service');
  var select = $('#contact-form select[name="service"]');
  if (requested && select) {
    $$('option', select).forEach(function (option) {
      if (option.value === requested) select.value = requested;
    });
  }

  /* ---------- Forms ---------- */
  function validate(field) {
    var value = field.value.trim();
    var message = '';
    if (field.required && !value) {
      message = field.tagName === 'SELECT' ? 'Please choose a service.' : 'Please fill in this field.';
    } else if (value && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      message = 'Please enter a valid email address.';
    } else if (value && field.type === 'tel' && value.replace(/\D/g, '').length < 10) {
      message = 'Please enter a phone number with area code.';
    }
    var error = document.getElementById(field.id + '-error');
    if (error) error.textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !message;
  }

  $$('form[data-form]').forEach(function (form) {
    var button = $('button[type="submit"]', form);
    var status = $('.form-status', form);
    var fields = $$('input, select, textarea', form).filter(function (el) {
      return el.type !== 'checkbox' && el.name !== 'website';
    });
    form.noValidate = true;

    fields.forEach(function (field) {
      field.addEventListener('input', function () {
        if (field.hasAttribute('aria-invalid')) validate(field);
      });
    });

    var report = function (ok) {
      status.className = 'form-status ' + (ok ? 'is-success' : 'is-error');
      status.textContent = ok ? form.dataset.success : form.dataset.error;
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.textContent = '';
      var invalid = fields.filter(function (field) { return !validate(field); });
      if (invalid.length) { invalid[0].focus(); return; }
      if (form.elements.website.value) return; // Honeypot: ignore bots.

      var endpoint = form.getAttribute('action');
      if (!endpoint || endpoint.indexOf('{{') !== -1) { report(false); return; }

      button.disabled = true;
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          form.reset();
          report(true);
        })
        .catch(function () { report(false); })
        .then(function () { button.disabled = false; });
    });
  });
})();
