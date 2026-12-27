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
import { basename, dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-parser';
import { escapeHtml, renderExample, renderSymbolPage } from './site-symbol-page.mjs';
import { isFunctionPagePath } from './reference-paths.mjs';
import { THEME_CSS } from './site-theme.mjs';

/** Repository root (one level above this script). */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** Root under which every per-function page lives. */
const PAGES_ROOT = join(REPO, 'docs', 'reference', 'exports');
/** File name of a category index. */
const INDEX_NAME = 'index.md';

export { escapeHtml };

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

/** Keep GitHub-style repeated heading fragments stable across the entire page. */
function headingId(title, used) {
  const slug =
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-') || 'section';
  let id = slug;
  for (let suffix = 1; used.has(id); suffix++) id = `${slug}-${suffix}`;
  used.add(id);
  return id;
}

/** Keep setup lines with the expression that produces each recorded result. */
function exampleCells(lines, nextNumber) {
  const cells = [];
  let pending = [];
  for (const line of lines) {
    const marker = line.match(/(?:^|\s+)\/\/ =>\s+(.+)$/);
    if (!marker) {
      pending.push(line);
      continue;
    }
    const code = line.slice(0, marker.index);
    if (code) pending.push(code);
    cells.push(renderExample(pending.join('\n'), marker[1], nextNumber()));
    pending = [];
  }
  if (pending.some((line) => line.trim())) {
    cells.push(renderExample(pending.join('\n'), null, nextNumber()));
  }
  return cells.join('\n');
}

/**
 * Render a Markdown document to an HTML fragment (no surrounding page shell).
 *
 * `linkFilter` is passed through to {@link renderInline} for every table cell, list item
 * and paragraph.
 */
export function renderMarkdown(
  mdText,
  linkFilter = null,
  { headingIds = new Set(), examples = false, headingOffset = 0, nextNumber } = {}
) {
  const lines = mdText.split('\n');
  const html = [];
  let exampleNumber = 0;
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
      if (examples && /^(?:ts|js)$/.test(lang)) {
        html.push(exampleCells(code, nextNumber ?? (() => ++exampleNumber)));
        continue;
      }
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
      const level = Math.min(6, h[1].length + headingOffset);
      const title = h[2].trim();
      const id = headingId(title, headingIds);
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
function filterIndexEntries(mdText, published, fromRelDir, aliasPages) {
  return mdText
    .split('\n')
    .map((line) => {
      const m = line.match(/^- \[`[^`]+`\]\((?:<([^>]+\.md)>|([^\s]+\.md))\)$/);
      if (!m) return line;
      const rel = resolveRel(fromRelDir, m[1] ?? m[2]);
      if (!published.has(rel)) return null;
      const aliases = aliasPages.get(pageHtmlPath(rel)) ?? [];
      return line + aliases.map(({ name }) => ` · \`${name}\``).join('');
    })
    .filter((line) => line !== null)
    .join('\n');
}

/**
 * The link filter rendered bodies use: keep in-tree links whose target page is
 * published, strip the anchor (keep the text) of any other in-tree link, and rewrite the
 * maintainer-inventory links — anything that resolves to `functions.md` above the pages
 * root — to the site's public API page.
 */
function bodyLinkFilter(htmlRel, published, aliases, source = htmlRel) {
  const htmlDir = dirname(htmlRel);
  const apiHref = relHref(htmlDir, 'API.html');
  return (href) => {
    const [target] = href.split(/[?#]/, 1);
    if (!isPagePath(target) || !target.endsWith('.html')) return href;
    // The page-relative target, normalized to a site-root-relative path (which may
    // escape the pages tree: a link three levels up lands beside `reference/`).
    const original = resolveRel(dirname(source), target);
    const siteRel = aliases.get(original) ?? original;
    if (siteRel.startsWith('reference/exports/')) {
      const mdRel = `${siteRel.slice('reference/exports/'.length).replace(/\.html$/, '')}.md`;
      if (!published.has(mdRel) || (siteRel === htmlRel && !href.includes('#'))) return null;
      if (original === siteRel && source === htmlRel) return href;
      return relHref(htmlDir, siteRel) + href.slice(target.length);
    }
    // A link out of the pages tree: only the maintainer inventory gets a site target.
    if (/(^|\/)functions\.html$/.test(siteRel)) return apiHref + href.slice(target.length);
    return null;
  };
}

/** Read parameter names from the declaration, including callbacks, tuples and generics. */
function shortCall(name, signatures, prose, registered) {
  const source = ts.createSourceFile(
    'usage.ts',
    `interface Usage { ${signatures.replace(/^function /, '')}\n}`,
    ts.ScriptTarget.Latest
  );
  const method = source.statements[0]?.members?.[0];
  if (!method || !ts.isMethodSignature(method) || method.name.getText(source) !== name) return null;
  const args = method.parameters.map((arg, index) => {
    let param = arg.name.getText(source);
    if (registered || /^args_\d+$/.test(param)) {
      param = method.parameters.length <= 3 ? ['x', 'y', 'z'][index] : 'x' + (index + 1);
    }
    return (arg.dotDotDotToken ? '...' : '') + param + (arg.questionToken ? '?' : '');
  });
  // Prefer the author's concise mathematical notation, e.g. abs(x) instead of abs(args_0).
  for (const [, symbol, params] of prose
    .split('## Examples')[0]
    .matchAll(/`(\w+)\(([\w?,. ]*)\)/g)) {
    if (symbol !== name) continue;
    const names = params ? params.split(/,\s*/) : [];
    if (
      names.length === args.length &&
      names.every(
        (param, i) =>
          /^(?:\.\.\.)?[A-Za-z_]\w*\??$/.test(param) &&
          param.endsWith('?') === args[i].endsWith('?') &&
          param.startsWith('...') === args[i].startsWith('...')
      )
    )
      return `${name}(${params})`;
  }
  return `${name}(${args.join(', ')})`;
}

/** Show the defining package first, followed by the other verified public import paths. */
function importHtml(imports, name, declared, ids) {
  const seen = new Set();
  const statements = [];
  const rank = (item) => (item.name === name ? (item.specifier === declared ? 0 : 1) : 2);
  for (const item of [...imports].sort((a, b) => rank(a) - rank(b))) {
    const code = `import { ${item.name} } from '${item.specifier}';`;
    if (seen.has(code)) continue;
    seen.add(code);
    const anchor = item.name !== name && !ids.has(item.name);
    if (anchor) ids.add(item.name);
    const pre = anchor ? `<pre id="${escapeHtml(item.name)}">` : '<pre>';
    statements.push(`${pre}<code class="language-ts">${escapeHtml(code)}</code></pre>`);
  }
  const [first, ...rest] = statements;
  return (
    first +
    (rest.length
      ? `<details><summary>Other imports (${rest.length})</summary>${rest.join('\n')}</details>`
      : '')
  );
}

/** Preserve hand-written explanations, then add only the missing, published related symbols. */
function relatedHtml(prose, generated, linkFilter, sections) {
  const used = new Set();
  const key = (href) => posix.normalize(href.replaceAll('%28', '(').replaceAll('%29', ')'));
  const once = (text) =>
    text.replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, (link, href, label) => {
      const target = key(href);
      if (used.has(target)) return label;
      used.add(target);
      return link;
    });
  const related = once(prose);
  for (const section of sections) section.html = once(section.html);
  const extra = [];
  const listed = renderInline(generated, linkFilter);
  for (const [link, href] of listed.matchAll(/<a href="([^"]+)">.*?<\/a>/g)) {
    const target = key(href);
    if (!used.has(target)) extra.push(`<li>${link}</li>`);
    used.add(target);
  }
  return related + (extra.length ? `<ul class="related">${extra.join('')}</ul>` : '');
}

/** The example runner supplies these numeric constructors from their public packages. */
function exampleSetup(html) {
  const names = new Set();
  for (const [, code] of html.matchAll(
    /<div class="cell input">.*?<pre><code>([\s\S]*?)<\/code>/g
  )) {
    for (const [, name] of code.matchAll(
      /\bnew (Complex|Fraction|BigNumber|DenseMatrix|SparseMatrix)\s*\(/g
    )) {
      names.add(name);
    }
  }
  const lines = [];
  for (const [pkg, types] of [
    ['core', ['BigNumber', 'Complex', 'Fraction']],
    ['matrix', ['DenseMatrix', 'SparseMatrix']],
  ]) {
    const used = types.filter((name) => names.has(name));
    if (used.length)
      lines.push(`import { ${used.join(', ')} } from '@danielsimonjr/mathts-${pkg}';`);
  }
  return lines.length
    ? `<p>Additional imports for these examples</p><pre><code class="language-ts">${lines.join('\n')}</code></pre>`
    : '';
}

/** Keep authored Markdown intact. Only the generator's delimited facts have a fixed structure. */
export function renderFunctionSymbol(md, name, breadcrumb, linkFilter, imports = [], aliases = []) {
  const marker = md.match(/<!-- BEGIN GENERATED[^>]*-->([\s\S]*?)<!-- END GENERATED -->/);
  if (!marker) return null;
  const facts = marker[1];
  const usageBlock = facts.match(/\*\*Usage\*\*[^\n]*\s+```(\w*)\n([\s\S]*?)\n```/);
  const signatures = usageBlock?.[2];
  if (!signatures) return null;

  const ids = new Set();
  const nameId = headingId(name, ids);
  const prose = md.slice(marker.index + marker[0].length).trim();
  const registered = usageBlock[1] === 'text';
  const usage = shortCall(name, signatures, prose, registered);
  let example = 0;
  const options = { headingIds: ids, examples: true, nextNumber: () => ++example };
  const rendered = renderMarkdown(prose, linkFilter, options);
  const [intro, ...parts] = rendered.split(/(?=<h2 id=")/);
  const description = intro.match(/^<p>(.*?)<\/p>/)?.[1];
  if (!description) return null;
  const sections = [];
  const declared = facts.match(/\*\*Package:\*\* \[`([^`]+)`/)?.[1];
  const primary = imports.filter((item) => !item.variant);
  if (primary.length) {
    sections.push({
      title: 'Import',
      id: headingId('Import', ids),
      html: importHtml(primary, name, declared, ids),
    });
  }
  const related = [];
  const relatedIds = [];
  let seeId;
  for (const part of parts) {
    const heading = part.match(/^<h2 id="([^"]+)">([^<]+)<\/h2>/);
    if (!heading) return null;
    const [, id, title] = heading;
    const html = part.slice(heading[0].length).trim();
    if (title === 'See Also') {
      if (seeId) relatedIds.push(`<span id="${id}"></span>`);
      else seeId = id;
      if (!related.includes(html)) related.push(html);
    } else {
      sections.push({ title, id, html });
    }
  }
  const details = sections.find((section) => section.title === 'Details');
  if (!details) return null;
  const extraIntro = intro.replace(/^<p>.*?<\/p>/, '').trim();
  const count = signatures.split('\n').filter((line) => {
    const text = line.replace(/^function /, '');
    return text.startsWith(name + '(') || text.startsWith(name + '<');
  }).length;
  const label = registered
    ? 'Registered argument types'
    : count > 1
      ? `TypeScript signatures (${count})`
      : 'TypeScript signature';
  details.html =
    extraIntro +
    details.html +
    `<details><summary>${label}</summary><pre><code class="language-${escapeHtml(usageBlock[1])}">${escapeHtml(signatures)}</code></pre></details>`;
  const examples = sections.find((section) => section.title === 'Examples');
  if (examples) examples.html = exampleSetup(examples.html) + examples.html;
  if (aliases.length) {
    const content = [];
    for (const alias of aliases) {
      const [text, ...see] = alias.prose.split(/^## See Also\s*$/m);
      const aliasId = headingId(alias.name, ids);
      const aliasText = renderMarkdown(text, alias.linkFilter, { ...options, headingOffset: 2 });
      content.push(
        `<h3 id="${aliasId}">${escapeHtml(alias.name)}</h3>` + exampleSetup(aliasText) + aliasText
      );
      for (const more of see) {
        const links = renderMarkdown(more, alias.linkFilter, { ...options, headingOffset: 2 });
        if (links && !related.includes(links)) related.push(links);
      }
    }
    sections.push({
      title: 'Aliases',
      id: headingId('Aliases', ids),
      html: content.join('\n'),
      collapsible: true,
    });
  }
  const variants = imports.filter((item) => item.variant);
  if (variants.length) {
    const primarySpecifier =
      primary.find((item) => item.specifier === declared)?.specifier ??
      primary[0]?.specifier ??
      declared;
    const explanation = primarySpecifier
      ? `The usage and examples above apply to <code>${escapeHtml(primarySpecifier)}</code>.`
      : 'The usage and examples above describe the primary implementation.';
    const html = variants.map((item) => {
      const code = importHtml([item], name, declared, ids);
      const types = item.signatures?.length
        ? `<pre><code class="language-ts">${escapeHtml(item.signatures.join('\n'))}</code></pre>`
        : '';
      return code + types;
    });
    sections.push({
      title: 'Other packages',
      id: headingId('Other packages', ids),
      html:
        `<p>${explanation} These packages provide their own implementations.</p>` + html.join('\n'),
    });
  }
  const generatedRelated = facts.match(/^\*\*See Also:\*\* *(.*)$/m);
  const also = relatedHtml(related.join('\n'), generatedRelated?.[1] ?? '', linkFilter, sections);
  if (also || seeId) {
    sections.push({
      title: 'See Also',
      id: seeId ?? headingId('See Also', ids),
      html: relatedIds.join('') + also,
    });
  }
  const metadata = facts.replace(usageBlock[0], '').replace(generatedRelated?.[0] ?? '', '');
  sections.push({
    title: 'Reference',
    id: headingId('Reference', ids),
    collapsible: true,
    html: `<div class="metadata">${renderMarkdown(metadata, linkFilter)}</div>`,
  });
  return {
    html: renderSymbolPage({ name, nameId, breadcrumb, description, usage, sections }),
    card: {
      description: renderInline(prose.split(/\r?\n\s*\r?\n/)[0].replace(/\r?\n/g, ' '), () => null),
      syntax: usage || signatures.split('\n')[0],
      label: 'Syntax',
    },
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
 * @param {Map<string, Array<{name:string, specifier:string}>>} [imports] Public imports by site path.
 * @param {Map<string,string>} [aliases] Old function page URLs and their canonical site paths.
 * @returns {{ nameToHtml: Map<string, string>, pages: number, cards: Map<string, object> }}
 */
export function renderFunctionPages(
  outDir,
  published = null,
  imports = new Map(),
  aliases = new Map()
) {
  const files = listFunctionPages();
  const fileSet = new Set(files);
  const rendered = published ? withAncestorIndexes(new Set(published), fileSet) : new Set(files);
  const aliasPages = new Map();
  for (const rel of files) {
    const source = pageHtmlPath(rel);
    const target = aliases.get(source);
    if (!target || target === source) continue;
    const md = readFileSync(join(PAGES_ROOT, rel), 'utf8').replaceAll('\r\n', '\n');
    const name = md.match(/^# (.+)$/m)?.[1];
    const prose = md.split('<!-- END GENERATED -->')[1]?.trim();
    if (!name || !prose) throw new Error(`Cannot read alias documentation for ${source}`);
    rendered.delete(rel);
    if (!aliasPages.has(target)) aliasPages.set(target, []);
    aliasPages
      .get(target)
      .push({ name, prose, linkFilter: bodyLinkFilter(target, rendered, aliases, source) });
  }
  const destRoot = join(outDir, 'reference', 'exports');
  rmSync(destRoot, { recursive: true, force: true });
  mkdirSync(destRoot, { recursive: true });

  const nameToHtml = new Map();
  const cards = new Map();
  let pages = 0;

  for (const rel of files) {
    if (!rendered.has(rel)) continue;
    const md = readFileSync(join(PAGES_ROOT, rel), 'utf8').replaceAll('\r\n', '\n');
    const isIndex = basename(rel) === INDEX_NAME;
    const name = basename(rel, '.md');
    const title = (md.match(/^#\s+(.+)$/m) || [])[1]?.trim() ?? name;
    const htmlRel = pageHtmlPath(rel);
    const htmlDir = dirname(htmlRel);
    const linkFilter = bodyLinkFilter(htmlRel, rendered, aliases);
    const homeHref = relHref(htmlDir, 'index.html');
    const catIndexRel = isIndex ? null : categoryIndexFor(rel, fileSet);
    const catIndexHref = catIndexRel ? relHref(htmlDir, pageHtmlPath(catIndexRel)) : null;
    const catTitle = catIndexRel ? basename(dirname(catIndexRel)) : '';

    const breadcrumb =
      `<a href="${homeHref}">MathTS Reference</a>` +
      (catIndexHref ? ` &rsaquo; <a href="${catIndexHref}">${escapeHtml(catTitle)}</a>` : '') +
      (isIndex ? '' : ` &rsaquo; ${escapeHtml(title)}`);

    const page = isIndex
      ? null
      : renderFunctionSymbol(
          md,
          title,
          breadcrumb,
          linkFilter,
          imports.get(htmlRel) ?? [],
          aliasPages.get(htmlRel) ?? []
        );
    const html =
      page?.html ??
      `<!DOCTYPE html>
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
${renderMarkdown(isIndex ? filterIndexEntries(md, rendered, dirname(rel), aliasPages) : md, linkFilter)}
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
      if (page) {
        cards.set(htmlRel, page.card);
        continue;
      }
      // Retain the original listing for pages outside the generated template.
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
