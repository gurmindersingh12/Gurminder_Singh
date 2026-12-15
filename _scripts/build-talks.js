// Run "node _scripts/build-talks.js" after updating conferences in data.js.
// A talkId identifies one abstract. Reuse it for appearances at multiple meetings.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { conferences } = require('../data.js');
const root = path.join(__dirname, '..');
const { site, buildSitemap } = require('./build-sitemap.js');
const talks = new Map();
const series = new Map();
const plain = value => value.replace(/<[^>]+>/g, '').trim();
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const inline = value => escape(value.trim()).replace(/&lt;(\/?(?:i|em|sub|sup))&gt;/g, '<$1>');
const key = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');

for (const entry of [...conferences].sort((a, b) => b.year - a.year)) {
  const { talkId, year, title, abstract } = entry;
  if (!/^[a-z0-9-]+$/.test(talkId || '') || !entry.series || !abstract) {
    throw new Error('Incomplete conference entry: ' + title);
  }
  if (!series.has(entry.series)) series.set(entry.series, new Set());
  series.get(entry.series).add(year);
  if (!talks.has(talkId)) talks.set(talkId, []);
  const group = talks.get(talkId);
  if (group.length && ['title', 'authors', 'firstAuthor', 'abstract', 'year'].some(field => group[0][field] !== entry[field])) {
    throw new Error('Different abstracts share a talkId: ' + talkId);
  }
  group.push(entry);
}

function authorList(entry, fullName = false) {
  return plain(entry.authors).split(/, (?:and )?| and /).map((author, index) => {
    if (fullName && index === 0 && entry.firstAuthor) return escape(entry.firstAuthor);
    if (fullName && author === 'Singh G') return 'Gurminder Singh';
    return escape(author.replace(/^(.+) ([A-Z]+)$/, '$2 $1'));
  });
}

function writePage(folder, html) {
  const dir = path.join(root, 'talks', folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html + '\n');
}

function meetingLink(entry) {
  const meeting = inline(entry.conference);
  return entry.url && entry.url.startsWith('https://')
    ? `<a href="${escape(entry.url)}">${meeting}</a>` : meeting;
}

function scholarRecord(entry, canonical) {
  // A poster also listed in Publications must have one consistent byline and date.
  if (entry.page) {
    const source = fs.readFileSync(path.join(root, entry.page, 'index.html'), 'utf8');
    const tags = source.match(/<meta name="citation_[^>]+>/g) || [];
    const authors = Array.from(source.matchAll(/<span class="citation_author">([^<]+)<\/span>/g), m => m[1]);
    if (!authors.length || tags.filter(tag => tag.includes('"citation_author"')).length !== authors.length ||
        !tags.some(tag => tag.includes('name="citation_abstract_html_url" content="' + canonical + '"'))) {
      throw new Error('Check the publication metadata for ' + entry.page);
    }
    return { authors, tags };
  }

  const authors = authorList(entry, true);
  const meeting = plain(entry.conference).split(', ').slice(0, -2).join(', ');
  const tags = [
    `<meta name="citation_title" content="${escape(plain(entry.title))}">`,
    ...authors.map(author => `<meta name="citation_author" content="${author}">`),
    `<meta name="citation_publication_date" content="${entry.year}">`,
    `<meta name="citation_conference_title" content="${escape(meeting)}">`,
    `<meta name="citation_abstract_html_url" content="${canonical}">`
  ];
  return { authors, tags };
}

function abstractPage(group) {
  const entry = group[0];
  const title = escape(plain(entry.title));
  const canonical = site + (entry.page || 'talks/' + entry.talkId + '/');
  const { authors, tags } = scholarRecord(entry, canonical);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | Gurminder Singh</title>
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="../../assets/site-icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../../publications/publications.css">
  ${tags.join('\n  ')}
</head>
<body>
  <header>
    <nav aria-label="Site navigation">
      <a class="name" href="../../">Gurminder Singh</a>
      <a href="../">Talks and posters</a>
    </nav>
  </header>
  <main>
    <article>
      <h1 class="citation_title">${inline(entry.title)}</h1>
      <dl>
        <div class="authors"><dt>Authors</dt><dd>${authors.map(author => `<span class="citation_author">${author}</span>`).join(', ')}</dd></div>
        <div class="abstract"><dt id="abstract-label">Abstract</dt><dd><p id="abstract" aria-labelledby="abstract-label">${inline(entry.abstract)}</p></dd></div>
        <div><dt>Year</dt><dd>${entry.year}</dd></div>
        <div><dt>${group.length === 1 ? 'Conference' : 'Conferences'}</dt><dd>
          ${group.map(item => `<p>${meetingLink(item)}</p>`).join('\n          ')}
        </dd></div>${[
          ['Presenter', entry.presenter], ['Session', entry.session],
          ['Scheduled time', entry.scheduled], ['Status', entry.status]
        ].filter(([, value]) => value).map(([label, value]) =>
          `\n        <div><dt>${label}</dt><dd>${inline(value)}</dd></div>`
        ).join('')}
      </dl>
    </article>
  </main>
</body>
</html>`;
}

function row(group) {
  const entry = group[0];
  return `        <tr>
          <td>
            <a class="work" href="${entry.talkId}/">${inline(entry.title)}</a>
            <p class="source">${authorList(entry).join(', ')}</p>
            ${group.map(item => `<p class="note" data-meeting="${key(item.series)}">${inline(item.conference)}</p>`).join('\n            ')}
          </td>
          <td>${entry.year}</td>
        </tr>`;
}

function conferenceItem([name, dates]) {
  const years = [...dates];
  const label = years.length > 1 && years[0] - years.at(-1) === years.length - 1
    ? years.at(-1) + '–' + years[0] : years.join(', ');
  return `        <li data-series="${key(name)}"><span>${escape(name)}</span> <span class="years">${label}</span></li>`;
}

writePage('', `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Talks and posters | Gurminder Singh</title>
  <meta name="description" content="Conference abstracts, talks and posters by Gurminder Singh in plant pathology, genetics and bioinformatics.">
  <link rel="canonical" href="${site}talks/">
  <link rel="icon" href="../assets/site-icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../publications/publications.css">
  <link rel="stylesheet" href="../publications/profile.css">
  <link rel="stylesheet" href="talks.css">
  <script src="../publications/sort.js" defer></script>
  <script src="talks.js" defer></script>
</head>
<body>
  <header>
    <nav aria-label="Site navigation">
      <span class="name" aria-current="page">Talks and posters</span>
    </nav>
  </header>
  <main>
    <div class="profile">
      <img src="../assets/profile.webp" width="96" height="96" alt="">
      <div>
        <h1>Gurminder Singh</h1>
        <p>Plant pathology, genetics and bioinformatics</p>
        <div class="links">
          <a href="../portfolio.html">Portfolio</a>
          <a href="../">Publications</a>
        </div>
      </div>
    </div>
    <aside class="index-panel" aria-labelledby="conferences">
      <div class="index-heading">
        <h2 id="conferences">Conferences</h2>
        <button type="button" id="view-all" hidden>View all</button>
      </div>
      <ul id="meetings">
${[...series].map(conferenceItem).join('\n')}
      </ul>
    </aside>
    <table id="talk-list" aria-label="Talks and posters">
      <thead>
        <tr><th scope="col">Title</th><th scope="col" data-sort="year" aria-sort="descending">Year</th></tr>
      </thead>
      <tbody>
${[...talks.values()].map(row).join('\n')}
      </tbody>
    </table>
  </main>
</body>
</html>`);

for (const [id, group] of talks) writePage(id, abstractPage(group));

buildSitemap();
