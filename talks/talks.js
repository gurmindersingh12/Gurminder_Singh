(() => {
  'use strict';

  const meetings = document.getElementById('meetings');
  const rows = Array.from(document.querySelectorAll('#talk-list tbody tr'));
  const reset = document.getElementById('view-all');
  const select = document.createElement('select');
  select.setAttribute('aria-labelledby', 'conferences');
  select.add(new Option('All conferences', ''));
  const buttons = new Map();

  for (const item of meetings.children) {
    const id = item.dataset.series;
    select.add(new Option(item.textContent.trim(), id));
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...item.children);
    button.addEventListener('click', () => choose(select.value === id ? '' : id));
    buttons.set(id, button);
    item.append(button);
  }
  meetings.before(select);

  function filter(id) {
    select.value = id;
    reset.hidden = !id;
    for (const [key, button] of buttons) {
      button.setAttribute('aria-pressed', String(id === key));
    }
    for (const row of rows) {
      const venues = row.querySelectorAll('[data-meeting]');
      for (const venue of venues) {
        venue.hidden = Boolean(id && venue.dataset.meeting !== id);
      }
      row.hidden = !row.querySelector('[data-meeting]:not([hidden])');
    }
  }

  // Retain the chosen conference when returning from an abstract.
  function choose(id) {
    filter(id);
    const url = new URL(location.href);
    if (id) url.searchParams.set('conference', id);
    else url.searchParams.delete('conference');
    history.replaceState(null, '', url);
  }

  reset.addEventListener('click', () => {
    const active = buttons.get(select.value);
    choose('');
    active?.focus({ preventScroll: true });
  });
  select.addEventListener('change', () => choose(select.value));
  const selected = new URL(location.href).searchParams.get('conference');
  filter(buttons.has(selected) ? selected : '');
})();
