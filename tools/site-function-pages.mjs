/**
 * Render the Mathematica-style per-function reference pages (the Markdown files under
 * `docs/reference/functions/`) into the static site, and give `generate-landing-site.mjs`
 * the function-name → page-path map it needs to link category entries to those pages.
 *
 * The repository carries no general-purpose Markdown renderer as a dependency, so this
 * module owns a small renderer for exactly the constructs the pages use: ATX headings,
 * paragraphs, unordered and ordered lists, tables, fenced code blocks, inline code, links,
 * bold and italic, with everything else HTML-escaped. Relative `.md` links between pages
 * are rewritten to `.html`.
 *
 * Output (under `--out`):
 *   <out>/reference/functions/<relative path>.html   one page per Markdown file
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEME_CSS } from './site-theme.mjs';

/** Repository root (one level above this script). */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** Root under which every per-function page lives. */
const PAGES_ROOT = join(REPO, 'docs', 'reference', 'functions');
/** File name of a category index. */
const INDEX_NAME = 'index.md';

/** Escape HTML metacharacters in text. */
export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Rewrite a relative `.md` link to `.html` (leaves non-`.md` targets unchanged). */
export function rewriteLink(href) {
  return href.replace(/\.md(#[^]*)?$/, (m, hash) => `.html${hash ?? ''}`);
}

/** Render inline Markdown: code, links, bold, italic, HTML-escape the rest. */
export function renderInline(text) {
  let out = escapeHtml(text);
  // Code spans first, so a link whose text is `` `name` `` keeps its code styling.
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    const href = rewriteLink(u);
    return `<a href="${href}">${t}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  out = out.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  return out;
}

/** Split a table row into trimmed cells. */
function splitRow(row) {
  return row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());
}

/** Render a Markdown table (rows already collected, including any separator row). */
function renderTable(rows) {
  const header = splitRow(rows[0]);
  let body = rows.slice(1);
  if (body.length && /^[\s:|-]+$/.test(body[0])) body = body.slice(1);
  const thead = `<thead><tr>${header
    .map((c) => `<th>${renderInline(c)}</th>`)
    .join('')}</tr></thead>`;
  const tbody = `<tbody>${body
    .map(
      (r) =>
        `<tr>${splitRow(r)
          .map((c) => `<td>${renderInline(c)}</td>`)
          .join('')}</tr>`
    )
    .join('')}</tbody>`;
  return `<table>${thead}${tbody}</table>`;
}

/** Render a Markdown document to an HTML fragment (no surrounding page shell). */
export function renderMarkdown(mdText) {
  const lines = mdText.split('\n');
  const html = [];
  const n = lines.length;
  let i = 0;
  let para = [];
  const closePara = () => {
    if (para.length) {
      html.push(`<p>${renderInline(para.join(' '))}</p>`);
      para = [];
    }
  };

  while (i < n) {
    const line = lines[i];

    // Fenced code block.
    if (/^\s*```/.test(line)) {
      closePara();
      const lang = (line.match(/^\s*```(\S*)/) || [])[1] ?? '';
      const code = [];
      i++;
      while (i < n && !/^\s*```/.test(lines[i])) {
        code.push(lines[i]);
        i++;
      }
      i++; // closing fence
      html.push(
        `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(code.join('\n'))}</code></pre>`
      );
      continue;
    }

    // HTML comment (the BEGIN/END GENERATED markers and any hand-written comment).
    if (/^\s*<!--/.test(line)) {
      closePara();
      while (i < n && !lines[i].includes('-->')) i++;
      i++;
      continue;
    }

    // ATX heading.
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closePara();
      const level = h[1].length;
      html.push(`<h${level}>${renderInline(h[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Table (a row starting with `|`).
    if (/^\s*\|/.test(line)) {
      closePara();
      const rows = [];
      while (i < n && /^\s*\|/.test(lines[i])) {
        rows.push(lines[i]);
        i++;
      }
      html.push(renderTable(rows));
      continue;
    }

    // List item (unordered or ordered).
    const li = line.match(/^\s*([-*+]|\d+\.)\s+(.*)$/);
    if (li) {
      closePara();
      const ordered = /\d+\./.test(li[1]);
      const items = [];
      while (i < n) {
        const m = lines[i].match(/^\s*([-*+]|\d+\.)\s+(.*)$/);
        if (!m) break;
        items.push(`<li>${renderInline(m[2].trim())}</li>`);
        i++;
      }
      html.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`);
      continue;
    }

    // Blank line ends a paragraph.
    if (line.trim() === '') {
      closePara();
      i++;
      continue;
    }

    para.push(line.trim());
    i++;
  }
  closePara();
  return html.join('\n');
}

/**
 * List every Markdown page under the pages root, each as a path relative to that root
 * (e.g. `trigonometry/trig-dispatch/a/acos.md`), including `index.md` files.
 *
 * @returns {string[]} Relative page paths, sorted.
 */
export function listFunctionPages() {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile() && entry.name.endsWith('.md')) {
        out.push(relative(PAGES_ROOT, abs).split(sep).join('/'));
      }
    }
  };
  walk(PAGES_ROOT);
  return out.sort();
}

/** Map a page path (relative to the pages root) to its `.html` path under `reference/functions/`. */
export function pageHtmlPath(relMdPath) {
  return join('reference', 'functions', relMdPath).replace(/\.md$/, '.html').split(sep).join('/');
}

/** Relative URL from one directory (site-root-relative) to a site-root-relative target file. */
function relHref(fromDirRel, targetRel) {
  return relative(fromDirRel, targetRel).split(sep).join('/');
}

/** The category index (nearest ancestor `index.md`) for a page, or null for an index itself. */
function categoryIndexFor(relPath, fileSet) {
  let dir = dirname(relPath);
  while (dir !== '.') {
    const candidate = `${dir}/${INDEX_NAME}`;
    if (fileSet.has(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

const FUNCTION_PAGE_CSS = `${THEME_CSS}
.container { max-width: 960px; margin: 0 auto; padding: 2rem 16px; }
header { padding-bottom: 1rem; margin-bottom: 2rem; }
.breadcrumb { font-size: 0.85rem; color: var(--text2); margin-bottom: 0.5rem; }
.breadcrumb a { color: var(--accent); }
h1 { font-size: 1.75rem; font-weight: 600; margin-bottom: 1rem; }
h2 { font-size: 1.25rem; margin: 1.5rem 0 0.5rem; }
h3 { font-size: 1.05rem; margin: 1.25rem 0 0.5rem; }
p { margin: 0.5rem 0; }
ul, ol { margin: 0.5rem 0 0.5rem 1.5rem; }
li { margin: 0.25rem 0; }
pre { background: var(--code-bg); border: 1px solid var(--border); border-radius: 0.8em; padding: 0.75rem 1rem; overflow-x: auto; margin: 0.75rem 0; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; margin: 0.75rem 0; width: 100%; }
th, td { border: 1px solid var(--border); padding: 0.4rem 0.6rem; text-align: left; }
th { background: var(--surface); }`;

/**
 * Render every function page to HTML under `<out>/reference/functions/`, replacing that
 * folder. Each page links back to the site home and (for a function page) to its category
 * index. Returns a map from function name to its page path relative to `<out>`.
 *
 * @param {string} outDir - The site output directory (the landing site's `--out`).
 * @returns {{ nameToHtml: Map<string, string>, pages: number }}
 */
export function renderFunctionPages(outDir) {
  const files = listFunctionPages();
  const fileSet = new Set(files);
  const destRoot = join(outDir, 'reference', 'functions');
  rmSync(destRoot, { recursive: true, force: true });
  mkdirSync(destRoot, { recursive: true });

  const nameToHtml = new Map();
  let pages = 0;

  for (const rel of files) {
    const md = readFileSync(join(PAGES_ROOT, rel), 'utf8');
    const isIndex = basename(rel) === INDEX_NAME;
    const name = basename(rel, '.md');
    const title = (md.match(/^#\s+(.+)$/m) || [])[1]?.trim() ?? name;
    const body = renderMarkdown(md);

    const htmlRel = pageHtmlPath(rel);
    const htmlDir = dirname(htmlRel);
    const homeHref = relHref(htmlDir, 'index.html');
    const catIndexRel = isIndex ? null : categoryIndexFor(rel, fileSet);
    const catIndexHref = catIndexRel ? relHref(htmlDir, pageHtmlPath(catIndexRel)) : null;
    const catTitle = catIndexRel ? basename(dirname(catIndexRel)) : '';

    const breadcrumb =
      `<a href="${homeHref}">MathTS Reference</a>` +
      (catIndexHref ? ` &rsaquo; <a href="${catIndexHref}">${escapeHtml(catTitle)}</a>` : '') +
      (isIndex ? '' : ` &rsaquo; ${escapeHtml(name)}`);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)} — MathTS Reference</title>
<style>
${FUNCTION_PAGE_CSS}
</style>
</head>
<body>
<div class="container">
<header>
  <div class="breadcrumb">${breadcrumb}</div>
</header>
${body}
</div>
</body>
</html>
`;
    const outPath = join(destRoot, rel.replace(/\.md$/, '.html'));
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
    pages++;
    if (!isIndex) nameToHtml.set(name, htmlRel);
  }

  return { nameToHtml, pages };
}

// Command entry point: render under an explicit --out.
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const m = a.match(/^--([^=]+)(?:=(.*))?$/);
      return m ? [m[1], m[2] ?? true] : [a, true];
    })
  );
  const OUT = resolve(REPO, String(args.out ?? 'site'));
  const { pages } = renderFunctionPages(OUT);
  console.log(`function pages: ${pages} pages → ${join(OUT, 'reference', 'functions')}`);
}
