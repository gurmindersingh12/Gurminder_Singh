(() => {
  'use strict';

  const doc = document.documentElement;
  const themeToggle = document.querySelector('.theme-toggle');
  const dialog = document.querySelector('#detail-dialog');
  const dialogContent = document.querySelector('#dialog-content');
  const dialogClose = document.querySelector('.dialog-close');
  const toggleConferencesButton = document.querySelector('#toggle-conferences');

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

  const conferenceData = groupConferences(rawConferences);
  let showAllConferences = false;

  const allowedInlineTags = new Set(['I', 'EM', 'STRONG', 'B', 'U', 'SUB', 'SUP', 'BR']);

  function sanitizeHTML(value = '') {
    const template = document.createElement('template');
    template.innerHTML = String(value);

    const clean = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          clean(child);
          if (!allowedInlineTags.has(child.tagName)) {
            child.replaceWith(...child.childNodes);
            return;
          }
          [...child.attributes].forEach((attribute) => child.removeAttribute(attribute.name));
        } else if (child.nodeType !== Node.TEXT_NODE) {
          child.remove();
        }
      });
    };

    clean(template.content);
    return template.innerHTML;
  }

  function stripHTML(value = '') {
    const template = document.createElement('template');
    template.innerHTML = String(value);
    return template.content.textContent.trim().replace(/\s+/g, ' ');
  }

  function normalizeTitle(value = '') {
    return stripHTML(value)
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function groupConferences(items) {
    const groups = new Map();
    const newestFirst = [...items].sort((a, b) => Number(b.year) - Number(a.year));
    newestFirst.forEach((item, index) => {
      const key = item.talkId || normalizeTitle(item.title) || `conference-${index}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    });

    return [...groups.values()].map((entries, index) => ({
      ...entries[0],
      _index: index,
      _items: entries,
      presentationCount: entries.length,
    }));
  }

  function escapeHTML(value = '') {
    return String(value).replace(/[&<>'"]/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    }[char]));
  }

  function isSafeURL(value = '') {
    if (!value) return false;
    try {
      const url = new URL(value, window.location.href);
      return ['http:', 'https:', 'mailto:'].includes(url.protocol);
    } catch (_) {
      return false;
    }
  }

  function debounce(callback, delay = 140) {
    let timer;
    return (...args) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => callback(...args), delay);
    };
  }

  function getCitationCount(item) {
    return Number.parseInt(item?.citations ?? item?.citingPapers?.length, 10) || 0;
  }

  function getYears(items) {
    return [...new Set(items.map((item) => Number(item.year)).filter(Boolean))]
      .sort((a, b) => b - a);
  }

  function populateYearSelect(select, items) {
    if (!select) return;
    getYears(items).forEach((year) => {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = String(year);
      select.appendChild(option);
    });
  }

  function getSearchText(item) {
    const fieldsFor = (entry) => [
      entry.title,
      entry.authors,
      entry.conference,
      entry.abstract,
      entry.year,
    ];

    const fields = Array.isArray(item._items)
      ? item._items.flatMap(fieldsFor)
      : fieldsFor(item);

    return fields.map(stripHTML).join(' ').toLowerCase();
  }

  function matchesSearch(item, query) {
    if (!query) return true;
    return getSearchText(item).includes(query.toLowerCase());
  }

  function emptyStateHTML() {
    const template = document.querySelector('#empty-state-template');
    return template ? template.innerHTML : '<div class="empty-state"><strong>No matches found.</strong></div>';
  }

  function createConferenceCard(item) {
    const venue = sanitizeHTML(item.conference || '');
    const meetings = item.presentationCount > 1 ? ` · ${item.presentationCount} presentations` : '';
    return `
      <article class="result-card" data-year="${escapeHTML(item.year)}">
        <div>
          <h3>
            <button class="title-button" type="button" aria-haspopup="dialog" data-detail-index="${item._index}">${sanitizeHTML(item.title || 'Untitled abstract')}</button>
          </h3>
          <p class="card-meta-line">${venue}${meetings}</p>
        </div>
        <span class="result-year">${escapeHTML(item.year)}</span>
      </article>
    `;
  }

  function renderConferences() {
    const list = document.querySelector('#conferences-list');
    const summary = document.querySelector('#conference-summary');
    const query = document.querySelector('#conference-search')?.value.trim() || '';
    const year = document.querySelector('#conference-year')?.value || 'all';

    if (!list) return;

    if (!conferenceData.length) {
      list.innerHTML = '<p>Find conference abstracts in the <a href="talks/">talks and posters archive</a>.</p>';
      if (summary) summary.textContent = '';
      return;
    }

    const filtered = conferenceData.filter((item) => {
      const yearMatch = year === 'all' || item._items.some((entry) => String(entry.year) === year);
      return yearMatch && matchesSearch(item, query);
    });

    const shouldLimit = !showAllConferences && !query && year === 'all';
    const visible = shouldLimit ? filtered.slice(0, 6) : filtered;

    list.innerHTML = visible.length ? visible.map(createConferenceCard).join('') : emptyStateHTML();
    const browser = list.closest('.conference-browser');
    if (browser) browser.hidden = false;

    if (summary) {
      const shown = visible.length;
      summary.textContent = `${shown} of ${filtered.length} abstracts shown`;
    }

    if (toggleConferencesButton) {
      const canToggle = !query && year === 'all' && filtered.length > 6;
      toggleConferencesButton.hidden = !canToggle;
      toggleConferencesButton.textContent = showAllConferences ? 'Show fewer abstracts' : `Show all ${filtered.length} abstracts`;
    }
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

  function showDialog(html) {
    if (!dialog || !dialogContent) return;
    dialogContent.innerHTML = html;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function openDetail(item) {
    if (!item) return;
    const isConferenceGroup = Array.isArray(item._items) && item._items.length > 1;
    const venueLabel = isConferenceGroup ? 'Latest meeting' : 'Meeting';
    const venue = item.conference;
    const abstractLink = /^[a-z0-9-]+$/.test(item.talkId || '')
      ? `<a href="talks/${item.talkId}/">Abstract page</a>`
      : '';
    const presentationList = isConferenceGroup
      ? `<div class="presentation-list"><strong>Presentations</strong><ul>${item._items.map((entry) => `<li>${escapeHTML(entry.year || '')} · ${sanitizeHTML(entry.conference || 'Not listed')}</li>`).join('')}</ul></div>`
      : '';

    showDialog(`
      <p class="dialog-kicker">Conference abstract · ${escapeHTML(item.year || '')}</p>
      <h2 id="dialog-title" class="dialog-title">${sanitizeHTML(item.title || 'Untitled')}</h2>
      <div class="dialog-meta">
        <div><strong>Authors:</strong> ${sanitizeHTML(item.authors || 'Not listed')}</div>
        <div><strong>${venueLabel}:</strong> ${sanitizeHTML(venue || 'Not listed')}</div>
        ${isConferenceGroup ? `<div><strong>Presentations:</strong> ${item._items.length}</div>` : ''}
      </div>
      <div class="dialog-body">
        ${item.abstract ? `<p>${sanitizeHTML(item.abstract)}</p>` : '<p>No abstract text is currently listed for this item.</p>'}
        ${presentationList}
      </div>
      <div class="dialog-actions">
        ${abstractLink}
        ${isSafeURL(item.url) ? `<a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">Conference source</a>` : ''}
      </div>
    `);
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

  function initEvents() {
    const debouncedConfRender = debounce(renderConferences);

    document.querySelector('#conference-search')?.addEventListener('input', debouncedConfRender);
    document.querySelector('#conference-year')?.addEventListener('change', () => {
      showAllConferences = false;
      renderConferences();
    });

    toggleConferencesButton?.addEventListener('click', () => {
      showAllConferences = !showAllConferences;
      renderConferences();
    });

    document.addEventListener('click', (event) => {
      const detailButton = event.target.closest('[data-detail-index]');
      if (detailButton) {
        openDetail(conferenceData[Number(detailButton.dataset.detailIndex)]);
      }
    });

    dialogClose?.addEventListener('click', () => {
      if (typeof dialog?.close === 'function') dialog.close();
      else dialog?.removeAttribute('open');
    });

    dialog?.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      const clickedBackdrop = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
      if (clickedBackdrop && typeof dialog.close === 'function') dialog.close();
    });
  }

  function init() {
    populateYearSelect(document.querySelector('#conference-year'), rawConferences);
    renderStats();
    renderConferences();
    initTheme();
    initEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
