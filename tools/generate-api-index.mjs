#!/usr/bin/env node
/**
 * Generate the static API index page (published at /api/ next to the function
 * reference). One entry per package page in docs/api/, read from each file's first
 * level-one heading and its first prose paragraph.
 *
 *   node tools/generate-api-index.mjs --out=<dir> [--api-dir=docs/api]
 *                                     [--repo-package=PATH] [--ref=BRANCH]
 *
 * Output: <out>/index.html. Every entry links to the page on GitHub, because the
 * pages use relative links to the rest of the repository that do not resolve on a
 * static host. The repository URL is the "repository" field of --repo-package
 * (default: the root package.json). The script fails when --out is missing, when the
 * directory holds no page, when a page has no level-one heading, or when the package
 * file has no https repository URL.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { THEME_CSS } from './site-theme.mjs';
import { dirname, basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUY_ME_A_COFFEE_PAGE, DEFAULT_REF, DEFAULT_REPO_FILE, repositoryUrl } from './site-config.mjs';
import { escapeHtml as esc, renderInline } from './site-function-pages.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] ?? true] : [a, true];
  })
);
if (typeof args.out !== 'string' || !args.out) {
  throw new Error('api-index: --out=<dir> is required');
}
const OUT = resolve(REPO, args.out);
const API_DIR = resolve(REPO, String(args['api-dir'] ?? 'docs/api'));
const REPO_PACKAGE = resolve(REPO, String(args['repo-package'] ?? DEFAULT_REPO_FILE));
const REF = String(args.ref ?? DEFAULT_REF);
const GITHUB = repositoryUrl(REPO_PACKAGE);
// Repository-relative location of the pages, for the links and the file labels.
const API_PATH = relative(REPO, API_DIR).split(sep).join('/');
const GITHUB_BLOB = `${GITHUB}/blob/${REF}/${API_PATH}`;
const GITHUB_TREE = `${GITHUB}/tree/${REF}/${API_PATH}`;

/** Summary links are relative to their source guide on GitHub, including same-page fragments. */
function guideLink(file, href) {
  if (/^https?:\/\//i.test(href)) return href;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(href)) return null;
  // renderInline rewrites local Markdown paths for the static function reference.
  // Package guides stay in the repository, so restore the Markdown extension.
  const [path] = href.split(/[?#]/, 1);
  const source = resolve(API_DIR, path ? path.replace(/\.html$/, '.md') : file);
  const target = relative(REPO, source).split(sep).join('/');
  if (target.startsWith('..') || isAbsolute(target) || !existsSync(source)) return null;
  return `${esc(GITHUB)}/blob/${esc(REF)}/${target}${href.slice(path.length)}`;
}

/** Render the complete opening paragraph so a cutoff cannot split a link or a code span. */
function summarize(file, lines) {
  const out = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) {
      if (out.length) break;
      continue;
    }
    if (/^(#|>|<!--|\||```|[-*] )/.test(t)) {
      if (out.length) break;
      continue;
    }
    out.push(t);
  }
  return renderInline(out.join(' '), (href) => guideLink(file, href));
}

// The old pool guide exists only for bookmarks. Its contents are now in parallel.md.
const pages = readdirSync(API_DIR)
  .filter(
    (f) => f.endsWith('.md') && !['README.md', 'API.md', 'parallel-workerpool.md'].includes(f)
  )
  .sort();
if (!pages.length) {
  throw new Error(`api-index: no package pages in ${API_DIR}`);
}
if (isAbsolute(API_PATH) || API_PATH.startsWith('..')) {
  throw new Error(
    `api-index: ${API_DIR} is outside the repository, so its pages have no GitHub link`
  );
}

const entries = pages.map((file) => {
  const lines = readFileSync(join(API_DIR, file), 'utf8').split('\n');
  const h1 = lines.findIndex((l) => /^# /.test(l));
  if (h1 < 0) {
    throw new Error(`api-index: ${file} has no level-one heading`);
  }
  // The stand-alone docs index can be built without the public package listings.
  // When built as part of the site, expose those listings beside the guides.
  const slug = file === 'wasm.md' ? 'assembly' : basename(file, '.md');
  const listing = '../functions/' + slug + '.html';
  return {
    listing: existsSync(resolve(OUT, listing)) ? listing : null,
    file,
    title: lines[h1].replace(/^# /, '').trim(),
    summary: summarize(file, lines.slice(h1 + 1)),
  };
});

const items = entries
  .map(
    (e) => `  <li class="entry">
    <a class="title" href="${esc(GITHUB_BLOB)}/${esc(e.file)}">${esc(e.title)}</a>
    <p class="summary">${e.summary}</p>
    <span class="file">${esc(API_PATH)}/${esc(e.file)}</span>${e.listing ? ` · <a href="${esc(e.listing)}">${e.file === 'ast.md' ? 'About this package' : 'Browse descriptions'}</a>` : ''}
  </li>`
  )
  .join('\n');

// docs:site builds the landing page before this directory and API.html afterwards.
const inSite = existsSync(resolve(OUT, '../index.html'));
const nav = [
  inSite && '<a href="../index.html">MathTS Reference</a>',
  inSite && '<a href="../Workbench/">Open Workbench</a>',
  (inSite || existsSync(resolve(OUT, '../API.html'))) &&
    '<a href="../API.html">Public API index</a>',
  existsSync(join(API_DIR, 'API.md')) &&
    `<a href="${esc(GITHUB_BLOB)}/API.md">API index on GitHub</a>`,
  `<a href="${esc(GITHUB)}/blob/${esc(REF)}/docs/getting-started.md">Getting started</a>`,
  `<a href="${BUY_ME_A_COFFEE_PAGE}" target="_blank" rel="noopener">Buy me a coffee</a>`,
]
  .filter(Boolean)
  .join(' · ');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MathTS API Index</title>
<meta name="description" content="Index of the per-package API reference for MathTS.">
<style>
${THEME_CSS}
.container { max-width: 960px; margin: 0 auto; padding: 2rem 16px; overflow-wrap: anywhere; }
h1 { font-size: 1.75rem; font-weight: 600; }
a { color: var(--accent); }
.nav { font-size: 0.9rem; margin-top: 0.5rem; }
.intro { color: var(--text2); margin: 1rem 0 1.5rem; }
ul { list-style: none; }
.entry { background: var(--bg); border: 1px solid var(--border); border-radius: 0.8em; padding: 1rem 1.25rem; margin-bottom: 0.75rem; }
.title { font-weight: 600; font-size: 1.05rem; }
.summary { color: var(--text); font-size: 0.92rem; margin-top: 0.25rem; }
.file { color: var(--text2); font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; font-size: 0.8rem; }
</style>
</head>
<body>
<div class="container">
<header>
  <h1>MathTS package guides</h1>
  <nav class="nav" aria-label="Reference">${nav}</nav>
  <p class="intro">Open a guide on GitHub for installation instructions, export lists and usage notes.</p>
</header>
<ul>
${items}
</ul>
<footer>
  <p>Generated from <a href="${esc(GITHUB_TREE)}">${esc(API_PATH)}</a> · ${entries.length} guides</p>
</footer>
</div>
</body>
</html>
`;

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'index.html'), html);
console.log(
  `api index: ${entries.length} guides (${basename(API_DIR)}/) → ${join(OUT, 'index.html')}`
);
