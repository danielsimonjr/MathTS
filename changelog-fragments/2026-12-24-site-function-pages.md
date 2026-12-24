### Added

- **Per-function reference pages on the site (#3020):** `tools/generate-landing-site.mjs` now renders every Markdown page under `docs/reference/functions/` to `site/reference/functions/` (same relative path, `.html`), using a small renderer in `tools/site-function-pages.mjs` for headings, paragraphs, lists, tables, fenced code, inline code, links, bold and italic with HTML escaping. Relative `.md` links between pages become `.html`, each page links back to the site home and its category index, and a category page now links a function name to its reference page when one exists.
