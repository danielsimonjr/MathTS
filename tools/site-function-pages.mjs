/**
 * Render the Mathematica-style per-function reference pages (the Markdown files under
 * `docs/reference/exports/`) into the static site, and give `generate-landing-site.mjs`
 * the function-name → page-path map it needs to link category entries to those pages.
 *
 * Only PUBLIC pages land on the site: the caller passes the set of pages the API index
 * (`docs/api/API.md`) links, and everything else — the maintainer internals — is not
 * rendered, however much is still committed in the repository. A published category
 * index drops its list entries for unpublished pages, and a published page keeps the
 * link text but drops the anchor of a link whose target is not published, so every
 * relative link the deployed site carries resolves to a published file.
 *
 * The repository carries no general-purpose Markdown renderer as a dependency, so this
 * module owns a small renderer for exactly the constructs the pages use: ATX headings,
 * paragraphs, unordered and ordered lists, tables, fenced code blocks, inline code, links,
 * bold and italic, with everything else HTML-escaped. Relative `.md` links between pages
 * are rewritten to `.html`.
 *
 * Output (under `--out`):
 *   <out>/reference/exports/<relative path>.html   one page per Markdown file
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isFunctionPagePath } from './reference-paths.mjs';
import { THEME_CSS } from './site-theme.mjs';

/** Repository root (one level above this script). */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** Root under which every per-function page lives. */
const PAGES_ROOT = join(REPO, 'docs', 'reference', 'exports');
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

/** Published-page paths are relative to the document, never to a host or protocol. */
function isPagePath(href) {
  return !/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(href);
}

/** Rewrite only the path of a relative Markdown link, preserving queries and fragments. */
export function rewriteLink(href) {
  if (!isPagePath(href)) return href;
  const [path] = href.split(/[?#]/, 1);
  return path.endsWith('.md') ? path.slice(0, -3) + '.html' + href.slice(path.length) : href;
}

/** Render inline Markdown: code, links, bold, italic, HTML-escape the rest.
 *
 * `linkFilter` (optional) receives every rewritten link target and returns the target to
 * keep, or a falsy value to strip the anchor and leave the rendered text behind. */
export function renderInline(text, linkFilter = null) {
  let out = escapeHtml(text);
  // Code spans first, so a link whose text is `` `name` `` keeps its code styling.
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Prettier wraps destinations containing parentheses in angle brackets.
  // Accept both that form and a bare path with a balanced segment such as (root).
  const link = /\[([^\]]+)\]\((?:&lt;(.+?)&gt;|((?:[^()\s]|\([^()\s]*\))+))\)/g;
  out = out.replace(link, (_, label, bracketed, bare) => {
    const target = rewriteLink(bracketed ?? bare);
    const href = linkFilter ? linkFilter(target) : target;
    return href ? `<a href="${href}">${label}</a>` : label;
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
function renderTable(rows, linkFilter) {
  const header = splitRow(rows[0]);
  let body = rows.slice(1);
  if (body.length && /^[\s:|-]+$/.test(body[0])) body = body.slice(1);
  const thead = `<thead><tr>${header
    .map((c) => `<th>${renderInline(c, linkFilter)}</th>`)
    .join('')}</tr></thead>`;
  const tbody = `<tbody>${body
    .map(
      (r) =>
        `<tr>${splitRow(r)
          .map((c) => `<td>${renderInline(c, linkFilter)}</td>`)
          .join('')}</tr>`
    )
    .join('')}</tbody>`;
  return `<table>${thead}${tbody}</table>`;
}

/**
 * Render a Markdown document to an HTML fragment (no surrounding page shell).
 *
 * `linkFilter` is passed through to {@link renderInline} for every table cell, list item
 * and paragraph.
 */
export function renderMarkdown(mdText, linkFilter = null) {
  const lines = mdText.split('\n');
  const html = [];
  const headingIds = new Set();
  const n = lines.length;
  let i = 0;
  let para = [];
  const closePara = () => {
    if (para.length) {
      html.push(`<p>${renderInline(para.join(' '), linkFilter)}</p>`);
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
      const title = h[2].trim();
      const slug =
        title
          .toLowerCase()
          .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
          .replace(/\s/g, '-') || 'section';
      let id = slug;
      for (let suffix = 1; headingIds.has(id); suffix++) id = `${slug}-${suffix}`;
      headingIds.add(id);
      html.push(`<h${level} id="${id}">${renderInline(title, linkFilter)}</h${level}>`);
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
      html.push(renderTable(rows, linkFilter));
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
        items.push(`<li>${renderInline(m[2].trim(), linkFilter)}</li>`);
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
 * List function pages under the shared reference root, each as a path relative to that root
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
      else if (entry.isFile()) {
        const rel = relative(PAGES_ROOT, abs).split(sep).join('/');
        if (isFunctionPagePath(rel)) out.push(rel);
      }
    }
  };
  walk(PAGES_ROOT);
  return out.sort();
}

/** Map a page path (relative to the pages root) to its `.html` path under `reference/exports/`. */
export function pageHtmlPath(relMdPath) {
  return join('reference', 'exports', relMdPath).replace(/\.md$/, '.html').split(sep).join('/');
}

/** Relative URL from one directory (site-root-relative) to a site-root-relative target file. */
function relHref(fromDirRel, targetRel) {
  return relative(fromDirRel, targetRel).split(sep).join('/');
}

/**
 * Resolve a link target against the directory that holds the link, within pages-root
 * relative paths. `../` and `./` segments are normalized; the result may also name a
 * path ABOVE the pages root (empty leading segments are dropped, so a link out of the
 * tree resolves to a shorter path such as `functions.md`).
 */
function resolveRel(fromRelDir, target) {
  const parts = fromRelDir === '.' ? [] : fromRelDir.split('/');
  // Compare URL-encoded names (for instance %28root%29) with the actual file
  // names, leaving the original URL intact for the rendered href.
  for (const seg of decodeURIComponent(target).split('/')) {
    if (seg === '.' || seg === '') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return parts.join('/');
}

/**
 * The category index (nearest ancestor `index.md`) for a page, or null for an index itself. */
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

/**
 * Expand a published-page set with the ancestor category indexes each published page
 * needs for its breadcrumb, transitively.
 *
 * @param {Set<string>} published pages-root relative `.md` paths to publish
 * @param {Set<string>} fileSet every page the pages root carries
 * @returns {Set<string>} the expanded set (the input set is mutated and returned)
 */
function withAncestorIndexes(published, fileSet) {
  for (const rel of [...published]) {
    let dir = dirname(rel);
    while (dir !== '.') {
      const candidate = `${dir}/${INDEX_NAME}`;
      if (fileSet.has(candidate)) published.add(candidate);
      dir = dirname(dir);
    }
  }
  return published;
}

/**
 * Drop the list entries of a category index whose link target is not published, at
 * render time (the committed Markdown stays untouched). Generated entries read
 * `` - [`name`](target.md) ``, with the target relative to the category directory, so
 * `fromRelDir` is that directory (the page's own path without its file name).
 */
function filterIndexEntries(mdText, published, fromRelDir) {
  return mdText
    .split('\n')
    .filter((line) => {
      const m = line.match(/^- \[`[^`]+`\]\((?:<([^>]+\.md)>|([^\s]+\.md))\)$/);
      if (!m) return true;
      return published.has(resolveRel(fromRelDir, m[1] ?? m[2]));
    })
    .join('\n');
}

/**
 * The link filter rendered bodies use: keep in-tree links whose target page is
 * published, strip the anchor (keep the text) of any other in-tree link, and rewrite the
 * maintainer-inventory links — anything that resolves to `functions.md` above the pages
 * root — to the site's public API page.
 */
function bodyLinkFilter(htmlDir, published) {
  const apiHref = relHref(htmlDir, 'API.html');
  return (href) => {
    const [target] = href.split(/[?#]/, 1);
    if (!isPagePath(target) || !target.endsWith('.html')) return href;
    // The page-relative target, normalized to a site-root-relative path (which may
    // escape the pages tree: a link three levels up lands beside `reference/`).
    const siteRel = resolveRel(htmlDir, target);
    if (siteRel.startsWith('reference/exports/')) {
      const mdRel = `${siteRel.slice('reference/exports/'.length).replace(/\.html$/, '')}.md`;
      return published.has(mdRel) ? href : null;
    }
    // A link out of the pages tree: only the maintainer inventory gets a site target.
    if (/(^|\/)functions\.html$/.test(siteRel)) return apiHref + href.slice(target.length);
    return null;
  };
}

export const FUNCTION_PAGE_CSS = `${THEME_CSS}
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
 * Render the function pages to HTML under `<out>/reference/exports/`, replacing that
 * folder. Each page links back to the site home and (for a function page) to its category
 * index. Returns a map from function name to its page path relative to `<out>`.
 *
 * `published` (optional) is the set of pages-root relative `.md` paths the API index
 * links (public pages). Only those — plus the ancestor category indexes their
 * breadcrumbs need — are rendered; a published category index drops its entries for
 * unpublished pages, and a published page strips the anchor of any link into the
 * unpublished set. Without a set every page is rendered (the maintainer-complete render
 * the module's own CLI keeps).
 *
 * @param {string} outDir - The site output directory (the landing site's `--out`).
 * @param {Set<string>|null} [published] - Pages-root relative `.md` paths to publish.
 * @returns {{ nameToHtml: Map<string, string>, pages: number, cards: Map<string, object> }}
 */
export function renderFunctionPages(outDir, published = null) {
  const files = listFunctionPages();
  const fileSet = new Set(files);
  const rendered = published ? withAncestorIndexes(new Set(published), fileSet) : new Set(files);
  const destRoot = join(outDir, 'reference', 'exports');
  rmSync(destRoot, { recursive: true, force: true });
  mkdirSync(destRoot, { recursive: true });

  const nameToHtml = new Map();
  const cards = new Map();
  let pages = 0;

  for (const rel of files) {
    if (published && !rendered.has(rel)) continue;
    const md = readFileSync(join(PAGES_ROOT, rel), 'utf8');
    const isIndex = basename(rel) === INDEX_NAME;
    const name = basename(rel, '.md');
    const title = (md.match(/^#\s+(.+)$/m) || [])[1]?.trim() ?? name;
    const htmlDir = dirname(pageHtmlPath(rel));
    const linkFilter = bodyLinkFilter(htmlDir, rendered);
    const body = renderMarkdown(
      isIndex ? filterIndexEntries(md, rendered, dirname(rel)) : md,
      linkFilter
    );

    const htmlRel = pageHtmlPath(rel);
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
    if (!isIndex) {
      nameToHtml.set(name, htmlRel);
      // Use the introduction and usage from the page the reader will actually visit.
      // A name alone can describe several different functions across packages.
      const intro = md
        .split('<!-- END GENERATED -->')[1]
        ?.trim()
        .split(/\r?\n\s*\r?\n/)[0];
      const syntax = md.match(/\*\*Usage\*\*[^\n]*\s+```(?:ts|text)\r?\n([^\r\n]+)/)?.[1];
      if (intro)
        cards.set(htmlRel, {
          description: renderInline(intro.replace(/\r?\n/g, ' '), () => null),
          syntax,
          label: 'Syntax',
        });
    }
  }

  return { nameToHtml, pages, cards };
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
  console.log(`function pages: ${pages} pages → ${join(OUT, 'reference', 'exports')}`);
}
