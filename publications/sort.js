(() => {
  'use strict';

  const table = document.getElementById('publication-list');
  const body = table.tBodies[0];
  // Start each sort from the original publication order to keep ties consistent.
  const rows = Array.from(body.rows);

  for (const header of table.querySelectorAll('th[data-sort]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = header.textContent;
    button.title = header.dataset.sort === 'year' ? 'Newest first' : 'Most cited first';
    button.addEventListener('click', () => {
      if (header.hasAttribute('aria-sort')) return;
      const column = header.cellIndex;
      const sorted = rows.slice().sort((a, b) =>
        Number(b.cells[column].textContent) - Number(a.cells[column].textContent)
      );
      body.append(...sorted);
      table.querySelector('th[aria-sort]').removeAttribute('aria-sort');
      header.setAttribute('aria-sort', 'descending');
    });
    header.replaceChildren(button);
  }
})();
