import assert from 'node:assert/strict';
import test from 'node:test';
import type { Cell } from '@danielsimonjr/mathts-workbook';
import {
  SciEngRenderPool,
  buildDependencyGraphDot,
  renderDependencyGraph,
  renderInlineEquation,
  renderSciEngDiagram,
  sanitizeSvg,
  validatePng,
} from './diagram.mjs';
import {
  clearPreviewCache,
  disposePreviewWorker,
  preview,
  previewCacheStats,
  previewEquation,
} from './preview.mjs';

const SAMPLE_CELLS: Cell[] = [
  { id: 'eps0', type: 'code', content: '8.8541878128e-12' },
  { id: 'mu0', type: 'code', content: '1.25663706212e-6' },
  {
    id: 'cMaxwell',
    type: 'code',
    content: '1 / sqrt(eps0 * mu0)',
    dependsOn: ['eps0', 'mu0'],
  },
  {
    id: 'maxwellEq',
    type: 'equation',
    content: 'c = 1 / sqrt(epsilon_0 * mu_0)',
  },
  {
    id: 'checkMaxwell',
    type: 'test',
    content: 'abs(cMaxwell - 299792458) / 299792458 < 1e-6',
    dependsOn: ['cMaxwell'],
  },
];

const WATER_MOL = [
  'Water',
  '  SciEngJS',
  '',
  '  3  2  0  0  0  0  0  0  0  0999 V2000',
  '    0.0000    0.0000    0.0000 O   0  0  0  0  0  0  0  0  0  0  0  0',
  '    0.9572    0.0000    0.0000 H   0  0  0  0  0  0  0  0  0  0  0  0',
  '   -0.2399    0.9266    0.0000 H   0  0  0  0  0  0  0  0  0  0  0  0',
  '  1  2  1  0  0  0  0',
  '  1  3  1  0  0  0  0',
  'M  END',
].join('\n');

const SAMPLE_CAD = JSON.stringify({
  version: 1,
  model: {
    type: 'difference',
    children: [
      { type: 'cube', size: [20, 20, 10], center: true },
      { type: 'cylinder', height: 14, radius: 5, center: true, segments: 24 },
    ],
  },
});

test('sanitizeSvg and validatePng enforce strict security and size bounds', () => {
  const safeSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
    '<defs><path id="p1" d="M0 0 L10 10"/></defs><use xlink:href="#p1"/></svg>';
  assert.equal(sanitizeSvg(safeSvg), safeSvg);

  assert.throws(() => sanitizeSvg('<svg><script>alert(1)</script></svg>'), /disallowed/i);
  assert.throws(() => sanitizeSvg('<svg onload="alert(1)"></svg>'), /disallowed/i);
  assert.throws(
    () => sanitizeSvg('<svg><a href="javascript:alert(1)"><text>x</text></a></svg>'),
    /disallowed/i
  );
  assert.throws(
    () => sanitizeSvg('<svg><a xlink:href="https://evil.example/x"><text>x</text></a></svg>'),
    /disallowed/i
  );
  assert.throws(
    () => sanitizeSvg('<svg><foreignObject><div>hi</div></foreignObject></svg>'),
    /disallowed/i
  );
  assert.throws(
    () => sanitizeSvg('<svg><style>@import url("https://evil.example/a.css");</style></svg>'),
    /disallowed/i
  );
  assert.throws(
    () => sanitizeSvg('<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg></svg>'),
    /disallowed/i
  );
  assert.throws(() => sanitizeSvg('<div>not svg</div>'), /missing <svg>/i);

  assert.throws(() => validatePng(new Uint8Array(10)), /missing or exceeds/i);
  assert.throws(() => validatePng(new Uint8Array(32)), /valid PNG signature/i);
});

test('buildDependencyGraphDot validates identifiers and resists DOT injection', () => {
  const { dot, nodeCount, edgeCount } = buildDependencyGraphDot(SAMPLE_CELLS, {
    rankdir: 'LR',
    statusById: { cMaxwell: 'ok', checkMaxwell: 'pass' },
  });
  assert.equal(nodeCount, 5);
  assert.equal(edgeCount, 3);
  assert.match(dot, /rankdir=LR;/);
  assert.match(dot, /eps0 -> cMaxwell;/);
  assert.match(dot, /cMaxwell -> checkMaxwell;/);

  const plain = buildDependencyGraphDot(SAMPLE_CELLS, { annotate: false });
  assert.match(plain.dot, /^digraph deps \{/);
  assert.doesNotMatch(plain.dot, /fillcolor=/);

  assert.throws(
    () =>
      buildDependencyGraphDot([
        { id: 'bad" [URL="javascript:alert(1)"] //', type: 'code', content: '1' },
      ]),
    /Invalid cell identifier/i
  );
  assert.throws(
    () =>
      buildDependencyGraphDot([
        { id: 'okCell', type: 'code', content: '1', dependsOn: ['bad -> inject'] },
      ]),
    /Invalid dependency identifier/i
  );
});

test('inline equation rendering produces safe SVG and PNG with cache hits and rejects XSS', async () => {
  const pool = new SciEngRenderPool({ maxCacheEntries: 16 });
  try {
    await assert.rejects(renderInlineEquation('<svg onload="alert(1)" />', { pool }), /expected/i);

    const svgFirst = await renderInlineEquation('c = 1 / sqrt(epsilon_0 * mu_0)', {
      format: 'svg',
      pool,
    });
    assert.equal(svgFirst.format, 'svg');
    assert.equal(svgFirst.mime, 'image/svg+xml');
    assert.equal(svgFirst.cached, false);
    assert.match(svgFirst.data, /<svg[\s>]/);
    assert.doesNotMatch(svgFirst.data, /<script/i);

    const tCache = performance.now();
    const svgCached = await renderInlineEquation('c = 1 / sqrt(epsilon_0 * mu_0)', {
      format: 'svg',
      pool,
    });
    const cacheMs = performance.now() - tCache;
    assert.equal(svgCached.cached, true);
    assert.equal(svgCached.data, svgFirst.data);
    assert.ok(cacheMs < 25, `Expected near-instant cache hit, got ${cacheMs.toFixed(2)} ms`);

    const pngOut = await renderInlineEquation('sin(x)^2 + cos(x)^2 == 1', {
      format: 'png',
      scale: 2,
      pool,
    });
    assert.equal(pngOut.format, 'png');
    assert.equal(pngOut.mime, 'image/png');
    assert.match(pngOut.data, /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);
    const pngBytes = Buffer.from(pngOut.data.split(',')[1]!, 'base64');
    const info = validatePng(pngBytes);
    assert.ok(info.width > 0 && info.height > 0);
  } finally {
    await pool.dispose();
  }
});

test('renderDependencyGraph renders live workbook cells to SVG and PNG via SciEngJS Viz', async () => {
  const pool = new SciEngRenderPool({ maxCacheEntries: 16 });
  try {
    const svgGraph = await renderDependencyGraph(SAMPLE_CELLS, {
      format: 'svg',
      rankdir: 'LR',
      statusById: { eps0: 'ok', mu0: 'ok', cMaxwell: 'stale', checkMaxwell: 'pass' },
      pool,
    });
    assert.equal(svgGraph.format, 'svg');
    assert.equal(svgGraph.mime, 'image/svg+xml');
    assert.equal(svgGraph.nodeCount, 5);
    assert.equal(svgGraph.edgeCount, 3);
    assert.match(svgGraph.backend, /viz/i);
    assert.match(svgGraph.data, /<svg[\s>]/);
    assert.match(svgGraph.data, /cMaxwell/);

    const pngGraph = await renderDependencyGraph(SAMPLE_CELLS, {
      format: 'png',
      scale: 2,
      pool,
    });
    assert.equal(pngGraph.format, 'png');
    assert.equal(pngGraph.mime, 'image/png');
    assert.match(pngGraph.data, /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);
    const info = validatePng(Buffer.from(pngGraph.data.split(',')[1]!, 'base64'));
    assert.ok(info.width > 0 && info.height > 0);
  } finally {
    await pool.dispose();
  }
});

test('renderSciEngDiagram renders Graphviz DOT, chemistry (SMILES/MOL), and CAD offline', async () => {
  const pool = new SciEngRenderPool({ maxCacheEntries: 32 });
  try {
    // Custom Graphviz DOT
    const dotOut = await renderSciEngDiagram(
      {
        renderer: 'sciengjs',
        type: 'dot',
        source: 'digraph Flow { input -> solver -> plot; }',
        format: 'svg',
      },
      { pool }
    );
    assert.equal(dotOut.format, 'svg');
    assert.match(dotOut.data, /<svg[\s>]/);

    // External links in DOT output must be rejected by SVG sanitization
    await assert.rejects(
      renderSciEngDiagram(
        {
          renderer: 'sciengjs',
          type: 'dot',
          source: 'digraph ExternalLink { a [href="https://evil.example"]; }',
          format: 'svg',
        },
        { pool }
      ),
      /disallowed/i
    );

    // javascript: URLs are stripped by SciEngJS or rejected by sanitization (never emitted)
    const jsDot = await renderSciEngDiagram(
      {
        renderer: 'sciengjs',
        type: 'dot',
        source: 'digraph StripJs { a [URL="javascript:alert(1)"]; }',
        format: 'svg',
      },
      { pool }
    );
    assert.doesNotMatch(jsDot.data, /javascript:/i);

    // Chemistry: SMILES -> SVG & PNG (OpenChemLib)
    const smilesSvg = await renderSciEngDiagram(
      { renderer: 'sciengjs', type: 'smiles', source: 'CC(=O)Oc1ccccc1C(=O)O', format: 'svg' },
      { pool }
    );
    assert.equal(smilesSvg.format, 'svg');
    assert.match(smilesSvg.backend, /openchemlib/i);
    assert.match(smilesSvg.data, /<svg[\s>]/);

    const smilesPng = await renderSciEngDiagram(
      { renderer: 'sciengjs', type: 'smiles', source: 'CCO', format: 'png', scale: 2 },
      { pool }
    );
    assert.equal(smilesPng.format, 'png');
    assert.match(smilesPng.data, /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);

    // Chemistry: MOL -> SVG
    const molSvg = await renderSciEngDiagram(
      { renderer: 'sciengjs', type: 'mol', source: WATER_MOL, format: 'svg' },
      { pool }
    );
    assert.equal(molSvg.format, 'svg');
    assert.match(molSvg.data, /<svg[\s>]/);

    // CAD JSON -> SVG & JSON (Manifold-3D)
    const cadSvg = await renderSciEngDiagram(
      { renderer: 'sciengjs', type: 'cad', source: SAMPLE_CAD, format: 'svg' },
      { pool }
    );
    assert.equal(cadSvg.format, 'svg');
    assert.match(cadSvg.data, /<svg[\s>]/);

    const cadJson = await renderSciEngDiagram(
      { renderer: 'sciengjs', type: 'cad', source: SAMPLE_CAD, format: 'json' },
      { pool }
    );
    assert.equal(cadJson.format, 'json');
    const parsed = JSON.parse(cadJson.data) as { schema?: string; source?: string };
    assert.equal(parsed.source, 'cad');

    // Offline CAD PNG is honestly rejected with a clear message
    await assert.rejects(
      renderSciEngDiagram(
        { renderer: 'sciengjs', type: 'cad', source: SAMPLE_CAD, format: 'png' },
        { pool }
      ),
      /browser stage/i
    );

    // Warm worker reuse: all successful renders shared a single spawned worker!
    const stats = pool.stats();
    assert.equal(stats.workerSpawns, 1);
    assert.ok(stats.renders >= 6);
  } finally {
    await pool.dispose();
  }
});

test('SciEngRenderPool honors AbortSignal, recovers cleanly, and disposes without leaking', async () => {
  const pool = new SciEngRenderPool({ maxCacheEntries: 8 });
  try {
    // Pre-aborted signal rejects without spawning a worker
    const pre = new AbortController();
    pre.abort();
    await assert.rejects(
      renderInlineEquation('x^2 + 1', { pool, signal: pre.signal }),
      /cancelled/i
    );
    assert.equal(pool.stats().workerSpawns, 0);

    // Mid-flight abort terminates active worker and next render recovers cleanly
    const mid = new AbortController();
    const inFlight = renderSciEngDiagram(
      { type: 'dot', source: 'digraph A { n1 -> n2 -> n3; }', format: 'svg' },
      { pool, signal: mid.signal }
    );
    mid.abort();
    await assert.rejects(inFlight, /cancelled/i);

    const recovered = await renderSciEngDiagram(
      { type: 'dot', source: 'digraph B { x -> y; }', format: 'svg' },
      { pool }
    );
    assert.equal(recovered.format, 'svg');
    assert.match(recovered.data, /<svg[\s>]/);
  } finally {
    await pool.dispose();
  }
  assert.equal(pool.stats().workerAlive, false);
  await assert.rejects(renderInlineEquation('1 + 1', { pool }), /disposed/i);
});

test('SciEngRenderPool runs concurrent renders in parallel, coalesces duplicates, and isolates aborts', async () => {
  const pool = new SciEngRenderPool({ maxCacheEntries: 32, maxConcurrency: 4 });
  try {
    // Coalesce 3 concurrent identical uncached renders into a single SciEngJS render.
    const dupResults = await Promise.all([
      renderSciEngDiagram(
        { type: 'dot', source: 'digraph Coalesce { a -> b; }', format: 'svg' },
        { pool }
      ),
      renderSciEngDiagram(
        { type: 'dot', source: 'digraph Coalesce { a -> b; }', format: 'svg' },
        { pool }
      ),
      renderSciEngDiagram(
        { type: 'dot', source: 'digraph Coalesce { a -> b; }', format: 'svg' },
        { pool }
      ),
    ]);
    assert.equal(dupResults[0].data, dupResults[1].data);
    assert.equal(dupResults[0].data, dupResults[2].data);
    assert.equal(pool.stats().renders, 1);
    assert.equal(pool.stats().hits, 2);
    assert.equal(pool.stats().workerSpawns, 1);

    // Aborting one concurrent job does not disrupt a sibling in-flight job.
    const abortOne = new AbortController();
    const cancelled = renderSciEngDiagram(
      { type: 'dot', source: 'digraph CancelMe { x -> y; }', format: 'svg' },
      { pool, signal: abortOne.signal }
    );
    const sibling = renderSciEngDiagram(
      { type: 'dot', source: 'digraph KeepMe { p -> q; }', format: 'svg' },
      { pool }
    );
    abortOne.abort();
    await assert.rejects(cancelled, /cancelled/i);
    const siblingOut = await sibling;
    assert.match(siblingOut.data, /<svg[\s>]/);
    assert.equal(pool.stats().workerSpawns, 1);
  } finally {
    await pool.dispose();
  }
});

test('previewEquation supports SVG/PNG, reuses warm worker, and caches repeat equations', async () => {
  clearPreviewCache();
  try {
    const svg = await previewEquation('integrate(x^2, x)', { format: 'svg' });
    assert.match(svg, /<svg[\s>]/);

    const png1 = await preview('sqrt(a^2 + b^2)');
    assert.match(png1, /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);

    const t0 = performance.now();
    const png2 = await preview('sqrt(a^2 + b^2)');
    const cachedMs = performance.now() - t0;
    assert.equal(png2, png1);
    assert.ok(cachedMs < 10, `Expected <10ms cached preview, got ${cachedMs.toFixed(2)} ms`);

    const stats = previewCacheStats();
    assert.equal(stats.hits, 1);
    assert.equal(stats.misses, 2);
    assert.equal(stats.size, 2);
  } finally {
    await disposePreviewWorker();
  }
});
