# Gurminder Singh

[Publications](https://gurmindersingh12.github.io/Gurminder_Singh/) · [Talks and posters](https://gurmindersingh12.github.io/Gurminder_Singh/talks/) · [Portfolio](https://gurmindersingh12.github.io/Gurminder_Singh/portfolio.html)

## Updating the site

- Give each publication its own directory and link it from the homepage. Keep the full abstract and the `citation_*` metadata in the HTML. Use `citation_pdf_url` only for an authorized, searchable PDF in the same directory.
- After changing an article or PDF, run `node _scripts/build-sitemap.js` from the project root. Commit the updated [sitemap](https://gurmindersingh12.github.io/Gurminder_Singh/sitemap.xml) alongside the changes.
- For conference updates, edit `data.js` and run `node _scripts/build-talks.js`. This also rebuilds the sitemap. Use `firstAuthor` for the full name when the lead author is someone else. Set `page` for a poster with an existing publication page so both views share one citation record.

[Google Scholar inclusion guidelines](https://scholar.google.com/intl/en/scholar/inclusion.html)
