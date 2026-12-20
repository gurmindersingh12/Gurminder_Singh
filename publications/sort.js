(() => {
  'use strict';

  const table = document.querySelector('#publication-list, #talk-list');
  const body = table.tBodies[0];
  // Start each sort from the original publication order to keep ties consistent.
  const rows = Array.from(body.rows);

  function sortRows(column, ascending) {
    const direction = ascending ? 1 : -1;
    body.append(...rows.slice().sort((a, b) =>
      direction * (Number(a.cells[column].textContent) - Number(b.cells[column].textContent))
    ));
  }

  const initialHeader = table.querySelector('th[aria-sort]');
  sortRows(initialHeader.cellIndex, initialHeader.getAttribute('aria-sort') === 'ascending');

  const headers = table.querySelectorAll('th[data-sort]');
  for (const header of headers) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = header.textContent;
    button.title = headers.length === 1 ? 'Oldest first'
      : header.dataset.sort === 'year' ? 'Newest first' : 'Most cited first';
    button.addEventListener('click', () => {
      const active = header.getAttribute('aria-sort');
      if (active && headers.length > 1) return;
      const ascending = active === 'descending';
      sortRows(header.cellIndex, ascending);
      table.querySelector('th[aria-sort]').removeAttribute('aria-sort');
      header.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
      if (headers.length === 1) button.title = ascending ? 'Newest first' : 'Oldest first';
    });
    header.replaceChildren(button);
  }
})();
