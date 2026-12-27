/** Detail pages for public exports without a matching handwritten function page. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { escapeHtml as esc, FUNCTION_PAGE_CSS } from './site-function-pages.mjs';
import { simplifyType } from './function-pages/generate-function-pages.mjs';

/** The package URL segment also distinguishes worker entry points. */
export function surfaceSlug(pkg) {
  const slug = pkg.key.toLowerCase() + (pkg.subpath ? '-' + pkg.subpath.replace(/^\.\//, '') : '');
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Invalid package path: ${slug}`);
  return slug;
}

/** Generate safe, distinct filenames even when two public names differ only by case. */
export function exportPagePath(pkg, name) {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) throw new Error(`Invalid export name: ${name}`);
  const folded = name.toLowerCase();
  const earlier = pkg.categories
    .flatMap((c) => c.names)
    .filter((n) => n.name < name && n.name.toLowerCase() === folded).length;
  // Reserve index.html for category navigation, including on case-folding hosts.
  const suffix = earlier || folded === 'index' ? '-' + (earlier + 1) : '';
  const file = name.replaceAll('$', 'dollar-') + suffix;
  return `reference/functions/${surfaceSlug(pkg)}/exports/${file}.html`;
}

/** Compact usage for declarations whose type expansion exceeds the inventory limit. */
const compactUsage = {
  chain: 'chain(value)',
  factory: 'factory(name, dependencies, create, meta?)',
  ImmutableDenseMatrix: 'new ImmutableDenseMatrix(data?, datatype?)',
  importFactory:
    'importFactory(typed, load, math, importedFactories, instantiateFactory?, includeFactoryContext?)',
  AdaptiveMutationWeightsPlugin: 'new AdaptiveMutationWeightsPlugin(options?)',
  MutationBurstPlugin: 'new MutationBurstPlugin(options?)',
  typed: 'typed(name, signatures)\ntyped(signatures)',
};

// Constructor types in the inventory also include non-instantiable base classes.
const abstractClasses = new Set([
  'AbstractExpressionSpec',
  'AbstractMutation',
  'AbstractPlugin',
  'BitGenerator',
  'DenseOutput',
  'HessianUpdateStrategy',
  'PolynomialSeries',
  'QMCEngine',
]);

// A constructor's expanded result can contain methods and nested functions.
// Only trim after the outer parameter list, and skip clipped parameter types.
function constructorParameters(signature) {
  let depth = 0;
  for (let i = signature.indexOf('('); i >= 0 && i < signature.length; i++) {
    if (signature[i] === '(') depth++;
    if (signature[i] === ')' && --depth === 0) return signature.slice(4, i + 1);
  }
  return '';
}

/** Keep constructors readable even when TypeScript expands their entire return object. */
export function exportUsage(entry) {
  const { name, record, detail } = entry;
  if (record?.package === 'compat' && name === 'config') return ['config()'];
  if (record?.package === 'compat' && name === 'sparse')
    return ['sparse()', 'sparse(data)', 'sparse(data, datatype)'];
  if (record?.package === 'compat' && name === 'subset')
    return ['subset(value, index)', 'subset(value, index, replacement)'];
  if (detail.calls?.length) return detail.calls;
  if (detail.usage) return [detail.usage];
  if (record?.kind === 'class') {
    if (abstractClasses.has(name) || (name === 'Matrix' && record.package === 'matrix')) return [];
    if (name === 'Rotation') return ['Rotation.identity()'];
    if (name === 'Covariance') return ['Covariance.fromDiagonal([1, 2])'];
  }
  if (detail.dispatch)
    return detail.dispatch.map((pattern) => name + '(' + pattern.split(',').join(', ') + ')');
  if (detail.value !== undefined)
    return [(detail.global ? name + '.value' : name) + '  // ' + detail.value];
  const calls =
    record?.package === 'compat' && name === 'SparseMatrix'
      ? ['new SparseMatrix([[1, 0], [0, 1]])']
      : [];
  for (const raw of record?.signatures ?? []) {
    const constructor = raw.startsWith('new ');
    const signature = simplifyType(constructor ? constructorParameters(raw) : raw);
    if (!signature || signature.endsWith('...') || signature.includes('<...>')) continue;
    const line = (constructor ? 'new ' : '') + name + signature;
    if (!calls.includes(line)) calls.push(line);
  }
  return calls.length ? calls : (compactUsage[name]?.split('\n') ?? []);
}

function describe(pkg, entry, descriptions) {
  const { name, detail } = entry;
  if (detail.keys) {
    const product = name.slice(0, -'Dependencies'.length);
    return `Pass this dependency bundle to create() to include ${product} in a custom math instance.`;
  }
  const key = surfaceSlug(pkg) + '/' + name;
  const description = descriptions[key] ?? detail.description ?? descriptions[name];
  if (typeof description !== 'string' || !description.trim())
    throw new Error(`Missing export description: ${key}`);
  return description;
}

/** Map a stable public URL to the independent Markdown tree owned by the API index. */
export function exportSourcePath({ htmlHref, sourceBucket = '' }) {
  const match = /^reference\/functions\/([a-z0-9-]+)\/exports\/([\w-]+)\.html$/.exec(htmlHref);
  if (!match) throw new Error(`Invalid export page path: ${htmlHref}`);
  if (sourceBucket && !/^[a-z_0-9-]+$/.test(sourceBucket))
    throw new Error('Invalid export source folder');
  // The tracked layout requires unique folder names across the repository.
  const [, slug, stem] = match;
  return posix.join(
    'reference/exports',
    slug + '-api',
    sourceBucket ? slug + '-' + sourceBucket : '',
    stem + '.md'
  );
}

// Keep names, imports, dependency links and overloads identical in both formats.
function* exportPages(data) {
  const descriptions = JSON.parse(
    readFileSync(new URL('./function-pages/export-descriptions.json', import.meta.url), 'utf8')
  );
  for (const pkg of data.packages) {
    const slug = surfaceSlug(pkg);
    // The worker documentation lists pool helpers imported from the package root.
    const specifier = pkg.surface.specifier;
    const entries = pkg.categories.flatMap((cat) => cat.names);
    const links = new Map(entries.map((n) => [n.name, n]));
    for (const entry of entries) {
      if (!entry.detail) continue;
      const { name, record, detail, htmlHref } = entry;
      const product = detail.keys && name.slice(0, -'Dependencies'.length);
      yield {
        pkg,
        slug,
        name,
        specifier,
        htmlHref,
        detail,
        links,
        path: exportSourcePath(entry),
        description: describe(pkg, entry, descriptions),
        statement: `import { ${name} } from '${specifier}';`,
        lines: exportUsage(entry),
        kind: record?.kind ?? entry.kind,
        source: record?.sourceFile,
        dispatch: detail.calls?.length
          ? detail.dispatch?.map((pattern) => name + '(' + pattern.split(',').join(', ') + ')')
          : undefined,
        product: links.has(product) ? product : undefined,
      };
    }
  }
}

/** Markdown sources for public exports outside the category-page generator. */
export function* exportSources(data) {
  for (const page of exportPages(data)) {
    const { path, name, description, statement, lines, detail, links, dispatch, product, source } =
      page;
    const relative = (target) => posix.relative(posix.dirname(path), target);
    const member = (key) => {
      const label = '`' + key + '`';
      const entry = links.get(key);
      if (!entry) return label;
      const target = entry.detail
        ? exportSourcePath(entry)
        : entry.htmlHref.replace(/\.html$/, '.md');
      return `[${label}](<${relative(target)}>)`;
    };
    const parts = [
      '# ' + name,
      '<!-- Generated by bun run docs:api-index. -->',
      description,
      '## Import',
      '```ts\n' + statement + '\n```',
    ];
    // The committed examples should report the reader's installed package version.
    if (name === 'VERSION' || name === 'compatVersion') {
      parts.push('## Usage', '```ts\nconsole.log(' + name + ');\n```');
    } else if (lines.length) {
      parts.push(
        detail.value !== undefined ? '## Value' : '## Usage',
        '```text\n' + lines.join('\n') + '\n```'
      );
    }
    if (dispatch?.length) {
      parts.push('## Registered argument types', '```text\n' + dispatch.join('\n') + '\n```');
    }
    if (detail.keys?.length) parts.push('## Bundle contents', detail.keys.map(member).join(', '));
    if (product) parts.push('See the reference for ' + member(product) + '.');
    const references = [
      '- [Public API index](' + relative('api/API.md') + ')',
      '- [`' + page.specifier + '` package guide](' + relative('api/' + page.pkg.docPage) + ')',
    ];
    if (source) references.push('- Source [`' + source + '`](' + relative('../' + source) + ')');
    else if (page.slug === 'assembly')
      references.push(
        '- [WebAssembly runtime configuration](' + relative('../assembly/asconfig.json') + ')'
      );
    parts.push('## Reference', references.join('\n'));
    yield { path, content: parts.join('\n\n') + '\n' };
  }
}

const code = (text) => `<pre><code>${esc(text)}</code></pre>`;

/** Render public helpers, aliases, constants and distinct package implementations. */
export function renderExportPages(outDir, data, cards) {
  const sourceBase = data.repoUrl + '/blob/' + data.ref + '/';
  let pages = 0;
  for (const page of exportPages(data)) {
    const {
      pkg,
      slug,
      name,
      specifier,
      htmlHref,
      detail,
      lines,
      statement,
      kind,
      source,
      links,
      dispatch,
      product,
    } = page;
    const dir = posix.dirname(htmlHref);
    const relative = (target) => esc(posix.relative(dir, target));
    const description = esc(page.description);
    const renderMember = (key) =>
      links.has(key)
        ? `<a href="${relative(links.get(key).htmlHref)}"><code>${esc(key)}</code></a>`
        : `<code>${esc(key)}</code>`;
    const members = detail.keys?.map(renderMember).join(', ');
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(name)} — ${esc(specifier)} — MathTS Reference</title>
<meta name="description" content="${description}">
<style>
${FUNCTION_PAGE_CSS}
.container { overflow-wrap: anywhere; }
</style>
</head>
<body>
<main class="container">
<nav class="breadcrumb"><a href="${relative('index.html')}">MathTS Reference</a> &rsaquo; <a href="${relative('functions/' + slug + '.html')}#${esc(name)}">${esc(specifier)}</a> &rsaquo; ${esc(kind)}</nav>
<h1>${esc(name)}</h1>
<p>${description}</p>
<h2 id="import">Import</h2>
${code(statement)}
${lines.length ? '<h2 id="usage">' + (detail.value !== undefined ? 'Value' : 'Usage') + '</h2>\n' + code(lines.join('\n')) : ''}
${dispatch ? '<h2 id="types">Registered argument types</h2>\n' + code(dispatch.join('\n')) : ''}
${members ? '<h2 id="dependencies">Bundle contents</h2>\n<p>' + members + '</p>' : ''}
${product && links.has(product) ? '<p>See the reference for ' + renderMember(product) + '.</p>' : ''}
<h2 id="reference">Reference</h2>
<ul>
<li><a href="${relative('API.html')}">Public API index</a></li>
<li><a href="${esc(sourceBase + 'docs/api/' + pkg.docPage)}">${esc(specifier)} package guide</a></li>
${source ? '<li>Source <a href="' + esc(sourceBase + source) + '"><code>' + esc(source) + '</code></a></li>' : ''}
${!source && slug === 'assembly' ? '<li><a href="' + esc(sourceBase + 'assembly/asconfig.json') + '">WebAssembly runtime configuration</a></li>' : ''}
<li><a href="${esc(sourceBase + 'docs/' + page.path)}">Page source (Markdown)</a></li>
</ul>
</main>
</body>
</html>
`;
    const file = join(outDir, htmlHref);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html, { flag: 'wx' });
    cards.set(htmlHref, {
      description,
      syntax: lines[0] ?? statement,
      label: detail.value !== undefined ? 'Value' : lines.length ? 'Syntax' : 'Import',
    });
    pages++;
  }
  return pages;
}
