(() => {
  'use strict';

  const panel = document.querySelector('.citation-panel');
  const records = [...(window.publications || []), ...(window.conferences || [])];
  const byPath = new Map();
  for (const work of records) {
    const path = work.page || (work.id && 'publications/' + work.id + '/');
    if (path) byPath.set(new URL('../' + path, document.baseURI).href, work);
  }

  // Count each citation once per cited work, including the two poster abstracts.
  const works = Array.from(document.querySelectorAll('a.work'), link => ({
    link,
    citations: byPath.get(link.href)?.citingPapers || []
  }));
  const yearOf = entry => Number(entry.citationYear ?? entry.year);
  const totals = new Map();
  const citations = works.flatMap(work => work.citations);
  for (const entry of citations) {
    const year = yearOf(entry);
    if (Number.isInteger(year) && year > 0) totals.set(year, (totals.get(year) || 0) + 1);
  }
  if (!totals.size) return;

  function renderMetrics(period, since) {
    const counts = works.map(({ citations }) => since
      ? citations.filter(entry => yearOf(entry) >= since).length
      : citations.length
    ).sort((a, b) => b - a);
    const hIndex = counts.filter((count, index) => count >= index + 1).length;
    const i10Index = counts.filter(count => count >= 10).length;
    document.getElementById('citation-' + period).textContent = counts.reduce((sum, count) => sum + count, 0);
    document.getElementById('h-index-' + period).textContent = hIndex;
    document.getElementById('i10-index-' + period).textContent = i10Index;
  }

  const since = new Date().getFullYear() - 5;
  document.getElementById('recent-period').textContent = 'Since ' + since;
  renderMetrics('total');
  renderMetrics('recent', since);

  const dialog = document.getElementById('citation-details');
  const select = document.getElementById('citation-year');
  const results = dialog.querySelector('.citation-results');
  const first = Math.min(...totals.keys());
  const last = Math.max(...totals.keys());
  select.add(new Option('All years (' + citations.length + ')', ''));
  for (let year = last; year >= first; year--) {
    if (totals.has(year)) select.add(new Option(year + ' (' + totals.get(year) + ')', year));
  }

  function showResults() {
    const year = Number(select.value);
    const groups = works.map(({ link, citations }) => ({
      link,
      items: year ? citations.filter(entry => yearOf(entry) === year) : citations
    })).filter(group => group.items.length).sort((a, b) => b.items.length - a.items.length);
    results.replaceChildren();
    for (const { link, items } of groups) {
      const heading = document.createElement('h3');
      const paper = link.cloneNode(true);
      paper.removeAttribute('class');
      paper.hash = 'cited-by';
      heading.append(paper, ' (' + items.length + ')');
      const list = document.createElement('ul');
      for (const item of items) {
        const li = document.createElement('li');
        const source = document.createElement('a');
        if (/^https?:\/\//i.test(item.url)) source.href = item.url;
        source.textContent = item.title.replace(/<[^>]*>/g, '');
        li.append(source);
        if (!year && yearOf(item)) li.append(' · ' + yearOf(item));
        list.append(li);
      }
      results.append(heading, list);
    }
    results.scrollTop = 0;
  }

  function openCitations(year = '') {
    select.value = year;
    showResults();
    dialog.showModal();
  }
  document.getElementById('all-citations').addEventListener('click', () => openCitations());
  select.addEventListener('change', showResults);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  const scale = panel.querySelector('.chart-scale');
  const years = panel.querySelector('.chart-years');
  const maximum = Math.max(...totals.values());
  const step = maximum <= 20 ? Math.ceil(maximum / 4) : Math.ceil(maximum / 20) * 5;
  for (let tick = 4; tick >= 0; tick--) {
    const label = document.createElement('span');
    label.textContent = tick * step;
    scale.append(label);
  }

  for (let year = first; year <= last; year++) {
    const n = totals.get(year) || 0;
    const column = document.createElement('button');
    column.type = 'button';
    column.disabled = !n;
    column.setAttribute('aria-haspopup', 'dialog');
    column.setAttribute('aria-label', year + ', ' + n + (n === 1 ? ' citation' : ' citations'));
    const bar = document.createElement('span');
    bar.className = 'year-bar';
    bar.style.height = (100 * n / (4 * step)) + '%';
    const value = document.createElement('span');
    value.textContent = n;
    bar.append(value);
    const label = document.createElement('span');
    label.className = 'year-label';
    label.textContent = year;
    column.append(bar, label);
    column.addEventListener('click', () => openCitations(year));
    years.append(column);
  }
  panel.hidden = false;
})();
