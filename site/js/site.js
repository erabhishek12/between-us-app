/* site.js — the only script. No dependencies, no network calls.
   Three jobs: mobile menu, scroll reveal, and the games filter. */
(function () {
  'use strict';

  // ── mobile menu ──────────────────────────────────────────────────────────
  var menuBtn = document.getElementById('menuBtn');
  var links = document.getElementById('navLinks');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        links.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ── year ─────────────────────────────────────────────────────────────────
  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  // ── reveal on scroll (respecting reduced motion) ─────────────────────────
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var targets = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (t) { t.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach(function (t) { io.observe(t); });
  }

  // ── games filter ─────────────────────────────────────────────────────────
  var filterBar = document.getElementById('filters');
  if (filterBar) {
    var cards = document.querySelectorAll('[data-modes]');
    var countEl = document.getElementById('gameCount');
    function apply(kind) {
      var shown = 0;
      cards.forEach(function (c) {
        var modes = c.getAttribute('data-modes');
        var bands = c.getAttribute('data-bands');
        var ok = kind === 'all'
          || (kind === 'together' && modes !== 'ld')
          || (kind === 'ld' && modes === 'ld')
          || (kind === 'levels' && bands !== 'none');
        c.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = shown + ' game' + (shown === 1 ? '' : 's');
    }
    filterBar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b) return;
      filterBar.querySelectorAll('button').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      apply(b.getAttribute('data-filter'));
    });
    apply('all');
  }
})();
