// Run with Node after editing a publication, its links or a hosted PDF.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const site = 'https://gurmindersingh12.github.io/Gurminder_Singh/';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

// Rebuilding an unchanged page must not make it look new. Omit dates when
// no reliable history is available, such as in a downloaded source archive.
function modificationDates() {
  if (!fs.existsSync(path.join(root, '.git')) || git('rev-parse', '--is-shallow-repository') === 'true') {
    return () => '';
  }
  const pending = new Set(git('diff', 'HEAD', '--name-only').split('\n'));
  const today = new Date().toISOString().slice(0, 10);
  return file => pending.has(file) ? today : git('log', '-1', '--format=%cs', '--', file);
}

function buildSitemap() {
  const urls = new Map();
  const add = (url, file) => {
    if (urls.has(url)) throw new Error('Duplicate sitemap URL: ' + url);
    urls.set(url, file);
  };
  const homepage = read('index.html');
  const talks = read('talks/index.html');
  for (const file of ['index.html', 'talks/index.html', 'portfolio.html']) {
    add(site + file.replace(/index\.html$/, ''), file);
  }

  for (const section of ['publications', 'talks']) {
    const listing = section === 'publications' ? homepage : talks;
    for (const dir of fs.readdirSync(path.join(root, section), { withFileTypes: true })) {
      if (!dir.isDirectory()) continue;
      const folder = section + '/' + dir.name + '/';
      const file = folder + 'index.html';
      if (!fs.existsSync(path.join(root, file))) continue;
      const html = read(file);
      const href = section === 'publications' ? folder : dir.name + '/';
      if (!listing.includes('href="' + href + '"')) throw new Error('Missing browse link to ' + file);
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      const meta = name => html.match(new RegExp('<meta name="citation_' + name + '" content="([^"]+)"'))?.[1];
      if (!canonical || meta('abstract_html_url') !== canonical || !html.includes('id="abstract"') ||
          !meta('title') || !meta('author') || !meta('publication_date')) {
        throw new Error('Incomplete scholarly record in ' + file);
      }
      // Some posters also have a citation-free view in Talks.
      if (section === 'talks' && urls.has(canonical) && canonical.startsWith(site + 'publications/')) continue;
      if (canonical !== site + folder) throw new Error('Unexpected canonical URL in ' + file);
      add(canonical, file);

      const pdf = meta('pdf_url');
      if (pdf) {
        const name = pdf.slice(canonical.length);
        if (!pdf.startsWith(canonical) || !/^[\w.-]+\.pdf$/.test(name) ||
            !fs.existsSync(path.join(root, folder, name)) || !html.includes('href="' + name + '"')) {
          throw new Error('Check same-directory full-text PDF for ' + file);
        }
        add(pdf, folder + name);
      }
    }
  }

  const lastModified = modificationDates();
  const rows = Array.from(urls, ([url, file]) => {
    const date = lastModified(file);
    const modified = date ? '<lastmod>' + date + '</lastmod>' : '';
    return '  <url><loc>' + url.replaceAll('&', '&amp;') + '</loc>' + modified + '</url>';
  });
  fs.writeFileSync(path.join(root, 'sitemap.xml'), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...rows, '</urlset>', ''
  ].join('\n'));
}

module.exports = { site, buildSitemap };
if (require.main === module) buildSitemap();
