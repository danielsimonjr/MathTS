#!/usr/bin/env node
/**
 * Generate the static MathTS function-reference landing site (the sibling of
 * https://danielsimonjr.com/mathjs/) from the generated public API index.
 *
 *   node tools/generate-landing-site.mjs [--out=site]
 *        [--api-dir=DIR] [--pages-root=DIR] [--inventory=PATH]
 *        [--version-file=PATH] [--repo-package=PATH] [--ref=BRANCH]
 *
 * The LISTING is the public API index (`tools/generate-public-api-index.mjs`
 * `assembleData`, the same data `docs/api/API.md` and `site/API.html` render): every
 * export a user can import from the root entry of the public packages, grouped by
 * package and category. Nothing on the site lists a name the index excludes — no
 * `create*` dependency-injection factory, no internal-only export.
 *
 * The curated reference (`docs/reference/functions.md`, the COMPLETE maintainer
 * inventory) supplies optional type and acceleration metadata. Each listing gets
 * its description and syntax from its own detail page. The public API determines
 * which names belong on the site.
 *
 * Inputs (read-only):
 *   assembleData()                 the public API index data (imports the built packages)
 *   docs/reference/functions.md    curated per-function tables (description, types, accel)
 *   functions/package.json         package name and version shown in the hero
 *   package.json                   repository URL for the GitHub links (--repo-package)
 *
 * The site shows no literal version, count or repository URL: all of them come from the
 * inputs above. Counts come from the public API index, the version from the functions
 * package, via `tools/site-config.mjs` (the workflow identity step reads the same file).
 *
 * Outputs (default folder `site/`, which git ignores):
 *   <out>/index.html                 hero stats, search box, one card per indexed surface
 *   <out>/functions/<slug>.html      one page per indexed surface, its entries by category
 *   <out>/reference/exports/…      public function pages and export details
 *
 * The pages are single self-contained HTML files (inline CSS, no CDN) so the folder can
 * be copied verbatim to a static host. Re-run after `bun run build` and
 * `bun run docs:functions`. The run replaces <out>/index.html, <out>/functions and
 * <out>/reference/exports. It clears the old reference/functions redirects for regeneration.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleData, astFactoryNote } from './generate-public-api-index.mjs';
import {
  categoryAliases,
  categoryReferenceImports,
  packageReferenceRows,
} from './reference-families.mjs';
import { renderFunctionPages, listFunctionPages } from './site-function-pages.mjs';
import { renderExportPages, surfaceSlug } from './site-export-pages.mjs';
import { THEME_CSS } from './site-theme.mjs';
import {
  BUY_ME_A_COFFEE_PAGE,
  DEFAULT_REF,
  DEFAULT_REPO_FILE,
  DEFAULT_VERSION_FILE,
  NPM_PACKAGE_PAGE,
  packageIdentity,
  packageLink,
  repositoryUrl,
} from './site-config.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] ?? true] : [a, true];
  })
);
const OUT = resolve(REPO, String(args.out ?? 'site'));
const REFERENCE = resolve(REPO, String(args.reference ?? 'docs/reference/functions.md'));
const VERSION_FILE = resolve(REPO, String(args['version-file'] ?? DEFAULT_VERSION_FILE));
const REPO_PACKAGE = resolve(REPO, String(args['repo-package'] ?? DEFAULT_REPO_FILE));
const REF = String(args.ref ?? DEFAULT_REF);

const { name: packageName, version } = packageIdentity(VERSION_FILE);
const GITHUB = repositoryUrl(REPO_PACKAGE);
const NPM = `${NPM_PACKAGE_PAGE}${packageName}`;

async function runMain() {
  // ---------------------------------------------------------------------------
  // 1. The public API index data: one entry per importable export.
  // ---------------------------------------------------------------------------
  const data = await assembleData({
    'api-dir': args['api-dir'],
    'pages-root': args['pages-root'],
    inventory: args.inventory,
    'repo-package': args['repo-package'],
    ref: args.ref,
  });

  // ---------------------------------------------------------------------------
  // 2. Optional type and acceleration metadata from the curated tables.
  // ---------------------------------------------------------------------------
  /** @type {Map<string, Record<string, string>>} */
  const info = new Map();

  const curatedText = readFileSync(REFERENCE, 'utf8');
  const splitRow = (line) =>
    line
      .trim()
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim().replace(/\\\|/g, '|'));

  let section = null;
  let header = null;
  let inCode = false;
  for (const line of curatedText.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const h2 = line.match(/^## (.+)/);
    if (h2) {
      section = h2[1].trim();
      header = null;
      continue;
    }
    if (!section) continue;
    if (line.startsWith('### ')) {
      header = null;
      continue;
    }
    if (line.startsWith('|')) {
      const cells = splitRow(line);
      if (/^-+$/.test(cells[0].replace(/\s/g, '').replace(/:/g, '-'))) continue; // separator
      if (!header) {
        header = cells.map((c) => c.toLowerCase());
        continue;
      }
      if (!header.includes('description')) continue;
      const sigs = [...cells[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      if (!sigs.length) continue;
      const extra = {};
      header.forEach((h, i) => {
        if (i >= 2 && cells[i]) extra[h] = cells[i];
      });
      for (const sig of sigs) {
        const name = sig.match(/^([A-Za-z_$][\w$]*)/)?.[1];
        if (!name) continue;
        if (!info.has(name)) info.set(name, extra);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. HTML helpers.
  // ---------------------------------------------------------------------------
  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  /** Minimal inline markdown: `code`, **bold**, [text](url), and HTML-escape the rest. */
  const md = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])[_*]([^_*`<>]+)[_*](?=[\s).,;:!?]|$)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) =>
        /^https?:/.test(u) ? `<a href="${u}">${t}</a>` : t
      );
  const today = new Date().toISOString().slice(0, 10);
  /** The footer HTML for a page `depth` directory levels under the site root. */
  const footer = (depth, pkg) => {
    const home = pkg
      ? packageLink(pkg.key, pkg.npmName, GITHUB + '/blob/' + REF)
      : { href: NPM, label: 'npm' };
    const up = '../'.repeat(depth);
    return `<footer>
  <p>Generated ${today} from <a href="${up}API.html">the MathTS API index</a> · <a href="${GITHUB}">GitHub</a> · <a href="${esc(home.href)}">${home.label}</a> · <a href="${BUY_ME_A_COFFEE_PAGE}" target="_blank" rel="noopener">Buy me a coffee</a></p>
</footer>`;
  };

  // ---------------------------------------------------------------------------
  // 4. The public pages of docs/reference/exports/ — only what the index links.
  // ---------------------------------------------------------------------------
  const FUNCTION_PAGE_PREFIX = '../reference/exports/';
  const allPages = new Set(listFunctionPages());
  const publicPages = new Set();
  for (const pkg of data.packages) {
    for (const cat of pkg.categories) {
      for (const n of cat.names) {
        if ((n.canonical?.detail ?? n.detail) || !n.href.startsWith(FUNCTION_PAGE_PREFIX)) continue;
        const rel = n.href.slice(FUNCTION_PAGE_PREFIX.length);
        if (!allPages.has(rel)) {
          throw new Error(
            `landing: the API index links "docs/reference/exports/${rel}", which the pages root does not carry`
          );
        }
        publicPages.add(rel);
      }
    }
  }

  // Replace only what this generator writes. Anything else in the folder (the API index)
  // stays, and a wrong --out cannot delete a whole folder.
  rmSync(resolve(OUT, 'index.html'), { force: true });
  rmSync(resolve(OUT, 'functions'), { recursive: true, force: true });
  // A previous build may have left full pages or obsolete redirects at the old URLs.
  rmSync(resolve(OUT, 'reference', 'functions'), { recursive: true, force: true });
  mkdirSync(resolve(OUT, 'functions'), { recursive: true });

  // The public reference pages, rendered first: the package pages below link names to
  // them through the API index data.
  const { pages: renderedPages, cards } = renderFunctionPages(
    OUT,
    publicPages,
    categoryReferenceImports(data.packages),
    categoryAliases(data.packages)
  );
  const exportsRendered = renderExportPages(OUT, data, cards);

  const INDEX_CSS = `${THEME_CSS}
.container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
header { padding-bottom: 1.5rem; margin-bottom: 2rem; }
h1 { font-size: 2rem; font-weight: 600; }
h1 span { color: var(--accent); }
.subtitle { color: var(--text2); margin-top: 0.5rem; }
.stats { display: flex; gap: 2rem; margin-top: 1rem; flex-wrap: wrap; }
.stat { background: var(--bg); border: 1px solid var(--border); border-radius: 0.8em; padding: 1rem 1.5rem; }
.stat-value { font-size: 1.5rem; font-weight: 700; color: var(--accent); }
.stat-label { font-size: 0.85rem; color: var(--text2); }
.install { margin-top: 1.25rem; display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; }
.install code { font-size: 0.95rem; padding: 0.5rem 0.9rem; border: 1px solid var(--border); }
.install a { font-size: 0.9rem; }
.install .workbench { padding: 0.55rem 1rem; border-radius: 0.6rem; background: var(--accent); color: var(--bg); font-weight: 700; }
.install .workbench:focus-visible { outline-offset: 3px; }
.categories { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 350px), 1fr)); gap: 1rem; }
.cat-card { background: var(--bg); border: 1px solid var(--border); border-radius: 0.8em; padding: 1.25rem; transition: border-color 0.2s; }
.cat-card:hover { border-color: var(--accent); background: var(--surface); }
.cat-card, .install, h1 { overflow-wrap: anywhere; min-width: 0; }
.cat-card a { color: var(--text); text-decoration: none; }
.cat-title { font-size: 1.1rem; font-weight: 600; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
.cat-count { background: var(--surface-active); color: var(--text-strong); font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 12px; font-weight: 700; white-space: nowrap; }
.cat-desc { color: var(--text2); font-size: 0.85rem; margin-top: 0.5rem; }
.cat-funcs { color: var(--text2); font-size: 0.8rem; margin-top: 0.75rem; font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; }
.search-box { width: 100%; padding: 0.75rem 1rem; font-size: 1rem; margin-bottom: 1.5rem; background: var(--bg); border: 1px solid var(--border); border-radius: 0.8em; color: var(--text); }
.search-box:focus { outline: 1px solid var(--accent); border-color: var(--accent); }`;

  const PAGE_CSS = `${THEME_CSS}
.container { max-width: 960px; margin: 0 auto; padding: 2rem; }
header { padding-bottom: 1rem; margin-bottom: 2rem; }
h1 { font-size: 1.75rem; font-weight: 600; }
h1 span { color: var(--accent); }
.breadcrumb { font-size: 0.85rem; color: var(--text2); margin-bottom: 0.5rem; }
.breadcrumb a { color: var(--accent); text-decoration: none; }
.cat-desc { color: var(--text2); margin-top: 0.5rem; }
.cat-count { color: var(--text2); font-size: 0.75rem; font-weight: 400; }
.func-card { background: var(--bg); border: 1px solid var(--border); border-radius: 0.8em; padding: 1.25rem; margin-bottom: 1rem; }
.func-card:target, .func-card:has(.alternate:target) { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.func-name { font-size: 1.15rem; font-weight: 700; color: var(--purple); font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; }
.func-name a { color: inherit; }
.alternate { color: var(--text2); font-weight: normal; font-size: .9rem; }
.alternate code { color: var(--purple); }
.search-box { width: 100%; padding: .65rem .85rem; color: var(--text); background: var(--bg); border: 1px solid var(--border); border-radius: .5rem; font-size: 1rem; }
.container { overflow-wrap: anywhere; }
@media (max-width: 540px) { .container { padding: 1rem; } h1 { font-size: 1.4rem; } }
.func-desc { margin: 0.5rem 0; color: var(--text); }
.func-section { margin-top: 0.75rem; }
.func-section-title { font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--text2); letter-spacing: 0.05em; margin-bottom: 0.25rem; }
.example { background: var(--code-bg); border: 1px solid var(--border); padding: 10px; border-radius: 0.8em; font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; font-size: 0.875rem; margin-top: 0.25rem; color: var(--text); white-space: pre-wrap; }
.meta { display: flex; gap: 1.5rem; flex-wrap: wrap; font-size: 0.85rem; margin-top: 0.5rem; }
.meta .k { color: var(--text2); text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.05em; margin-right: 0.35rem; }
.types { color: var(--purple); font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; }
.accel { color: var(--orange); font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; }
.undocumented { color: var(--text2); font-style: italic; }
.func-name, .example { overflow-wrap: anywhere; }
h2.cat-heading { font-size: 1.2rem; margin: 1.75rem 0 0.75rem; padding-bottom: 0.25rem; border-bottom: 1px solid var(--border); }`;

  // ---------------------------------------------------------------------------
  // 5. Package pages: one page per indexed surface, entries grouped by category.
  // ---------------------------------------------------------------------------
  const surfaces = [];
  for (const pkg of data.packages) {
    const heading = pkg.subpath ? `${pkg.npmName}${pkg.subpath.replace(/^\./, '')}` : pkg.npmName;
    const file = `${surfaceSlug(pkg)}.html`;
    const rows = packageReferenceRows(pkg);
    const catBlocks = rows
      .map((cat) => {
        const catCards = cat.names
          .map((n) => {
            const card = cards.get(n.htmlHref);
            if (!card?.description || !card.syntax) {
              throw new Error(`Missing detail for ${heading}.${n.name} (${n.htmlHref})`);
            }
            const extra = n.detail ? undefined : info.get(n.name);
            const meta = [];
            if (extra?.types)
              meta.push(
                `<span><span class="k">Types</span><span class="types">${md(extra.types)}</span></span>`
              );
            if (extra?.accel && extra.accel !== '—')
              meta.push(
                `<span><span class="k">Accel</span><span class="accel">${md(extra.accel)}</span></span>`
              );
            // Keep each spelling as a valid fragment, even for a shared instance.
            const alternates = (n.also ?? [])
              .map((other) => {
                const label =
                  other.canonical?.relation === 'instance' ? 'Shared instance' : 'Also exported as';
                return `<span class="alternate" id="${esc(other.name)}"> · ${label} <code>${esc(other.name)}</code></span>`;
              })
              .join('');
            return `<div class="func-card" id="${esc(n.name)}" data-name="${esc([n.name, ...(n.also ?? []).map((item) => item.name)].join(' ').toLowerCase())}">
  <div class="func-name"><a href="../${esc(n.htmlHref)}">${esc(n.name)}</a>${alternates}</div>
  <div class="func-desc">${card.description}</div>
  <div class="func-section">
    <div class="func-section-title">${card.label}</div>
    <div class="example">${esc(card.syntax)}</div>
  </div>${meta.length ? `\n  <div class="meta">${meta.join('')}</div>` : ''}
</div>`;
          })
          .join('\n');
        return `<h2 class="cat-heading" id="cat-${esc(cat.label.replace(/[^A-Za-z0-9]+/g, '-'))}">${esc(cat.label)} <span class="cat-count">${cat.names.length}</span></h2>\n${catCards}`;
      })
      .join('\n');
    const factoryNote = astFactoryNote(pkg);
    const guide = GITHUB + '/blob/' + REF + '/docs/api/' + pkg.docPage;
    const bodyCards = pkg.categories.length
      ? catBlocks
      : factoryNote
        ? `<p>${esc(factoryNote)} <a href="${esc(guide)}#exports">See all AST exports</a>.</p>`
        : '<p class="undocumented">No root exports indexed for this surface.</p>';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(heading)} — MathTS Reference</title>
<style>
${PAGE_CSS}
</style>
</head>
<body>
<div class="container">
<header>
  <div class="breadcrumb"><a href="../index.html">MathTS Reference</a> &rsaquo; ${esc(heading)}</div>
  <h1><span>${esc(heading)}</span> (${pkg.entryCount})</h1>
  <p><a href="../API.html">Public API index</a> · <a href="${esc(guide)}">Package guide</a></p>
  ${pkg.description ? `<p class="cat-desc">${esc(pkg.description)}</p>` : ''}
</header>

${pkg.entryCount ? `<input type="text" class="search-box" aria-label="Filter ${esc(heading)}" placeholder="Filter ${esc(heading)}..." oninput="filterFuncs(this.value)">` : ''}
${bodyCards}

${footer(1, pkg)}
</div>
<script>
function filterFuncs(value) {
  const q = value.trim().toLowerCase();
  const cards = Array.from(document.querySelectorAll('.func-card'));
  const matches = card => card.dataset.name.split(' ').includes(q);
  const exact = q && cards.some(matches);
  cards.forEach(card => {
    const visible = exact ? matches(card) : !q || card.dataset.name.includes(q) || card.textContent.toLowerCase().includes(q);
    card.style.display = visible ? '' : 'none';
  });
  document.querySelectorAll('.cat-heading').forEach(heading => {
    let next = heading.nextElementSibling;
    while (next?.classList.contains('func-card') && next.style.display === 'none') next = next.nextElementSibling;
    heading.hidden = !next?.classList.contains('func-card');
  });
}
</script>
</body>
</html>
`;
    writeFileSync(resolve(OUT, 'functions', file), html);
    surfaces.push({
      heading,
      pkg,
      file,
      listing: rows.flatMap((c) => c.names.map((n) => n.name)),
      names: pkg.categories.flatMap((c) => c.names.map((n) => n.name)),
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Index page.
  // ---------------------------------------------------------------------------
  const { totals } = data;
  const stats = [
    [totals.entries.toLocaleString('en-US'), 'Exports'],
    [String(totals.packages), 'Packages'],
    [`v${version}`, 'functions Version'],
  ];
  const cardsHtml = surfaces
    .map(({ heading, pkg, file, names, listing }) => {
      const sample =
        astFactoryNote(pkg) ||
        listing.slice(0, 12).join(', ') +
          (listing.length > 12 ? `, ... (+${listing.length - 12} more)` : '');
      return `  <div class="cat-card" data-names="${esc(names.join(' '))}">
    <a href="functions/${file}">
      <div class="cat-title">${esc(heading)} <span class="cat-count">${pkg.entryCount}</span></div>
      <div class="cat-desc">${esc(pkg.description)}</div>
      <div class="cat-funcs">${esc(sample)}</div>
    </a>
  </div>`;
    })
    .join('\n');

  const index = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MathTS Function Reference</title>
<meta name="description" content="The public API of MathTS, the TypeScript rewrite of mathjs with WASM, WebWorker and WebGPU acceleration: every importable export, grouped by package.">
<style>
${INDEX_CSS}
</style>
</head>
<body>
<div class="container">
<header>
  <h1><span>MathTS</span> Function Reference</h1>
  <p class="subtitle">Every export the public packages put at their root entry — grouped by package and category, linked to the per-function reference pages.</p>
  <div class="stats">
${stats.map(([v, l]) => `    <div class="stat"><div class="stat-value">${esc(v)}</div><div class="stat-label">${esc(l)}</div></div>`).join('\n')}
  </div>
  <div class="install">
    <code>npm install ${esc(packageName)}</code>
    <a class="workbench" href="Workbench/">Open Workbench</a>
    <a href="${GITHUB}/blob/${REF}/docs/getting-started.md">Getting started</a>
    <a href="${GITHUB}/blob/${REF}/docs/migration-guide.md">Migrating from mathjs</a>
    <a href="api/index.html">Package documentation</a>
  </div>
</header>

<input type="text" class="search-box" id="search" placeholder="Search exports... (e.g. DenseMatrix, fft, quartiles)" oninput="filterCards()">

<div class="categories" id="categories">
${cardsHtml}
</div>

${footer(0)}
</div>

<script>
function filterCards() {
  const q = document.getElementById('search').value.toLowerCase();
  document.querySelectorAll('.cat-card').forEach(card => {
    const names = card.dataset.names.toLowerCase();
    card.style.display = (!q || names.includes(q)) ? '' : 'none';
  });
}
</script>
</body>
</html>
`;
  writeFileSync(resolve(OUT, 'index.html'), index);

  console.log(
    `landing site: ${totals.packages} indexed surfaces, ${totals.entries} public exports (${exportsRendered} dedicated export pages), ` +
      `${renderedPages} public reference pages (${publicPages.size} index-linked) → ${OUT}`
  );
}

runMain()
  .then(() => {
    // One-shot CLI: exit explicitly, whatever pending handles the runtime holds (a
    // Windows Bun run of this script otherwise stays alive after the work is done).
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
