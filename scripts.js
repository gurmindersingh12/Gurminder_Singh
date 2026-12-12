(() => {
  'use strict';

  const doc = document.documentElement;
  const themeToggle = document.querySelector('.theme-toggle');
  const rawPublications = (() => {
    try {
      if (Array.isArray(window.publications)) return window.publications;
      if (typeof publications !== 'undefined' && Array.isArray(publications)) return publications;
    } catch (_) {
      return [];
    }
    return [];
  })();

  const rawConferences = (() => {
    try {
      if (Array.isArray(window.conferences)) return window.conferences;
      if (typeof conferences !== 'undefined' && Array.isArray(conferences)) return conferences;
    } catch (_) {
      return [];
    }
    return [];
  })();

  function getCitationCount(item) {
    return Number.parseInt(item?.citations ?? item?.citingPapers?.length, 10) || 0;
  }

  function renderStats() {
    if (!rawPublications.length && !rawConferences.length) return;
    const citedWorks = [...rawPublications, ...rawConferences.filter(item => item.page)];
    const citationTotal = citedWorks.reduce((sum, item) => sum + getCitationCount(item), 0);
    const stats = {
      '#stat-publications': rawPublications.length,
      '#stat-conferences': rawConferences.length,
      '#stat-citations': citationTotal,
    };

    Object.entries(stats).forEach(([selector, value]) => {
      const element = document.querySelector(selector);
      if (element) element.textContent = String(value);
    });
    const metrics = document.querySelector('.metrics');
    if (metrics) metrics.hidden = false;
  }

  function initTheme() {
    if (!themeToggle) return;
    const themeColor = document.querySelector('meta[name="theme-color"]');

    function applyTheme(theme) {
      doc.dataset.theme = theme;
      const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`;
      themeToggle.setAttribute('aria-label', label);
      themeToggle.title = label;
      const icon = themeToggle.querySelector('[aria-hidden="true"]');
      if (icon) icon.textContent = theme === 'dark' ? '☼' : '☾';
      if (themeColor) themeColor.content = getComputedStyle(document.body).backgroundColor;
    }

    // The inline head script restores the saved preference before the page paints.
    applyTheme(doc.dataset.theme === 'dark' ? 'dark' : 'light');
    themeToggle.hidden = false;
    themeToggle.addEventListener('click', () => {
      const theme = doc.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(theme);
      try { window.localStorage.setItem('portfolio-theme', theme); } catch (_) {}
    });
  }

  function init() {
    renderStats();
    initTheme();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
