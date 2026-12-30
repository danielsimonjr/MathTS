import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { renderExample } from '../site-symbol-page.mjs';
import { UNCATEGORIZED, parseReferenceIndex } from '../reference-index.mjs';
import {
  escapeHtml,
  listFunctionPages,
  pageHtmlPath,
  renderInline,
  renderMarkdown,
  renderFunctionPages,
  renderFunctionSymbol,
  rewriteLink,
} from '../site-function-pages.mjs';
import { packageIdentity, repositoryUrl } from '../site-config.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const NODE = process.execPath;
const LANDING = join(REPO, 'tools', 'generate-landing-site.mjs');
const API = join(REPO, 'tools', 'generate-api-index.mjs');

const scratch = () => mkdtempSync(join(tmpdir(), 'site-gen-'));

function run(script, args) {
  return spawnSync(NODE, [script, ...args], { cwd: REPO, encoding: 'utf8' });
}

/**
 * The counts of the committed public API index, counted here without the module under
 * test: the index rows (one per listed export) and the `## <surface>` headings.
 */
function countsFromApiIndex() {
  const text = readFileSync(join(REPO, 'docs', 'api', 'API.md'), 'utf8');
  return {
    entries: (text.match(/^- \[`/gm) ?? []).length,
    surfaces: (text.match(/^## /gm) ?? []).length,
  };
}

/** The export names the API index lists (the only names the site may carry). */
function apiIndexNames() {
  const text = readFileSync(join(REPO, 'docs', 'api', 'API.md'), 'utf8');
  return new Set([...text.matchAll(/^- \[`([^`]+)`\]/gm)].map((m) => m[1]));
}

/**
 * The page set the API index links, with the ancestor category indexes a breadcrumb
 * needs, computed here without the module under test (the published-page expectation).
 * Prettier writes a link target that holds parentheses in the `[t](<target>)` form;
 * both forms are parsed.
 */
function publishedPagesFromApiIndex() {
  const text = readFileSync(join(REPO, 'docs', 'api', 'API.md'), 'utf8');
  const allPages = new Set(listFunctionPages());
  // Two Prettier forms: a plain target, and the `<target>` form Prettier picks when the
  // target holds parentheses (a page under a `(root)` category). The captured paths are
  // pages-root relative from here on.
  const published = new Set([
    ...[...text.matchAll(/\]\((?:\.\.\/reference\/exports\/)([^()#>\s]+\.md)\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/\]\(<(?:\.\.\/reference\/exports\/)([^#>\s]+\.md)>\)/g)].map((m) => m[1]),
  ]);
  for (const rel of [...published]) {
    // API.md also links standalone export sources under the same root.
    if (!allPages.has(rel)) {
      published.delete(rel);
      continue;
    }
    const parts = rel.split('/');
    parts.pop();
    while (parts.length) {
      published.add(`${parts.join('/')}/index.md`);
      parts.pop();
    }
  }
  for (const rel of [...published]) {
    if (rel.endsWith('/index.md') && !allPages.has(rel)) published.delete(rel);
  }
  return published;
}

const statValue = (html, label) =>
  html.match(
    new RegExp(`<div class="stat-value">([^<]*)</div><div class="stat-label">${label}</div>`)
  )?.[1];

test('the landing footer and the API index nav carry the Buy Me a Coffee link', () => {
  // The sponsor link opens in a new tab (rel="noopener") and sits with the project links.
  const link =
    '<a href="https://buymeacoffee.com/danielsimonjr" target="_blank" rel="noopener">Buy me a coffee</a>';
  const landingOut = scratch();
  const apiOut = scratch();
  try {
    assert.equal(run(LANDING, [`--out=${landingOut}`]).status, 0);
    const index = readFileSync(join(landingOut, 'index.html'), 'utf8');
    assert.ok(index.includes(link), 'the landing footer links Buy Me a coffee');
    assert.ok(
      readFileSync(join(landingOut, 'functions', 'core.html'), 'utf8').includes(link),
      'the package page footer links Buy Me a coffee'
    );
    assert.equal(run(API, [`--out=${apiOut}`]).status, 0);
    assert.ok(
      readFileSync(join(apiOut, 'index.html'), 'utf8').includes(link),
      'the API index nav links Buy Me a coffee'
    );
  } finally {
    rmSync(landingOut, { recursive: true, force: true });
    rmSync(apiOut, { recursive: true, force: true });
  }
});

test('landing shows the public API index counts and one card per indexed surface', () => {
  const out = scratch();
  try {
    const r = run(LANDING, [`--out=${out}`]);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    const { entries, surfaces } = countsFromApiIndex();
    assert.match(html, /<a class="workbench" href="Workbench\/">Open Workbench<\/a>/);
    assert.equal(statValue(html, 'Exports'), entries.toLocaleString('en-US'));
    assert.equal(statValue(html, 'Packages'), String(surfaces));
    // One card per indexed surface, matching the API index section headings.
    assert.equal(html.match(/class="cat-card"/g)?.length, surfaces);
    const page = (key) => readFileSync(join(out, 'functions', key + '.html'), 'utf8');
    assert.match(page('ast'), /ast\.md#exports">See all AST exports/);
    assert.doesNotMatch(page('ast'), /oninput="filterFuncs/);
    assert.match(page('core'), /mathts-core">npm<\/a>/);
    assert.match(page('algebra'), /mathts-algebra">npm<\/a>/);
    assert.match(page('parallel'), /mathts-parallel">npm<\/a>/);
    const { version } = packageIdentity(join(REPO, 'functions', 'package.json'));
    assert.equal(statValue(html, 'functions Version'), `v${version}`);
    assert.doesNotMatch(html, /Tests Passing/, 'the site must not show a test count');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the landing counts come from the public API index, not the maintainer inventory', () => {
  const out = scratch();
  try {
    assert.equal(run(LANDING, [`--out=${out}`]).status, 0);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    const { entries } = countsFromApiIndex();
    assert.equal(Number(statValue(html, 'Exports').replace(/,/g, '')), entries);
    // Every listed entry name on the site comes from the API index: no internal-only
    // name, no create* DI factory, whatever the maintainer inventory (functions.md)
    // also lists.
    const allowed = apiIndexNames();
    const pageNames = [
      ...readFileSync(join(out, 'index.html'), 'utf8').matchAll(/data-names="([^"]*)"/g),
    ]
      .flatMap((m) => m[1].split(' '))
      .filter(Boolean);
    assert.ok(pageNames.length > 1000, `the index card carries only ${pageNames.length} names`);
    for (const name of pageNames) {
      assert.ok(allowed.has(name), `${name} is not an API index entry`);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('landing takes its identity and links from its inputs, not from literals', () => {
  const dir = scratch();
  try {
    const versionFile = join(dir, 'package.json');
    const repoFile = join(dir, 'repo.json');
    const reference = join(dir, 'functions.md');
    writeFileSync(versionFile, JSON.stringify({ name: '@scope/pkg', version: '9.9.9' }));
    writeFileSync(
      repoFile,
      JSON.stringify({ repository: { type: 'git', url: 'git+https://example.test/org/repo.git' } })
    );
    // A curated reference with one table row only: descriptions survive, the listing does
    // not come from this file (the export-index block is gone by now).
    writeFileSync(
      reference,
      [
        '## Arithmetic',
        '',
        '| Signature | Description |',
        '| --- | --- |',
        '| `add(a, b)` | Adds two values. |',
        '',
      ].join('\n')
    );
    const out = join(dir, 'site');
    const r = run(LANDING, [
      `--out=${out}`,
      `--reference=${reference}`,
      `--version-file=${versionFile}`,
      `--repo-package=${repoFile}`,
      '--ref=dev',
    ]);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    assert.equal(statValue(html, 'functions Version'), 'v9.9.9');
    // The export count still comes from the real API index, whatever the fixture says —
    // the fixture feeds curated descriptions only.
    assert.equal(statValue(html, 'Exports'), countsFromApiIndex().entries.toLocaleString('en-US'));
    assert.ok(html.includes('npm install @scope/pkg'));
    assert.ok(html.includes('href="https://www.npmjs.com/package/@scope/pkg"'));
    assert.ok(
      html.includes('href="https://example.test/org/repo/blob/dev/docs/getting-started.md"')
    );
    assert.ok(
      html.includes('href="https://example.test/org/repo/blob/dev/docs/migration-guide.md"')
    );
    assert.doesNotMatch(
      html,
      /github\.com\/danielsimonjr/,
      'no repository or package literal in the pages'
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('landing replaces index.html and functions/ and leaves other files alone', () => {
  const out = scratch();
  try {
    mkdirSync(join(out, 'functions'));
    mkdirSync(join(out, 'api'));
    mkdirSync(join(out, 'reference', 'functions'), { recursive: true });
    writeFileSync(join(out, 'reference', 'functions', 'old.html'), 'stale');
    writeFileSync(join(out, 'functions', 'stale-page.html'), 'stale');
    writeFileSync(join(out, 'api', 'index.html'), 'api index');
    writeFileSync(join(out, 'notes.txt'), 'keep');
    const r = run(LANDING, [`--out=${out}`]);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(
      readdirSync(join(out, 'functions')).filter((f) => f === 'stale-page.html'),
      [],
      'a stale page is removed'
    );
    assert.equal(existsSync(join(out, 'reference', 'functions')), false);
    assert.equal(readFileSync(join(out, 'api', 'index.html'), 'utf8'), 'api index');
    assert.equal(readFileSync(join(out, 'notes.txt'), 'utf8'), 'keep');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('landing renders when the curated reference has no export index', () => {
  const dir = scratch();
  try {
    // The listing comes from the API index; the curated reference feeds descriptions and
    // is optional in what it carries.
    const reference = join(dir, 'functions.md');
    writeFileSync(reference, '# No index here\n');
    const out = join(dir, 'site');
    const r = run(LANDING, [
      `--out=${out}`,
      `--reference=${reference}`,
      `--repo-package=${join(REPO, 'package.json')}`,
    ]);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    assert.equal(html.match(/class="cat-card"/g)?.length, countsFromApiIndex().surfaces);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('landing fails when the package file has no name or no semver version', () => {
  const dir = scratch();
  try {
    for (const [pkg, message] of [
      [{ version: '1.0.0' }, /no name/],
      [{ name: 'x', version: 'latest' }, /no semver version/],
    ]) {
      const versionFile = join(dir, 'package.json');
      writeFileSync(versionFile, JSON.stringify(pkg));
      const r = run(LANDING, [`--out=${join(dir, 'site')}`, `--version-file=${versionFile}`]);
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, message);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('reference-index counts the named categories and leaves out the catch-all group', () => {
  const text = [
    '## Complete export index',
    '(7 exports)',
    '### Functions by category',
    '**A** (1): `a`',
    `**${UNCATEGORIZED}** (2): \`x\`, \`y\``,
    '**B** (1): `b`',
    '### Constants & values (3)',
  ].join('\n');
  const parsed = parseReferenceIndex(text);
  assert.equal(parsed.exportTotal, 7);
  assert.equal(parsed.categoryCount, 2);
  assert.deepEqual([...parsed.domains.keys()], ['A', UNCATEGORIZED, 'B']);
  assert.deepEqual(parsed.domains.get(UNCATEGORIZED), ['x', 'y']);
  // Only the catch-all group: no category, so the index is not usable.
  assert.throws(
    () =>
      parseReferenceIndex(
        `## Complete export index\n(1 exports)\n### Functions by category\n**${UNCATEGORIZED}** (1): \`x\`\n`,
        'ref.md'
      ),
    /ref\.md has no "\(N exports\)" header or no "### Functions by category" block/
  );
});

test('reference-index reads one backtick-name per line after the group heading', () => {
  const text = [
    '## Complete export index',
    '(3 exports)',
    '### Functions by category',
    '**A** (2):',
    '`add`',
    '`sub`',
    '',
    '**B** (1):',
    '`mean`',
  ].join('\n');
  const parsed = parseReferenceIndex(text);
  assert.equal(parsed.exportTotal, 3);
  assert.equal(parsed.categoryCount, 2);
  assert.deepEqual(parsed.domains.get('A'), ['add', 'sub']);
  assert.deepEqual(parsed.domains.get('B'), ['mean']);
});

test('reference-index reads inventory table rows after the group heading', () => {
  const text = [
    '## Complete export index',
    '(2 exports)',
    '### Functions by category',
    '**Arithmetic** (2):',
    '',
    '| Name | Layer | Classification | Surfaces | First signature |',
    '| --- | --- | --- | --- | --- |',
    '| `add` | typed | function | functions, expression | (a: number, b: number): number |',
    '| `sub` | typed | function | functions, expression | (a: number, b: number): number |',
    '',
    '**Other** (1):',
    '',
    '| Name | Classification | Surfaces | First signature |',
    '| --- | --- | --- | --- |',
    '| `PI` | helper | functions |  |',
    '### Constants & values (1)',
  ].join('\n');
  const parsed = parseReferenceIndex(text);
  assert.equal(parsed.exportTotal, 2);
  assert.equal(parsed.categoryCount, 2);
  assert.deepEqual(parsed.domains.get('Arithmetic'), ['add', 'sub']);
  assert.deepEqual(parsed.domains.get('Other'), ['PI']);
});

test('the generated reference writes the catch-all label that the readers match', () => {
  const generator = readFileSync(join(REPO, 'tools', 'generate-functions-reference.mjs'), 'utf8');
  assert.match(generator, /import \{ UNCATEGORIZED as OTHER \} from '\.\/reference-index\.mjs'/);
  assert.doesNotMatch(generator, /'Other exports \(uncategorized\)'/, 'the label is defined once');
});

test('site-config normalizes the repository URL and rejects what it cannot use', () => {
  const dir = scratch();
  try {
    const file = join(dir, 'package.json');
    const url = (repository) => {
      writeFileSync(file, JSON.stringify({ repository }));
      return repositoryUrl(file);
    };
    assert.equal(url({ url: 'git+https://h.test/o/r.git' }), 'https://h.test/o/r');
    assert.equal(url({ url: 'https://h.test/o/r' }), 'https://h.test/o/r');
    assert.equal(url('https://h.test/o/r.git'), 'https://h.test/o/r');
    for (const bad of [undefined, { url: 'git@h.test:o/r.git' }, { url: 'https://h.test/o' }]) {
      assert.throws(() => url(bad), /site-config/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('api index lists every package page with an absolute GitHub link from package.json', () => {
  const out = scratch();
  try {
    const r = run(API, [`--out=${out}`]);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    const base = repositoryUrl(join(REPO, 'package.json'));
    const pages = readdirSync(join(REPO, 'docs', 'api')).filter(
      (f) => f.endsWith('.md') && !['README.md', 'parallel-workerpool.md'].includes(f)
    );
    assert.ok(pages.length > 0);
    assert.doesNotMatch(html, /parallel-workerpool\.md/);
    for (const page of pages) {
      assert.ok(
        html.includes(`href="${base}/blob/main/docs/api/${page}"`),
        `${page} is not linked`
      );
    }
    assert.ok(html.includes(`href="${base}/blob/main/docs/getting-started.md"`));
    assert.ok(html.includes(`href="${base}/tree/main/docs/api"`));
    assert.doesNotMatch(html, /href="\.{1,2}\/[^"]*\.md"/, 'no relative link to a page');
    assert.match(html, /<title>MathTS API Index<\/title>/);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('API guide summaries render complete paragraphs with links relative to the source guide', () => {
  const dir = scratch();
  try {
    const repoFile = join(dir, 'package.json');
    writeFileSync(repoFile, JSON.stringify({ repository: 'https://example.test/org/repo' }));
    const base = 'https://example.test/org/repo/blob/dev';
    const generate = () => {
      const result = run(API, [
        `--out=${join(dir, 'api')}`,
        `--repo-package=${repoFile}`,
        '--ref=dev',
      ]);
      assert.equal(result.status, 0, result.stderr);
      return readFileSync(join(dir, 'api', 'index.html'), 'utf8');
    };
    const standalone = generate();
    const summaries = [...standalone.matchAll(/<p class="summary">(.+?)<\/p>/g)].map((m) => m[1]);
    assert.equal(
      summaries.length,
      readdirSync(join(REPO, 'docs/api')).filter(
        (file) =>
          file.endsWith('.md') && !['README.md', 'API.md', 'parallel-workerpool.md'].includes(file)
      ).length
    );
    const prose = summaries.join('\n');
    assert.doesNotMatch(prose, /\*\*|\]\(|`/);
    assert.match(prose, /<strong>forward-mode<\/strong>/);
    assert.match(prose, /<code>DualTensor<\/code>/);
    assert.ok(prose.includes(`href="${base}/knots/README.md"`));
    assert.ok(prose.includes(`href="${base}/docs/reference/lean.md"`));
    assert.ok(prose.includes(`href="${base}/docs/api/functions.md#complete-export-index"`));
    assert.ok(standalone.includes(`href="${base}/docs/api/API.md"`));
    assert.doesNotMatch(standalone, /href="\.\.\//);
    writeFileSync(join(dir, 'index.html'), '');
    mkdirSync(join(dir, 'functions'));
    writeFileSync(join(dir, 'functions/assembly.html'), '');
    writeFileSync(join(dir, 'functions/parallel.html'), '');
    const site = generate();
    for (const target of [
      'index.html',
      'API.html',
      'Workbench/',
      'functions/assembly.html',
      'functions/parallel.html',
    ]) {
      assert.ok(site.includes(`href="../${target}"`), target);
    }
    assert.doesNotMatch(site, /href="\.\.\/functions\/(?:API|lean)\.html"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('api index takes the repository URL and the branch from its inputs', () => {
  const dir = scratch();
  try {
    const repoFile = join(dir, 'repo.json');
    writeFileSync(repoFile, JSON.stringify({ repository: 'https://example.test/org/repo' }));
    const out = join(dir, 'site');
    const r = run(API, [`--out=${out}`, `--repo-package=${repoFile}`, '--ref=dev']);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    assert.ok(html.includes('href="https://example.test/org/repo/blob/dev/docs/api/core.md"'));
    assert.ok(html.includes('href="https://example.test/org/repo/tree/dev/docs/api"'));
    assert.doesNotMatch(html, /github\.com\/danielsimonjr/, 'no repository literal in the page');

    writeFileSync(repoFile, JSON.stringify({ name: 'no-repository' }));
    const bad = run(API, [`--out=${out}`, `--repo-package=${repoFile}`]);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /no "repository" field/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('api index fails without --out, on an empty directory and outside the repository', () => {
  const dir = scratch();
  try {
    const none = run(API, []);
    assert.notEqual(none.status, 0);
    assert.match(none.stderr, /--out=<dir> is required/);

    mkdirSync(join(dir, 'api'));
    const empty = run(API, [`--out=${join(dir, 'site')}`, `--api-dir=${join(dir, 'api')}`]);
    assert.notEqual(empty.status, 0);
    assert.match(empty.stderr, /no package pages/);

    writeFileSync(join(dir, 'api', 'core.md'), '# Core\n\nText.\n');
    const outside = run(API, [`--out=${join(dir, 'site')}`, `--api-dir=${join(dir, 'api')}`]);
    assert.notEqual(outside.status, 0);
    assert.match(outside.stderr, /is outside the repository/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('site-config prints the package name and version for a workflow step output', () => {
  const r = run(join(REPO, 'tools', 'site-config.mjs'), []);
  assert.equal(r.status, 0, r.stderr);
  const { name, version } = packageIdentity(join(REPO, 'functions', 'package.json'));
  assert.equal(r.stdout, `package=${name}\nversion=${version}\n`);
});

test('rewriteLink turns a relative .md link into .html and leaves others alone', () => {
  assert.equal(rewriteLink('acosh.md'), 'acosh.html');
  assert.equal(rewriteLink('../t/tan.md#usage'), '../t/tan.html#usage');
  assert.equal(rewriteLink('acos.md?x=1#details'), 'acos.html?x=1#details');
  assert.equal(rewriteLink('source.ts?doc=a.md'), 'source.ts?doc=a.md');
  assert.equal(rewriteLink('https://example.org/a.md#x'), 'https://example.org/a.md#x');
  assert.equal(rewriteLink('//example.org/a.md'), '//example.org/a.md');
  assert.equal(rewriteLink('https://www.npmjs.com/package/x'), 'https://www.npmjs.com/package/x');
  assert.equal(rewriteLink('source.ts'), 'source.ts');
});

test('renderInline escapes HTML and renders code, links, bold and italic', () => {
  assert.equal(renderInline('a < b & c'), 'a &lt; b &amp; c');
  assert.equal(renderInline('`x < y`'), '<code>x &lt; y</code>');
  assert.equal(renderInline('[`acos`](acos.md)'), '<a href="acos.html"><code>acos</code></a>');
  assert.equal(renderInline('**Package:**'), '<strong>Package:</strong>');
});

test('renderInline preserves whole parenthesized destinations and filters the complete path', () => {
  const path = '../../../matrix/(root)/d-l/log';
  const expected = `<a href="${path}.html#details"><code>log</code></a>`;
  assert.equal(renderInline('[`log`](<' + path + '.md#details>)'), expected);
  assert.equal(renderInline('[`log`](' + path + '.md#details)'), expected);
  const removed = renderInline('[`log`](<' + path + '.md>)', (href) => {
    assert.equal(href, path + '.html');
    return null;
  });
  assert.equal(removed, '<code>log</code>');
});

test('reference headings have stable fragments and repeated headings have distinct ids', () => {
  const html = renderMarkdown('# GroebnerBasis\n\n## Basic Examples\n\n## Basic Examples');
  assert.match(html, /<h1 id="groebnerbasis">GroebnerBasis<\/h1>/);
  assert.match(html, /<h2 id="basic-examples">Basic Examples<\/h2>/);
  assert.match(html, /<h2 id="basic-examples-1">Basic Examples<\/h2>/);
});

test('renderMarkdown renders headings, lists, code fences and paragraphs', () => {
  const md = [
    '# acos',
    '',
    'A paragraph.',
    '',
    '- one',
    '- two',
    '',
    '```ts',
    'acos(1);',
    '```',
  ].join('\n');
  const html = renderMarkdown(md);
  assert.match(html, /<h1 id="acos">acos<\/h1>/);
  assert.match(html, /<p>A paragraph\.<\/p>/);
  assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  assert.match(html, /<pre><code class="language-ts">acos\(1\);/);
  assert.doesNotMatch(html, /<!--/, 'HTML comments are dropped');
});

test('pageHtmlPath maps a page file to its .html path under reference/exports/', () => {
  assert.equal(
    pageHtmlPath('trigonometry/trig-dispatch/a/acos.md'),
    'reference/exports/trigonometry/trig-dispatch/a/acos.html'
  );
  assert.equal(
    pageHtmlPath('trigonometry/trig-dispatch/index.md'),
    'reference/exports/trigonometry/trig-dispatch/index.html'
  );
});

test('published pages link to raw and encoded root paths only when the targets are published', () => {
  const out = scratch();
  const parents = ['arithmetic/arith-dispatch/a-l/log10.md', 'lie/(root)/a-w/quantumDimension.md'];
  const targets = ['matrix/(root)/d-l/log.md', 'algebra/(root)/q-t/quantumInteger.md'];
  const page = (index) => readFileSync(join(out, pageHtmlPath(parents[index])), 'utf8');
  try {
    renderFunctionPages(out, new Set([...parents, ...targets]));
    assert.ok(page(0).includes('href="../../../matrix/(root)/d-l/log.html"'));
    assert.ok(page(1).includes('href="../../../algebra/%28root%29/q-t/quantumInteger.html"'));
    renderFunctionPages(out, new Set(parents));
    assert.doesNotMatch(page(0), /href="[^"]*matrix\//);
    assert.doesNotMatch(page(1), /href="[^"]*algebra\//);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('renderFunctionPages writes one page per source file and maps names to paths', () => {
  const out = scratch();
  try {
    const { nameToHtml, pages } = renderFunctionPages(out);
    const sources = listFunctionPages();
    assert.equal(pages, sources.length);
    assert.ok(sources.includes('typed-function/(root)/b-p/buildSignature.md'));
    assert.ok(!sources.includes('parallel/MathWorkerPool.md'));
    assert.ok(!sources.includes('assembly/assembly-l-q/PI.md'));
    assert.ok(!sources.some((rel) => rel.startsWith('packages/')));
    assert.ok(!existsSync(join(out, 'reference', 'exports', 'assembly', 'PI.html')));
    for (const rel of sources) {
      assert.ok(
        readFileSync(join(out, 'reference', 'exports', rel.replace(/\.md$/, '.html')), 'utf8')
      );
    }
    assert.equal(
      nameToHtml.get('acos'),
      'reference/exports/trigonometry/trig-dispatch/a/acos.html'
    );
    assert.equal(nameToHtml.has('index'), false, 'the category index is not a function');
    // A rendered page links home and its category index.
    const acos = readFileSync(
      join(out, 'reference', 'exports', 'trigonometry', 'trig-dispatch', 'a', 'acos.html'),
      'utf8'
    );
    assert.match(acos, /href="\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/index\.html"/, 'links the site home');
    assert.match(acos, /href="\.\.\/index\.html"/, 'links the category index');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('a package lists one card per symbol and keeps all export names addressable', () => {
  const out = scratch();
  try {
    assert.equal(run(LANDING, [`--out=${out}`]).status, 0);
    // A page per indexed surface, slug = workspace key + subpath leaf.
    const indexHtml = readFileSync(join(out, 'index.html'), 'utf8');
    const slugs = [...indexHtml.matchAll(/href="functions\/([a-z0-9-]+\.html)"/g)].map((m) => m[1]);
    assert.equal(slugs.length, countsFromApiIndex().surfaces);
    assert.ok(slugs.includes('statistics.html'));
    assert.ok(!slugs.includes('statistics-kernels.html'));
    assert.ok(slugs.includes('parallel.html'));
    assert.ok(!slugs.includes('parallel-worker.html'));
    const parallel = readFileSync(join(out, 'functions', 'parallel.html'), 'utf8');
    for (const name of ['ComputePool', 'MathWorkerPool', 'chunkTyped', 'initializePool']) {
      assert.equal(parallel.split(`class="func-card" id="${name}"`).length - 1, 1, name);
    }
    for (const [name, instance] of [
      ['ComputePool', 'computePool'],
      ['MathWorkerPool', 'mathWorkerPool'],
      ['ThresholdDispatcher', 'thresholdDispatcher'],
    ]) {
      assert.equal(
        parallel.split(`href="../reference/exports/parallel/${name}.html"`).length - 1,
        1
      );
      assert.ok(parallel.includes(`class="alternate" id="${instance}"`));
      assert.ok(!parallel.includes(`id="${instance}" data-name=`));
      const html = readFileSync(join(out, 'reference/exports/parallel', name + '.html'), 'utf8');
      assert.ok(html.includes(`import { ${name} } from '@danielsimonjr/mathts-parallel'`));
      assert.ok(html.includes(`import { ${instance} } from '@danielsimonjr/mathts-parallel'`));
      assert.match(html, /Shared instance/);
      assert.match(html, /<h2 id="examples">Examples/);
    }
    const slugSet = new Set(slugs);
    assert.equal(slugSet.size, slugs.length, 'one page per surface, no slug collisions');
    for (const file of slugSet) {
      assert.ok(readFileSync(join(out, 'functions', file), 'utf8').length > 100, file);
    }
    // The core surface page: entries carry the API index listing.
    const core = readFileSync(join(out, 'functions', 'core.html'), 'utf8');
    assert.match(core, /class="func-card"/);
    // A public name with a reference page is linked to exactly that page: cross-check
    // against the API index's own link set (second method, no module under test).
    const publicPages = publishedPagesFromApiIndex();
    const relLinks = [
      ...core.matchAll(
        /<div class="func-name"><a href="\.\.\/(reference\/exports\/[^"]+)">([^<]+)<\/a>/g
      ),
    ];
    assert.equal(
      relLinks.length,
      core.match(/class="func-card"/g).length,
      'every core card has a detail page'
    );
    assert.match(core, /href="..\/reference\/exports\/core\/VERSION\.html">VERSION<\/a>/);
    assert.doesNotMatch(core, /VERSION\(…\)|See the API index and the package docs/);
    for (const [, href, name] of relLinks) {
      if (href.split('/').length === 4) {
        const page = readFileSync(join(out, href), 'utf8');
        assert.match(page, /<h1>[^<]+<\/h1>/, href);
        assert.ok(page.includes(`import { ${name} } from '@danielsimonjr/mathts-core'`), href);
        continue;
      }
      const mdTarget = href.replace(/^reference\/exports\//, '').replace(/\.html$/, '.md');
      assert.ok(publicPages.has(mdTarget), `${name} links a page the API index links`);
      const target = readFileSync(join(out, href), 'utf8');
      assert.ok(target.includes(`import { ${name} } from '@danielsimonjr/mathts-core'`), name);
    }
    const detail = (pkg, name) =>
      readFileSync(join(out, 'reference', 'exports', pkg, name + '.html'), 'utf8');
    assert.match(
      detail('assembly', 'fft'),
      /fft\(data: Float64Array, n: number, inverse: number\): void/
    );
    assert.match(detail('assembly', 'PI'), /PI\.value +\/\/ 3\.14159/);
    assert.doesNotMatch(detail('matrix', 'Matrix'), /new Matrix/);
    assert.match(detail('statistics', 'Covariance'), /Covariance\.fromDiagonal/);
    assert.match(detail('geometry', 'Rotation'), /Rotation\.identity/);
    assert.match(detail('parallel', 'MathWorkerPool'), /from '@danielsimonjr\/mathts-parallel'/);
    assert.match(detail('compat', 'addDependencies'), /createAdd/);
    assert.match(detail('core', 'Complex'), /new Complex\(re: number, im\?: number\)/);
    assert.match(detail('core', 'ObjectWrappingMap'), /plain object/);

    assert.match(detail('compat', 'factory'), /factory\(name, dependencies, create, meta\?\)/);
    assert.doesNotMatch(detail('compat', 'FunctionNode'), /evaluate\(scope/);
    assert.match(detail('compat', 'transpose'), /transpose\(x\)/);
    assert.match(detail('compat', 'dot'), /dot\(Array, Array\)/);
    assert.doesNotMatch(detail('compat', 'config'), /config\(options\)/);
    assert.match(detail('compat', 'config'), /config\(\)/);

    // No create* DI factory name in any package page (the audit examples at least).
    const banned = ['createAbs', 'createSin', 'createPow', 'createTranspose', 'createConstantNode'];
    const allPages = readdirSync(join(out, 'functions'));
    for (const file of allPages) {
      const text = readFileSync(join(out, 'functions', file), 'utf8');
      for (const name of banned) {
        assert.ok(!text.includes(name), `${file} carries ${name}`);
      }
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the site publishes only public function pages, category indexes and linked export descriptions', () => {
  const out = scratch();
  try {
    assert.equal(run(LANDING, [`--out=${out}`]).status, 0);
    const root = join(out, 'reference', 'exports');
    const rendered = [];
    const walk = (rel) => {
      for (const ent of readdirSync(join(root, rel.length ? rel : ''), { withFileTypes: true })) {
        const child = rel ? `${rel}/${ent.name}` : ent.name;
        if (ent.isDirectory()) walk(child);
        else rendered.push(child);
      }
    };
    walk('');
    // A listing alone is never a symbol reference. Every public destination
    // must give the reader a call or value, an import, and a worked example.
    for (const file of rendered) {
      if (file.endsWith('/index.html')) continue;
      const html = readFileSync(join(root, file), 'utf8');
      assert.match(
        html,
        /<div class="usage">(?:<p>)?<code class="call">[^<]+<\/code>.+?<\/p>/s,
        file
      );
      assert.match(html, /<h2 id="import">Import<\/h2>/, file);
      assert.match(html, /<h2 id="examples">Examples<\/h2>/, file);
      assert.match(html, /class="cell input"/, file);
      const related = html.match(/<ul class="related">(.*?)<\/ul>/s)?.[1] ?? '';
      const links = [...related.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(links).size, links.length, file);
    }
    const dedicated = new Set();
    for (const file of readdirSync(join(out, 'functions'))) {
      const page = readFileSync(join(out, 'functions', file), 'utf8');
      for (const match of page.matchAll(
        /class="func-name"><a href="\.\.\/reference\/exports\/([^"/]+\/[^"/]+\.html)"/g
      )) {
        dedicated.add(match[1]);
      }
    }
    assert.ok(dedicated.size > 0);
    assert.deepEqual(new Set(rendered.filter((f) => f.split('/').length === 2)), dedicated);
    assert.equal(new Set([...dedicated].map((f) => f.toLowerCase())).size, dedicated.size);
    // Check the descriptions against the actual page identity. Catch a misspelled
    // key, an unused entry or a shared name hiding a package-specific definition.
    const descriptions = JSON.parse(
      readFileSync(join(REPO, 'tools/function-pages/export-descriptions.json'), 'utf8')
    );
    const used = new Set();
    for (const file of dedicated) {
      const html = readFileSync(join(root, file), 'utf8');
      const name = html.match(/<h1>([^<]+)<\/h1>/)?.[1];
      assert.ok(name, file);
      const [slug, page] = file.split('/');
      const path = html.match(
        /\/blob\/main\/(docs\/reference\/exports\/[^"]+)">Page source \(Markdown\)<\/a>/
      )?.[1];
      assert.ok(path?.startsWith('docs/reference/exports/' + slug + '/'), file);
      assert.ok(path.endsWith('/' + page.replace(/\.html$/, '.md')), file);
      const md = readFileSync(join(REPO, path), 'utf8');
      assert.equal(md.split('\n')[0].trim(), '# ' + name, file);
      assert.ok(md.includes('import { ' + name + ' } from '), file);
      // Shared pages retain the descriptions of secondary exports too.
      const declarations = md
        .split(/^## /m)
        .filter((section) => /^(?:Import|Aliases|Other imports)\n/.test(section))
        .join('\n');
      for (const [, symbol, owner] of declarations.matchAll(
        /^import \{ (\S+) \} from '@danielsimonjr\/mathts-([^']+)';/gm
      )) {
        const scoped = (owner === 'wasm' ? 'assembly' : owner) + '/' + symbol;
        const key = Object.hasOwn(descriptions, scoped) ? scoped : symbol;
        if (!Object.hasOwn(descriptions, key)) continue;
        const text = descriptions[key];
        assert.ok(typeof text === 'string' && text.trim(), key);
        assert.ok(html.includes(`<p>${escapeHtml(text)}</p>`), file + ': ' + key);
        used.add(key);
      }
    }
    assert.deepEqual(
      Object.keys(descriptions).filter((key) => !used.has(key)),
      []
    );
    const renderedSet = new Set(
      rendered.filter((f) => !dedicated.has(f)).map((f) => f.replace(/\.html$/, '.md'))
    );
    const expected = publishedPagesFromApiIndex();
    // Every API-index-linked page renders, with the ancestor indexes its breadcrumb needs.
    assert.equal(renderedSet.size, expected.size);
    for (const rel of expected) assert.ok(renderedSet.has(rel), `${rel} was not rendered`);
    // The audit's internal-page examples stay out (create* DI factories, internal-only
    // helpers), whatever pages are still committed under docs/reference/exports/.
    for (const rel of [
      'arithmetic/arith-factories/c-1/createAbs.html',
      'trigonometry/trig-factories/c/createSin.html',
      'matrix/bridge/c/createTranspose.html',
      'core/factory-substrate/c-r/createCreateUnit.html',
    ]) {
      assert.ok(!existsSync(join(root, ...rel.split('/'))), `${rel} must not be built`);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('a published category index drops its entries for unpublished pages', () => {
  const out = scratch();
  try {
    assert.equal(run(LANDING, [`--out=${out}`]).status, 0);
    const indexHtml = readFileSync(
      join(out, 'reference', 'exports', 'arithmetic', 'arith-factories', 'index.html'),
      'utf8'
    );
    // The category's 28 create* DI factory pages are internal (not API-index-linked);
    // xgcd's page is public on the functions surface, so its entry stays.
    assert.doesNotMatch(indexHtml, /createAbs\.html/);
    assert.doesNotMatch(indexHtml, /createSin\.html/);
    assert.match(indexHtml, /xgcd\.html/, 'the public xgcd entry stays listed');
    // Every remaining entry links a published page.
    const published = publishedPagesFromApiIndex();
    for (const m of indexHtml.matchAll(/href="((?:c-1|c-2)\/[^"#]+\.html)"/g)) {
      assert.ok(
        published.has(`arithmetic/arith-factories/${m[1].replace(/\.html$/, '.md')}`),
        `entry ${m[1]} resolves to a published page`
      );
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('abs keeps its overloads, imports and authored examples with one link per related page', () => {
  const md = readFileSync(
    new URL('../../docs/reference/exports/arithmetic/arith-dispatch/a-l/abs.md', import.meta.url),
    'utf8'
  );
  const primary = { name: 'abs', specifier: '@danielsimonjr/mathts-arithmetic' };
  const variant = {
    name: 'abs',
    specifier: '@danielsimonjr/mathts-core',
    variant: true,
    signatures: ['abs(x: NumericScalar): NumericScalar'],
  };
  const { html, card } = renderFunctionSymbol(md, 'abs', 'MathTS Reference', (href) => href, [
    primary,
    primary,
    variant,
  ]);
  assert.equal(card.syntax, 'abs(x)');
  assert.equal(html.match(/<h2 id="see-also">/g)?.length, 1);
  assert.equal(html.match(/href="\.\.\/m-s\/sign.html"/g)?.length, 1);
  assert.equal(html.match(/href="\.\.\/m-s\/norm.html"/g)?.length, 1);
  assert.match(html, /<details><summary>TypeScript signatures \(\d+\)<\/summary>/);
  assert.ok(html.indexOf('class="call"') < html.indexOf('abs(a: number)'));
  assert.equal(html.split("import { abs } from '@danielsimonjr/mathts-arithmetic'").length, 2);
  assert.ok(html.includes("import { Complex, Fraction } from '@danielsimonjr/mathts-core';"));
  assert.ok(html.includes('Other packages'));
  assert.ok(html.includes('abs(x: NumericScalar): NumericScalar'));
  assert.equal(html.match(/class="cell output"/g)?.length, md.match(/\/\/ =>/g)?.length);
  assert.match(html, /In\[1\]:=<\/span><pre><code>abs\(-3\.5\);<\/code>/);
  assert.match(html, /Out\[1\]=<\/span><pre><code>3\.5<\/code>/);
});

test('example cells escape code and only display outputs when supplied', () => {
  assert.doesNotMatch(renderExample('console.log(x);'), /Out\[/);
  assert.match(renderExample('<script>', 'x < y', 3), /&lt;script&gt;.*Out\[3\]=.*x &lt; y/);
});

test('category aliases share one destination while retaining their own documented examples', () => {
  const out = mkdtempSync(join(tmpdir(), 'symbol-page-'));
  try {
    const base = 'matrix/operations/q-r/';
    const primary = pageHtmlPath(base + 'qrDelete.md');
    const alias = pageHtmlPath(base + 'qrdelete-2.md');
    renderFunctionPages(
      out,
      new Set([base + 'qrDelete.md', base + 'qrdelete-2.md']),
      new Map(),
      new Map([[alias, primary]])
    );
    const html = readFileSync(join(out, primary), 'utf8');
    assert.equal(existsSync(join(out, alias)), false);
    assert.ok(html.includes('qrdelete(Q, R, 0)'));
    assert.ok(html.includes('qrDelete(Q, R, 0)'));
    assert.doesNotMatch(html, /href="qr[Dd]elete(?:-2)?\.html"/);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    const index = readFileSync(join(out, pageHtmlPath('matrix/operations/index.md')), 'utf8');
    assert.equal(index.split('href="q-r/qrDelete.html"').length, 2);
    assert.ok(index.includes('<code>qrdelete</code>'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
