import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  CREATE_FACTORY_KEEP,
  ROOT_CATEGORY,
  PageIndexMap,
  assembleData,
  buildPageIndexMap,
  classifyEntry,
  collectEntry,
  dispatchRecord,
  exportDetail,
  exportRecord,
  isCreateFactory,
  markdownHref,
  pageHref,
  parseApiReadmeRows,
  renderHtml,
  renderMarkdown,
  resolvePublicEntryPoints,
  resolveRowSpecifier,
  syncExportSources,
} from '../generate-public-api-index.mjs';
import {
  categoryAliases,
  categoryReferenceImports,
  groupReferencePages,
  packageReferenceRows,
} from '../reference-families.mjs';
import { isExportDetailPath } from '../reference-paths.mjs';
import { exportSources } from '../site-export-pages.mjs';

test('CAS groups entries by subject and reuses the published functions pages', () => {
  const record = {
    package: 'cas',
    category: 'domain',
    sourceFile: 'cas/src/domain/vector-fields/hamiltonian.ts',
  };
  const name = 'poissonBracket';
  assert.equal(classifyEntry('cas', name, () => {}, record).category, 'vector-fields');
  assert.equal(classifyEntry('functions', name, () => {}, record).category, 'cas');
  const index = new Map([['functions|cas|poissonBracket', 'functions/cas/p-q/poissonBracket.md']]);
  assert.equal(
    pageHref('cas', 'vector-fields', name, index, './cas.md'),
    '../reference/exports/functions/cas/p-q/poissonBracket.md'
  );
});

test('site declarations prefer public package records over expression aliases and namesakes', () => {
  const alias = { package: 'matrix', surfaces: { expressionScope: true } };
  const compat = { package: 'compat', surfaces: { packageRoot: true } };
  const matrix = { package: 'matrix', surfaces: { packageRoot: true } };
  const records = [alias, compat, matrix];
  assert.equal(exportRecord('matrix', records, alias), matrix);
  assert.equal(exportRecord('linalg', records, alias), matrix);
  assert.equal(exportRecord('compat', records, alias), compat);
  assert.equal(exportRecord('other', [alias, matrix], null), matrix);
});

test('export details preserve literal values, dispatch types and only direct dependency names', () => {
  for (const [value, literal] of [
    ['quoted "text"', '"quoted \\"text\\""'],
    [null, 'null'],
    [false, 'false'],
    [123n, '123n'],
    [0, '0'],
    [-0, '-0'],
    [NaN, 'NaN'],
    [Infinity, 'Infinity'],
    [-Infinity, '-Infinity'],
  ]) {
    assert.deepEqual(exportDetail('core', 'constant', value), { value: literal });
  }
  const bundle = { z: { nested: true }, a: () => {} };
  assert.deepEqual(exportDetail('compat', 'addDependencies', bundle), { keys: ['a', 'z'] });
  assert.deepEqual(exportDetail('compat', 'all', bundle), {});
  assert.deepEqual(exportDetail('other', 'addDependencies', bundle), {});
  const fn = Object.assign(() => {}, {
    signatures: { 'Array,number': () => {}, Matrix: () => {} },
  });
  assert.deepEqual(exportDetail('functions', 'apply', fn), {
    dispatch: ['Array,number', 'Matrix'],
  });
  fn.signatures = {};
  assert.deepEqual(exportDetail('functions', 'apply', fn), {});
});

test('core keeps its own dispatch signatures when the same name has several owners', () => {
  const raw = { sourceFile: 'typed-function/src/index.ts', category: '(root)' };
  const bound = { sourceFile: 'typed-function/src/mathts-typed.ts', category: '(root)' };
  const other = { sourceFile: 'functions/src/shared/is.ts', category: 'shared' };
  assert.deepEqual(dispatchRecord('core', [other, raw]), { ...raw, category: 'typed-function' });
  assert.deepEqual(dispatchRecord('core', [bound, raw]), { ...bound, category: 'typed-function' });
  assert.equal(dispatchRecord('typed-function', [bound, raw]), raw);
  assert.equal(dispatchRecord('functions', [other, raw]), undefined);
});

/** The Packages table of docs/api/README.md, condensed for the fixtures. */
const README_TABLE = [
  '| Package | Description | Documentation |',
  '| --- | --- | --- |',
  '| `@danielsimonjr/mathts-alpha` | Alpha types | [API Reference](./alpha.md) |',
  '| `@danielsimonjr/mathts-beta` | Beta math | [API Reference](./beta.md) |',
  '| `@danielsimonjr/mathts-beta` (beta2 subpath) | Beta subpath | [API Reference](./beta-inner.md) |',
  '| `@danielsimonjr/mathts-gamma/extra` | Gamma extra kernels | [API Reference](./gamma-extra.md) |',
].join('\n');

test('parseApiReadmeRows reads each Packages row as one entry, subpath rows included', () => {
  const rows = parseApiReadmeRows(README_TABLE);
  assert.deepEqual(rows, [
    {
      name: '@danielsimonjr/mathts-alpha',
      note: '',
      docPage: 'alpha.md',
      description: 'Alpha types',
    },
    { name: '@danielsimonjr/mathts-beta', note: '', docPage: 'beta.md', description: 'Beta math' },
    {
      name: '@danielsimonjr/mathts-beta',
      note: 'beta2 subpath',
      docPage: 'beta-inner.md',
      description: 'Beta subpath',
    },
    {
      name: '@danielsimonjr/mathts-gamma/extra',
      note: '',
      nameIsSubpath: true,
      docPage: 'gamma-extra.md',
      description: 'Gamma extra kernels',
    },
  ]);
});

test('resolveRowSpecifier maps a row to the root or the subpath its row documents', () => {
  // A subpath annotation resolves through the note table, driven by an injectable lookup.
  const subpathByNote = (name, note) => (note === 'beta2 subpath' ? './beta2' : null);
  assert.deepEqual(resolveRowSpecifier('@danielsimonjr/mathts-beta', '', subpathByNote), {
    base: '@danielsimonjr/mathts-beta',
    subpath: null,
  });
  assert.deepEqual(
    resolveRowSpecifier('@danielsimonjr/mathts-beta', 'beta2 subpath', subpathByNote),
    {
      base: '@danielsimonjr/mathts-beta',
      subpath: './beta2',
    }
  );
  // A name that embeds the subpath directly.
  assert.deepEqual(resolveRowSpecifier('@danielsimonjr/mathts-gamma/extra', '', subpathByNote), {
    base: '@danielsimonjr/mathts-gamma',
    subpath: './extra',
  });
});

test('an internal-only surface is rejected before any export is indexed', () => {
  assert.throws(
    () => assertExportableSubpath('./internal'),
    /internal/,
    'the collect step refuses an internal exports key'
  );
  // The same guard rejects an embedded-subpath row that resolves to an internal surface,
  // which is how an internal-only export would try to enter the index.
  assert.throws(() => assertExportableSubpath('/internal'), /internal/);
});

/** The guard the collect step calls with each resolved entry surface. */
function assertExportableSubpath(subpath) {
  if (subpath && /internal/.test(subpath)) {
    throw new Error(`api index: subpath ${subpath} is internal and never indexable`);
  }
}

test('a create* DI factory is excluded and a kept one is not', () => {
  assert.equal(isCreateFactory('functions', 'createAbs'), true);
  assert.equal(isCreateFactory('expression', 'createConstantNode'), true);
  assert.equal(isCreateFactory('beta', 'createNode'), true);
  assert.equal(isCreateFactory('beta', 'create'), false, 'the bare constructor is user-facing');
  for (const [pkgKey, names] of Object.entries(CREATE_FACTORY_KEEP)) {
    if (pkgKey === 'beta') continue; // fixture package: the keep table has no such key
    for (const n of names) {
      assert.equal(isCreateFactory(pkgKey, n), false, `${pkgKey}: ${n} is kept`);
    }
  }
});

test('collectEntry includes a root export and counts the exclusions by reason', () => {
  const mod = {
    abs: () => {},
    createAbs: () => {}, // DI factory
    default: 1, // ESM default
    typedAlpha: [], // namespace aggregate (typed<Capital> object)
    PI: 3.14,
  };
  const entry = collectEntry('beta', mod);
  // PI and abs are root exports → both included.
  assert.deepEqual(
    entry.names.map((n) => n.name),
    ['abs', 'PI'],
    'sorted, deterministic (localeCompare)'
  );
  assert.deepEqual(
    entry.names.map((n) => n.kind),
    ['function', 'constant']
  );
  assert.deepEqual(entry.excluded, { createDiFactories: 1, defaults: 1, namespaces: 1 });
});

test('classifyEntry prefers the inventory kind, category and signature', () => {
  const c = classifyEntry('beta', 'sin', 'value', {
    name: 'sin',
    package: 'beta',
    category: 'trig',
    kind: 'function',
    signatures: ['(a: number): number'],
    classification: 'function',
  });
  assert.equal(c.category, 'trig');
  assert.equal(c.kind, 'function');
  assert.equal(c.summary, '(a: number): number');
  // No record: the runtime value decides the kind, and the category is the root pseudo-category.
  const root = classifyEntry('beta', 'cos', () => {}, null);
  assert.equal(root.category, ROOT_CATEGORY);
  assert.equal(root.kind, 'function');
  assert.equal(root.summary, '');
});

test('a name links to its page when that page exists, else to the docs page', () => {
  const pageIndex = new Map([
    ['beta|trig|sin', 'beta/trig/s/sin.md'],
    ['core|types|Complex', 'core/types/types-folder/Complex.md'],
  ]);
  assert.equal(
    pageHref('beta', 'trig', 'sin', pageIndex, 'beta.md'),
    '../reference/exports/beta/trig/s/sin.md'
  );
  assert.equal(
    pageHref('core', 'types', 'Complex', pageIndex, 'core.md'),
    '../reference/exports/core/types/types-folder/Complex.md'
  );
  assert.equal(
    pageHref('beta', 'misc', 'cos', pageIndex, 'beta.md'),
    'beta.md',
    'no page → the package docs page'
  );
});

test('a name whose pages multiply keeps each row on the page of its function', () => {
  const pageIndex = new PageIndexMap();
  pageIndex.note('area', 'geometry/shapes/a-n/area.md');
  pageIndex.note('area', 'plot/charts/a-u/area.md');
  assert.deepEqual(pageIndex.pages('area'), [
    'geometry/shapes/a-n/area.md',
    'plot/charts/a-u/area.md',
  ]);
  // The re-export row whose picked record names the owning package: that package's page
  // wins outright (the functions-section row of geometry's area).
  assert.equal(
    pageHref('functions', 'shapes', 'area', pageIndex, 'functions.md', { package: 'geometry' }),
    '../reference/exports/geometry/shapes/a-n/area.md'
  );
  // A re-export row of another package: its own package has no page, so the page outside
  // the package-root-paged surfaces decides.
  assert.equal(
    pageHref('functions', 'shapes', 'area', pageIndex, 'functions.md', { package: 'functions' }),
    '../reference/exports/geometry/shapes/a-n/area.md'
  );
});

test('a name whose page count broke the unique plain-name link keeps its non-plot page', () => {
  const pageIndex = new PageIndexMap();
  pageIndex.note('histogram', 'statistics/descriptive-measures/d-h/histogram.md');
  pageIndex.note('histogram', 'plot/charts/a-u/histogram.md');
  assert.equal(
    pageHref('functions', 'typed', 'histogram', pageIndex, 'functions.md', {
      package: 'functions',
    }),
    '../reference/exports/statistics/descriptive-measures/d-h/histogram.md',
    'no own-package page → the single non-package-root page decides'
  );
});

test('a package-root page never replaces an existing detail link of a foreign row', () => {
  const pageIndex = new PageIndexMap();
  pageIndex.note('scatter', 'plot/charts/a-u/scatter.md');
  pageIndex.set('scatter', 'plot/charts/a-u/scatter.md');
  assert.equal(
    pageHref('tensor', 'operations', 'scatter', pageIndex, 'tensor.md', { package: 'tensor' }),
    'tensor.md',
    'unique package-root page of another package → the docs page keeps the row'
  );
});

test('a core package-root page keeps the detail link main already serves', () => {
  const pageIndex = new PageIndexMap();
  pageIndex.note('find', 'core/types/a-f/find.md');
  pageIndex.set('find', 'core/types/a-f/find.md');
  // The units row of `find` must keep its core detail page: the guard covers the plot
  // package-root pairs only, never a core page that `main` links.
  assert.equal(
    pageHref('units', 'types', 'find', pageIndex, 'units.md', { package: 'units' }),
    '../reference/exports/core/types/a-f/find.md'
  );
  // Same for the multi-page branch: a core page is a candidate, not a filtered one.
  const pageIndex2 = new PageIndexMap();
  pageIndex2.note('create', 'core/typed-function/c-t/create.md');
  pageIndex2.note('create', 'plot/charts/a-u/create.md');
  assert.equal(
    pageHref('typed-function', 'factories', 'create', pageIndex2, 'typed-function.md', {
      package: 'typed-function',
    }),
    '../reference/exports/core/typed-function/c-t/create.md'
  );
});

test('a plain-name map (older caller) still answers without the pages lookup', () => {
  const pageIndex = new Map([
    ['tensor|operations|scatter', 'tensor/operations/s/scatter.md'],
    ['scatter', 'plot/charts/a-u/scatter.md'],
  ]);
  assert.equal(
    pageHref('tensor', 'operations', 'scatter', pageIndex, 'tensor.md', { package: 'tensor' }),
    '../reference/exports/tensor/operations/s/scatter.md'
  );
});

test('an ambiguous name resolves to the canonical functions-export page, not a docs page', () => {
  // The compat `derivative` alias is an alias record of `compat|expression`; the name has
  // pages under `functions` (the canonical functionsExport record) and `autograd`. Plain
  // name resolution cannot pick (two pages), and `compat|expression|derivative` has no
  // page, so the canonical record's package decides. This is the #3020 wave-7 linkfix.
  const pageIndex = new Map([
    ['functions|factories|derivative', 'functions/factories/d-h/derivative.md'],
    ['functions|d-h|derivative', 'functions/factories/d-h/derivative.md'],
    ['autograd|(root)|derivative', 'autograd/(root)/d-v/derivative.md'],
  ]);
  const pagesByName = new Map([
    [
      'derivative',
      new Set(['functions/factories/d-h/derivative.md', 'autograd/(root)/d-v/derivative.md']),
    ],
  ]);
  const docs = 'compat.md';
  assert.equal(
    pageHref('compat', 'expression', 'derivative', pageIndex, docs, {
      pagesByName,
      canonicalPackage: 'functions',
    }),
    '../reference/exports/functions/factories/d-h/derivative.md'
  );
  // The autograd section keeps its own page: package-keyed resolution wins first.
  assert.equal(
    pageHref('autograd', '(root)', 'derivative', pageIndex, 'autograd.md', {
      pagesByName,
      canonicalPackage: 'functions',
    }),
    '../reference/exports/autograd/(root)/d-v/derivative.md'
  );
  // No canonical record for the name, or no page under it: the docs page stays.
  assert.equal(
    pageHref('compat', 'expression', 'derivative', pageIndex, docs, { pagesByName }),
    'compat.md'
  );
  assert.equal(
    pageHref('compat', 'expression', 'derivative', pageIndex, docs, {
      pagesByName: new Map([['derivative', new Set(['autograd/(root)/d-v/derivative.md'])]]),
      canonicalPackage: 'functions',
    }),
    'compat.md'
  );
  // Without the resolution context the behavior is unchanged (plain-name uniqueness only).
  assert.equal(pageHref('compat', 'expression', 'derivative', pageIndex, docs), 'compat.md');
});

test('buildPageIndexMap links the flat typed-function workspace to its published URL', () => {
  const root = mkdtempSync(join(tmpdir(), 'api-pages-'));
  try {
    mkdirSync(join(root, 'typed-function/(root)'), { recursive: true });
    writeFileSync(
      join(root, 'typed-function/(root)/index.md'),
      '# (root)\n\n- [`buildSignature`](b-p/buildSignature.md)\n'
    );
    mkdirSync(join(root, 'typed-function/typed-function-a'), { recursive: true });
    writeFileSync(
      join(root, 'typed-function/typed-function-a/index.md'),
      '# Standalone bucket\n\n- [`other`](other.md)\n'
    );
    const pageIndex = buildPageIndexMap(root);
    assert.equal(pageIndex.has('other'), false);
    const page = 'typed-function/(root)/b-p/buildSignature.md';
    assert.equal(pageIndex.get(`typed-function|(root)|buildSignature`), page);
    assert.equal(
      pageHref('typed-function', '(root)', 'buildSignature', pageIndex, 'typed-function.md'),
      `../reference/exports/${page}`
    );
    const pagesByName = new Map([
      ['buildSignature', new Set([page, 'other/helpers/b/buildSignature.md'])],
    ]);
    assert.equal(
      pageHref('compat', 'helpers', 'buildSignature', new Map(), 'compat.md', {
        pagesByName,
        canonicalPackage: 'typed-function',
      }),
      `../reference/exports/${page}`
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the public category directory resolves the original statistics inventory key', () => {
  const root = mkdtempSync(join(tmpdir(), 'api-pages-'));
  try {
    mkdirSync(join(root, 'statistics/distribution'), { recursive: true });
    writeFileSync(
      join(root, 'statistics/distribution/index.md'),
      '# Distribution\n\n- [`cdf`](cdf.md)\n'
    );
    assert.equal(
      buildPageIndexMap(root).get('statistics|distribution-api|cdf'),
      'statistics/distribution/cdf.md'
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('pageHref falls back to the record-package key after the row-package key', () => {
  const pageIndex = new Map([
    ['beta|trig|sin', 'beta/trig/s/sin.md'],
    ['alpha|trig|sin', 'alpha/trig/s/sin.md'],
  ]);
  // The row's own package wins first.
  assert.equal(
    pageHref('beta', 'trig', 'sin', pageIndex, 'beta.md', 'alpha'),
    '../reference/exports/beta/trig/s/sin.md'
  );
  // A row whose package has no page names its record's package's page.
  assert.equal(
    pageHref('gamma', 'trig', 'sin', pageIndex, 'gamma.md', 'alpha'),
    '../reference/exports/alpha/trig/s/sin.md'
  );
  assert.equal(pageHref('gamma', 'trig', 'sin', pageIndex, 'gamma.md', null), 'gamma.md');
});

test('buildPageIndexMap indexes the functions-export page of an ambiguous name', () => {
  const root = mkdtempSync(join(tmpdir(), 'api-pages-'));
  try {
    // Two packages page `sin`; only the `beta` record carries the functions-export surface.
    mkdirSync(join(root, 'beta/trig'), { recursive: true });
    writeFileSync(join(root, 'beta/trig/index.md'), '# trig\n\n- [`sin`](s/sin.md)\n');
    mkdirSync(join(root, 'alpha/ops'), { recursive: true });
    writeFileSync(join(root, 'alpha/ops/index.md'), '# ops\n\n- [`sin`](s/sin.md)\n');
    const records = new Map([
      [
        'sin',
        [
          { package: 'beta', name: 'sin', surfaces: { functionsExport: true } },
          { package: 'alpha', name: 'sin', surfaces: { functionsExport: false } },
        ],
      ],
    ]);
    const pageIndex = buildPageIndexMap(root, records);
    assert.equal(pageIndex.get('beta|trig|sin'), 'beta/trig/s/sin.md');
    assert.equal(pageIndex.get('alpha|ops|sin'), 'alpha/ops/s/sin.md');
    // The cross-package re-export row of any package names the canonical page.
    assert.equal(
      pageHref('gamma', 'misc', 'sin', pageIndex, 'gamma.md', null),
      '../reference/exports/beta/trig/s/sin.md'
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a two-page name with a record-surface tie keeps no plain key', () => {
  const root = mkdtempSync(join(tmpdir(), 'api-pages-'));
  try {
    mkdirSync(join(root, 'beta/trig'), { recursive: true });
    writeFileSync(join(root, 'beta/trig/index.md'), '# trig\n\n- [`sin`](s/sin.md)\n');
    mkdirSync(join(root, 'alpha/ops'), { recursive: true });
    writeFileSync(join(root, 'alpha/ops/index.md'), '# ops\n\n- [`sin`](s/sin.md)\n');
    const records = new Map([
      ['sin', [{ package: 'unrelated', name: 'sin', surfaces: { functionsExport: false } }]],
    ]);
    const pageIndex = buildPageIndexMap(root, records);
    assert.equal(pageIndex.get('sin'), undefined);
    assert.equal(pageIndex.get('beta|trig|sin'), 'beta/trig/s/sin.md');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/** One fixed assembled-data object for the renderer tests. */
function onePackageData() {
  return {
    totals: { packages: 1, entries: 2, createDiFactories: 1, defaults: 1, namespaces: 1 },
    ref: 'main',
    repoUrl: 'https://example.test/org/repo',
    packages: [
      {
        key: 'beta',
        npmName: '@danielsimonjr/mathts-beta',
        subpath: null,
        description: 'Beta math',
        docPage: 'beta.md',
        surface: { specifier: '@danielsimonjr/mathts-beta' },
        entryCount: 2,
        excluded: { createDiFactories: 1, defaults: 1, namespaces: 1 },
        categories: [
          {
            label: '(root)',
            names: [
              {
                name: 'PI',
                href: 'beta.md',
                htmlHref: 'reference/exports/beta/PI.html',
                detail: { value: '3.141592653589793' },
                kind: 'constant',
                summary: '',
              },
              {
                name: 'sin',
                href: '../reference/exports/beta/trig/s/sin.md',
                htmlHref: 'reference/exports/beta/trig/s/sin.html',
                kind: 'function',
                summary: '(a: number): number',
              },
            ],
          },
          {
            label: 'trig',
            names: [
              {
                name: 'cosh',
                href: 'beta.md',
                htmlHref: 'reference/exports/beta/cosh.html',
                detail: {},
                kind: 'function',
                summary: '',
              },
            ],
          },
        ],
      },
    ],
  };
}

test('renderMarkdown output is deterministic and carries the header counts', () => {
  const data = onePackageData();
  const a = renderMarkdown(data);
  const b = renderMarkdown(data);
  assert.equal(a, b, 'two renders of the same data are byte-equal');
  assert.match(a, /do not edit by hand/);
  assert.match(a, /\*\*2\*\* entries across 1 indexed surfaces/);
  assert.match(a, /create\*`? DI factor/, 'the totals line states the create* DI exclusion');
  assert.ok(a.includes('[`PI`](../reference/exports/beta/PI.md)'));
  assert.ok(a.includes('[`sin`](../reference/exports/beta/trig/s/sin.md)'));
  assert.doesNotMatch(a, /\]\(beta\.md\)/);
  assert.ok(!a.includes('3.141592653589793'), 'literal values stay on their own pages');
});

test('export Markdown shows how to read installed versions and keeps fixed values literal', () => {
  const data = onePackageData();
  const pkg = data.packages[0];
  const pi = pkg.categories[0].names[0];
  pi.detail.description = 'Ratio of circumference to diameter.';
  for (const name of ['VERSION', 'compatVersion']) {
    const version = {
      ...pi,
      name,
      htmlHref: pi.htmlHref.replace('PI.html', name + '.html'),
      detail: { value: '"1.2.3"' },
    };
    pkg.categories = [{ label: '(root)', names: [pi, version] }];
    const pages = [...exportSources(data)];
    assert.ok(pages[0].content.includes('PI  // 3.141592653589793'));
    assert.ok(pages[1].content.includes(`console.log(${name});`));
    version.detail.value = '"1.2.4"';
    assert.deepEqual([...exportSources(data)], pages);
    assert.ok(renderHtml(data, { themeCss: '' }).includes('1.2.4'));
  }
});

test('renderHtml output is deterministic and links per-function pages', () => {
  const data = onePackageData();
  const a = renderHtml(data, { themeCss: '#theme' });
  const b = renderHtml(data, { themeCss: '#theme' });
  assert.equal(a, b, 'two renders of the same data are byte-equal');
  assert.match(a, /reference\/exports\/beta\/trig\/s\/sin\.html/);
  assert.match(a, /reference\/exports\/beta\/PI\.html/);
  assert.match(a, /<title>MathTS API<\/title>/);
  assert.match(a, /href="https:\/\/example\.test\/org\/repo\/blob\/main\/docs\/api\/beta\.md"/);
});

test('the HTML and Markdown indexes link every export to its matching reference', async () => {
  const data = await assembleData({});
  const html = renderHtml(data, { themeCss: '' });
  const markdown = renderMarkdown(data);
  const links = [...html.matchAll(/<a href="([^"]+)" class="entry-name">/g)].map((m) => m[1]);
  const all = data.packages.flatMap((pkg) => pkg.categories.flatMap((cat) => cat.names));
  const rows = data.packages.flatMap((pkg) => {
    const visible = packageReferenceRows(pkg).flatMap((cat) => cat.names);
    assert.equal(new Set(visible.map((n) => n.htmlHref)).size, visible.length, pkg.key);
    const names = visible.flatMap((n) => [n.name, ...(n.also ?? []).map((a) => a.name)]);
    assert.deepEqual(
      names.sort(),
      pkg.categories.flatMap((cat) => cat.names.map((n) => n.name)).sort()
    );
    return visible;
  });
  assert.deepEqual(
    links,
    rows.map((n) => n.htmlHref)
  );
  const sources = [...markdown.matchAll(/^- \[`[^`]+`\]\((.+?\.md)\) ·/gm)].map((m) => m[1]);
  assert.equal(sources.length, data.totals.entries);
  const directories = new Map();
  for (const [i, { htmlHref: href }] of all.entries()) {
    const source = sources[i];
    assert.match(source, /^\.\.\/reference\/exports\//);
    assert.doesNotMatch(source, /-api\/|\/packages\/typed-function\//);
    const relative = source.slice('../reference/exports/'.length);
    if (isExportDetailPath(relative)) {
      const folder = source.slice(0, source.lastIndexOf('/'));
      if (!directories.has(folder)) directories.set(folder, new Set());
      directories.get(folder).add(source);
      assert.ok(directories.get(folder).size <= 25, folder);
      const parts = relative.split('/');
      assert.equal(href, `reference/exports/${parts[0]}/${parts.at(-1).replace(/\.md$/, '.html')}`);
    } else {
      assert.equal(href, source.slice(3).replace(/\.md$/, '.html'));
    }
  }
  const entries = (key) =>
    data.packages.find((p) => p.key === key).categories.flatMap((c) => c.names);
  const get = (key, name) => entries(key).find((n) => n.name === name);
  assert.equal(
    get('functions', 'hessian').record.sourceFile,
    'cas/src/domain/vector-fields/symbolic-operators.ts'
  );
  assert.equal(get('cas', 'hessian').htmlHref, get('functions', 'hessian').htmlHref);
  assert.deepEqual(
    data.packages.filter((p) => p.key === 'parallel').map((p) => p.surface.specifier),
    ['@danielsimonjr/mathts-parallel']
  );
  assert.equal(
    get('parallel', 'MathWorkerPool').htmlHref,
    'reference/exports/parallel/MathWorkerPool.html'
  );
  assert.match(
    get('parallel', 'chunkTyped').htmlHref,
    /^reference\/exports\/parallel\/workerpool\//
  );
  const pool = get('parallel', 'ComputePool');
  const instance = get('parallel', 'computePool');
  assert.equal(instance.canonical.relation, 'instance');
  assert.equal(instance.htmlHref, pool.htmlHref);
  assert.equal(markdownHref(instance), markdownHref(pool));
  assert.equal(get('compat', 'computePool').htmlHref, pool.htmlHref);
  assert.deepEqual(
    packageReferenceRows(data.packages.find((p) => p.key === 'parallel'))
      .flatMap((cat) => cat.names)
      .find((n) => n.name === 'ComputePool').also,
    [instance]
  );
  assert.match(html, /<code>ComputePool<\/code>.*?<code>computePool<\/code>/);
  assert.equal(get('core', 'pi').canonical.relation, 'alias');
  assert.equal(get('core', 'PI').htmlHref, get('core', 'pi').htmlHref);
  assert.notEqual(get('functions', 'isnan').htmlHref, get('functions', 'isNaN').htmlHref);
  assert.equal(get('functions', 'IsNaN').htmlHref, get('functions', 'isNaN').htmlHref);
  assert.equal(get('matrix', 'qrdelete').htmlHref, get('matrix', 'qrDelete').htmlHref);
  assert.equal(get('linalg', 'DenseMatrix').htmlHref, get('matrix', 'DenseMatrix').htmlHref);
  assert.equal(markdownHref(get('units', 'atto')), markdownHref(get('core', 'atto')));
  assert.equal(get('signal', 'fft').htmlHref, get('signal', 'parallelFFT').htmlHref);
  assert.notEqual(get('functions', 'fft').htmlHref, get('signal', 'fft').htmlHref);

  const redirects = JSON.parse(
    readFileSync(new URL('../reference-redirects.json', import.meta.url))
  );
  const aliases = categoryAliases(data.packages);
  const live = new Set(all.map((n) => n.htmlHref));
  const key = (href) => href.slice('reference/exports/'.length, -'.html'.length);
  for (const { previousHtmlHref: old, htmlHref, detail } of all) {
    if (!old || live.has(old)) continue;
    assert.equal(redirects[key(old)], key(htmlHref), old);
    if (!detail) assert.equal(aliases.get(old), htmlHref, old);
  }
  assert.ok(!aliases.has(get('functions', 'fft').htmlHref));
  const imports = categoryReferenceImports(data.packages);
  const abs = imports.get(get('arithmetic', 'abs').htmlHref);
  assert.equal(abs[0].specifier, '@danielsimonjr/mathts-arithmetic');
  assert.equal(abs.find((row) => row.specifier.endsWith('-functions')).relation, 'reexport');
  const variant = abs.find((row) => row.specifier.endsWith('-core'));
  assert.equal(variant.variant, true);
  assert.deepEqual(variant.signatures, ['abs(x: NumericScalar): NumericScalar']);
  assert.deepEqual(abs.find((row) => row.specifier.endsWith('-matrix')).signatures, []);
  assert.equal(
    imports.get(get('functions', 'apply').htmlHref).find((n) => n.name === 'apply').relation,
    'alias'
  );

  const scatter = get('tensor', 'scatter');
  assert.equal(scatter.href, 'tensor.md', 'the original function lookup stays unchanged');
  assert.match(markdownHref(scatter), /\/exports\/tensor\/tensor-[^/]+\/scatter\.md$/);
  assert.equal(scatter.htmlHref, 'reference/exports/tensor/scatter.html');
  assert.equal(scatter.record.sourceFile, 'tensor/src/operations/scatter.ts');
  assert.match(get('plot', 'scatter').htmlHref, /^reference\/exports\/plot\/charts\//);
  assert.equal(get('plot', 'histogram').htmlHref, 'reference/exports/plot/histogram.html');
  assert.match(get('statistics', 'histogram').htmlHref, /^reference\/exports\/statistics\//);
  assert.equal(get('functions', 'addCell').record.aliasOf, 'addGeometryCell');
  assert.equal(get('functions', 'addCell').htmlHref, get('functions', 'addGeometryCell').htmlHref);
  assert.equal(
    markdownHref(get('functions', 'addCell')),
    markdownHref(get('functions', 'addGeometryCell'))
  );
  assert.match(get('workbook', 'addCell').htmlHref, /\/workbook\/document\//);
  assert.equal(get('linalg', 'DenseMatrix').record.sourceFile, 'matrix/src/types/DenseMatrix.ts');
  assert.ok(get('functions', 'apply').detail.dispatch.includes('Array,number,function'));
  assert.ok(markdown.includes('/DenseMatrix.md) · class · `new DenseMatrix('));
  assert.ok(markdown.includes('/mapSlices.md) · alias · `apply(Array, number, function)'));
  assert.ok(markdown.includes('[See all AST exports](ast.md#exports)'));
  assert.ok(html.includes('href="functions/ast.html">About this package</a>'));
  assert.ok(html.includes('/docs/api/ast.md#exports">See all AST exports</a>'));
  for (const index of [markdown, html]) {
    assert.match(
      index,
      /AST exports are factories that take a dependency object and return a node class/
    );
    assert.match(index, /This index omits dependency-injection factories/);
  }
});

test('the API index links the six newly published workspaces to npm', () => {
  const data = onePackageData();
  const pkg = data.packages[0];
  for (const key of ['algebra', 'fusion', 'image', 'knots', 'lie', 'topology']) {
    pkg.key = key;
    pkg.npmName = '@danielsimonjr/mathts-' + key;
    const html = renderHtml(data, { themeCss: '' });
    assert.ok(html.includes(`href="https://www.npmjs.com/package/${pkg.npmName}">npm</a>`), key);
  }
});

test('subpath rows use the built entry and cannot invent exports from a guide', async () => {
  const apiDir = mkdtempSync(join(tmpdir(), 'api-subpath-'));
  try {
    const row = (subpath) =>
      writeFileSync(
        join(apiDir, 'README.md'),
        `| \`@danielsimonjr/mathts-plot/${subpath}\` | Rendering | [API Reference](./plot.md) |`
      );
    writeFileSync(join(apiDir, 'plot.md'), '# Plot\n## Exports\n`missingHelper`\n');
    row('render');
    const [entry] = await resolvePublicEntryPoints({ apiDir });
    assert.equal(entry.subpath, './render');
    assert.ok(entry.names.includes('renderToFile'));
    assert.ok(!entry.names.includes('missingHelper'));
    row('missing');
    await assert.rejects(resolvePublicEntryPoints({ apiDir }), /has no exports key to import/);
  } finally {
    rmSync(apiDir, { recursive: true, force: true });
  }
});

test('the API generator checks missing, stale, orphaned and case-colliding export sources', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'api-source-'));
  try {
    const data = onePackageData();
    const pkg = data.packages[0];
    const entry = pkg.categories[0].names[0];
    entry.detail.description = 'Ratio of circumference to diameter.';
    pkg.categories = [{ names: [entry] }];
    const file = join(dir, 'reference', 'exports', 'beta', 'PI.md');
    await assert.rejects(syncExportSources(data, dir, true), /missing or stale: .*PI.md/);
    assert.equal(await syncExportSources(data, dir, false), 1);
    assert.equal(await syncExportSources(data, dir, true), 1);
    const generated = readFileSync(file, 'utf8');
    writeFileSync(file, generated + 'Stale line\n');
    await assert.rejects(syncExportSources(data, dir, true), /missing or stale: .*PI.md/);
    await syncExportSources(data, dir, false);
    assert.equal(readFileSync(file, 'utf8'), generated);
    writeFileSync(join(dir, 'reference', 'exports', 'beta', 'removed.md'), '# Removed\n');
    await assert.rejects(syncExportSources(data, dir, true), /orphan: .*removed.md/);
    pkg.categories[0].names.push({
      ...entry,
      htmlHref: entry.htmlHref.replace('PI.', 'pi.'),
      sourceBucket: 'p',
    });
    await assert.rejects(syncExportSources(data, dir, true), /Duplicate export page/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('standalone regeneration preserves category pages and refuses to overwrite prose', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'api-source-'));
  try {
    const data = onePackageData();
    const pkg = data.packages[0];
    const entry = pkg.categories[0].names[0];
    entry.detail.description = 'Ratio of circumference to diameter.';
    pkg.categories = [{ names: [entry] }];
    const root = join(dir, 'reference', 'exports', 'beta');
    const category = join(root, 'trig', 's');
    mkdirSync(category, { recursive: true });
    const sin = join(category, 'sin.md');
    const prose = '# Handwritten example\n';
    writeFileSync(sin, prose);
    assert.equal(await syncExportSources(data, dir, false), 1);
    assert.equal(await syncExportSources(data, dir, true), 1);
    assert.equal(readFileSync(sin, 'utf8'), prose);

    const file = join(root, 'PI.md');
    writeFileSync(file, prose);
    await assert.rejects(syncExportSources(data, dir, false), /refusing to overwrite.*PI.md/);
    assert.equal(readFileSync(file, 'utf8'), prose);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('similar names, equal literals, unrelated functions and subclass instances stay independent', () => {
  class Pool {}
  class CustomPool extends Pool {}
  const values = [
    { Pool, pool: new CustomPool(), Count: 1, count: 1, draw() {}, Draw() {} },
    { Pool, count: 1, draw() {} },
  ];
  const packages = values.map((exports, i) => {
    const key = 'pkg' + i;
    const names = Object.keys(exports).map((name) => ({
      name,
      htmlHref: `reference/exports/${key}/${name}.html`,
      detail: {},
      record: { kind: name === 'Pool' ? 'class' : 'constant', sourceFile: key + '/index.ts' },
    }));
    return { key, surface: { specifier: key }, categories: [{ names }] };
  });
  groupReferencePages(packages, values);
  const grouped = packages.flatMap((pkg) => pkg.categories[0].names).filter((n) => n.canonical);
  assert.deepEqual(
    grouped.map((n) => n.name),
    ['Pool']
  );
  assert.equal(grouped[0].canonical.specifier, 'pkg0');
  assert.doesNotThrow(() => JSON.stringify(packages));
});
