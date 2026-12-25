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
    var desktop = window.matchMedia('(min-width: 1100px)');
    var outside = $$('.skip-link, main, .footer, .bottom-bar, .logo');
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

  /* ---------- Scroll reveal and steps line ---------- */
  $$('.step, .footer__grid > *, .form-box').forEach(function (el) {
    el.classList.add('reveal');
    if (!el.classList.contains('form-box')) el.parentElement.setAttribute('data-stagger', '');
  });
  var revealEls = $$('.reveal, .steps');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        el.classList.add('is-visible');
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) {
      // Cards in the same row follow each other by 100ms.
      if (el.classList.contains('reveal') && el.parentElement.hasAttribute('data-stagger')) {
        var index = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.setProperty('--delay', (index % 4) * 100 + 'ms');
      }
      observer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Preselect service from ?service=ID ---------- */
  var requested = new URLSearchParams(window.location.search).get('service');
  var select = $('#quote-form select[name="service"]');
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
