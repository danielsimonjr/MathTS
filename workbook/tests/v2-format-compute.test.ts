import { describe, it, expect, afterEach } from 'vitest';
import {
  parseWorkbook,
  serializeWorkbook,
  validateWorkbookObject,
  isV2Version,
  V2_SUPPORTED_CELL_TYPES,
  SUPPORTED_CELL_TYPES,
  validateChartSpecs,
  updateWorkbookCst,
  WorkbookExecutor,
  createExecutor,
  CellHandlerRegistry,
  createDefaultCellRegistry,
  CompiledExpressionCache,
  clearExpressionCache,
  getExpressionCacheSize,
  configureBackend,
  getBackendDiagnostics,
  resetBackendState,
  type Workbook,
  type ICellHandler,
} from '../src/index.js';

describe('.mtsw v2.0 format extensions & backward compatibility', () => {
  it('distinguishes v1.0 and v2.0 versions accurately via isV2Version', () => {
    expect(isV2Version('2.0')).toBe(true);
    expect(isV2Version('2')).toBe(true);
    expect(isV2Version(2)).toBe(true);
    expect(isV2Version('2.1')).toBe(true);
    expect(isV2Version('1.0')).toBe(false);
    expect(isV2Version('1')).toBe(false);
    expect(isV2Version('3.0')).toBe(false);
    expect(isV2Version(undefined)).toBe(false);
  });

  it('keeps v1.0 strict while allowing tensor, export, and import in v2.0', () => {
    expect(SUPPORTED_CELL_TYPES).not.toContain('tensor');
    expect(SUPPORTED_CELL_TYPES).not.toContain('import');
    expect(V2_SUPPORTED_CELL_TYPES).toEqual(
      expect.arrayContaining(['tensor', 'export', 'import', 'code', 'markdown', 'data', 'test'])
    );

    const v1Import = parseWorkbook(
      `version: "1.0"\ncells:\n  - id: lib\n    import: "./lib.mtsw"\n`
    );
    expect(v1Import.success).toBe(false);
    expect(v1Import.errors?.some((e) => e.includes(`'import' is reserved`))).toBe(true);

    const v2Yaml = `
version: "2.0"
metadata:
  title: "General Relativity Notes"
  bibliography:
    - id: einstein1915
      type: article-journal
      title: "Die Feldgleichungen der Gravitation"
      author: "Albert Einstein"
      year: 1915
      doi: "10.1002/andp.19163540702"
runtime:
  engine: mathts
  execution: reactive
  backend: js
  parallel: true
  coordinates: [t, x, y, z]
cells:
  - id: lib
    import:
      from: "./constants.mtsw"
      symbols: [G, c]
    display:
      collapsed: true
      label: "Imports"
  - id: A
    data: "[[1, 2], [3, 4]]"
  - id: B
    data: "[[5, 6], [7, 8]]"
  - id: C
    tensor: "C_{ik} := A_{ij} * B_{jk}"
    depends_on: [A, B]
    display:
      precision: 4
      hideCode: false
  - id: out
    export:
      format: json
      target: "artifacts/result.json"
      source: C
    depends_on: [C]
`;
    const parsed = parseWorkbook(v2Yaml);
    expect(parsed.success).toBe(true);
    const wb = parsed.workbook!;
    expect(wb.version).toBe('2.0');
    expect(wb.metadata.bibliography).toHaveLength(1);
    expect(wb.metadata.bibliography![0]?.id).toBe('einstein1915');
    expect(wb.runtime.backend).toBe('js');
    expect(wb.runtime.parallel).toBe(true);
    expect(wb.runtime.coordinates).toEqual(['t', 'x', 'y', 'z']);
    expect(wb.cells.find((c) => c.id === 'lib')?.display).toEqual({
      collapsed: true,
      label: 'Imports',
    });
    expect(wb.cells.find((c) => c.id === 'lib')?.metadata).toBeUndefined();

    // Round-trip through serializeWorkbook -> parseWorkbook
    const roundTripped = parseWorkbook(serializeWorkbook(wb));
    expect(roundTripped.success).toBe(true);
    expect(roundTripped.workbook).toEqual(wb);
  });

  it('validates invalid runtime backend/parallel/coordinates and bibliography entries', () => {
    const bad = parseWorkbook(`
version: "2.0"
metadata:
  bibliography:
    - title: "Missing id and type"
runtime:
  backend: quantum
  parallel: "yes"
  coordinates: [123]
cells: []
`);
    expect(bad.success).toBe(false);
    expect(bad.errors!.some((e) => e.includes('backend'))).toBe(true);
    expect(bad.errors!.some((e) => e.includes('parallel'))).toBe(true);
    expect(bad.errors!.some((e) => e.includes('coordinates'))).toBe(true);
    expect(bad.errors!.some((e) => e.includes('bibliography[0]'))).toBe(true);
  });

  it('validateWorkbookObject validates directly without YAML round-trip', () => {
    const wb: Workbook = {
      version: '2.0',
      metadata: {
        title: 'Direct Validation',
        bibliography: [{ id: 'ref1', type: 'book', title: 'Gravitation' }],
      },
      runtime: { engine: 'mathts', execution: 'reactive', backend: 'js', parallel: true },
      cells: [
        { id: 'x', type: 'code', content: '2 + 2', display: { precision: 3 } },
        { id: 't', type: 'tensor', content: 'tr := A_{ii}', dependsOn: ['x'] },
      ],
    };
    const res = validateWorkbookObject(wb);
    expect(res.success).toBe(true);
    expect(res.workbook?.cells).toHaveLength(2);
    expect(res.workbook?.cells[0]?.display).toEqual({ precision: 3 });

    // Rejects v1.0 tensor cell
    const badV1 = validateWorkbookObject({ ...wb, version: '1.0' });
    expect(badV1.success).toBe(false);
    expect(badV1.errors?.some((e) => e.includes("'tensor' is reserved"))).toBe(true);

    // Rejects dangling dependency
    const dangling = validateWorkbookObject({
      ...wb,
      cells: [{ id: 'a', type: 'code', content: 'ghost + 1', dependsOn: ['ghost'] }],
    });
    expect(dangling.success).toBe(false);
    expect(dangling.errors?.some((e) => e.includes('unknown cell "ghost"'))).toBe(true);

    // Rejects prototype pollution
    const polluted = validateWorkbookObject({
      ...wb,
      metadata: JSON.parse('{"__proto__":{"pwned":true}}'),
    });
    expect(polluted.success).toBe(false);
    expect(polluted.errors?.some((e) => e.toLowerCase().includes('prototype pollution'))).toBe(
      true
    );
  });
});

describe('validateChartSpecs: fourjs and sciengjs visualization extensions', () => {
  it('validates fourjs 3D/2D scene specs and checks cell data references', () => {
    const wb: Workbook = {
      version: '2.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [
        { id: 'grid', type: 'data', content: '[[0, 1], [1, 2]]' },
        {
          id: 'surf',
          type: 'visualization',
          content: `
renderer: fourjs
sceneType: surface
data:
  values: grid
camera:
  position: [3, 3, 3]
  target: [0, 0, 0]
bounds:
  x: [-1, 1]
  y: [-1, 1]
`,
        },
        {
          id: 'badSurf',
          type: 'visualization',
          content: `
renderer: fourjs
sceneType: invalidScene
data: missingCell
camera: not-a-map
`,
        },
      ],
    };

    const problems = validateChartSpecs(wb);
    expect(problems.filter((p) => p.includes('"surf"'))).toEqual([]);
    expect(problems.some((p) => p.includes('"badSurf"') && p.includes('sceneType'))).toBe(true);
    expect(problems.some((p) => p.includes('"badSurf"') && p.includes('missingCell'))).toBe(true);
    expect(problems.some((p) => p.includes('"badSurf"') && p.includes('camera'))).toBe(true);
  });

  it('validates sciengjs diagram specs alongside classic line/scatter/bar charts', () => {
    const wb: Workbook = {
      version: '2.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [
        { id: 'xs', type: 'data', content: '[1, 2, 3]' },
        { id: 'ys', type: 'data', content: '[2, 4, 6]' },
        {
          id: 'classic',
          type: 'visualization',
          content: 'type: line\nx: { data: xs }\ny: { data: ys }\n',
        },
        {
          id: 'graph',
          type: 'visualization',
          content: 'renderer: sciengjs\nengine: dot\nsource: "digraph { a -> b }"\n',
        },
        {
          id: 'mol',
          type: 'visualization',
          content: 'renderer: sciengjs\nformat: smiles\nsource: "CCO"\n',
        },
        {
          id: 'badSci',
          type: 'visualization',
          content: 'renderer: sciengjs\nformat: unknown\n',
        },
      ],
    };

    const problems = validateChartSpecs(wb);
    expect(problems.filter((p) => p.includes('"classic"'))).toEqual([]);
    expect(problems.filter((p) => p.includes('"graph"'))).toEqual([]);
    expect(problems.filter((p) => p.includes('"mol"'))).toEqual([]);
    expect(problems.some((p) => p.includes('"badSci"') && p.includes('format'))).toBe(true);
    expect(problems.some((p) => p.includes('"badSci"') && p.includes('source'))).toBe(true);
  });
});

describe('updateWorkbookCst: CST-preserving YAML edits', () => {
  it('preserves comments, key order, CRLF, and unedited numeric tokens across v1 & v2 edits', () => {
    const original = [
      '# Top-level laboratory header',
      'version: "1.0" # schema version',
      'custom_section:',
      '  calibration: 0xFF',
      'metadata:',
      '  # Document metadata',
      '  title: "Wave Lab"',
      '  author: "Ada"',
      'runtime:',
      '  engine: mathts',
      '  execution: reactive',
      'cells:',
      '  - id: omega # angular frequency',
      '    code: "2 * pi * 50"',
      '  - id: period',
      '    code: "1 / omega"',
      '    depends_on: [omega]',
      '',
    ].join('\r\n');

    const parsed = parseWorkbook(original);
    expect(parsed.success).toBe(true);
    const next: Workbook = structuredClone(parsed.workbook!);
    next.version = '2.0';
    next.metadata.title = 'Wave Lab Revised';
    next.runtime.parallel = true;
    next.cells[0]!.content = '2 * pi * 60';
    next.cells.push({
      id: 'tensorStep',
      type: 'tensor',
      content: 'tr := A_{ii}',
      display: { collapsed: true },
    });

    const updated = updateWorkbookCst(original, next);
    expect(updated).toContain('# Top-level laboratory header');
    expect(updated).toContain('# schema version');
    expect(updated).toContain('# Document metadata');
    expect(updated).toContain('# angular frequency');
    expect(updated).toContain('calibration: 0xFF');
    expect(updated).toContain('\r\n');
    expect(updated.replaceAll('\r\n', '')).not.toContain('\n');

    // Key order preserved: custom_section stays between version and metadata
    expect(updated.indexOf('version:')).toBeLessThan(updated.indexOf('custom_section:'));
    expect(updated.indexOf('custom_section:')).toBeLessThan(updated.indexOf('metadata:'));
    expect(updated.indexOf('metadata:')).toBeLessThan(updated.indexOf('runtime:'));

    const reparsed = parseWorkbook(updated);
    expect(reparsed.success).toBe(true);
    expect(reparsed.workbook!.version).toBe('2.0');
    expect(reparsed.workbook!.metadata.title).toBe('Wave Lab Revised');
    expect(reparsed.workbook!.runtime.parallel).toBe(true);
    expect(reparsed.workbook!.cells[0]!.content).toBe('2 * pi * 60');
    expect(reparsed.workbook!.cells[2]!.type).toBe('tensor');
    expect(reparsed.workbook!.cells[2]!.display).toEqual({ collapsed: true });
  });
});

describe('CellHandlerRegistry & v2.0 tensor / import / export handlers', () => {
  it('evaluates Einstein contractions: matmul, trace, matvec, transpose, outer, dot, symmetry, Greek indices', async () => {
    const wb: Workbook = {
      version: '2.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive', coordinates: ['x', 'y'] },
      cells: [
        { id: 'A', type: 'data', content: '[[1, 2], [3, 4]]' },
        { id: 'B', type: 'data', content: '[[5, 6], [7, 8]]' },
        { id: 'u', type: 'data', content: '[2, 3]' },
        { id: 'v', type: 'data', content: '[4, 5]' },
        { id: 'mul', type: 'tensor', content: 'C_{ik} := A_{ij} * B_{jk}', dependsOn: ['A', 'B'] },
        { id: 'tr', type: 'tensor', content: 'trace := A_{ii}', dependsOn: ['A'] },
        { id: 'mv', type: 'tensor', content: 'w_i := A_{ij} * u_j', dependsOn: ['A', 'u'] },
        { id: 'trans', type: 'tensor', content: 'T_{ji} := A_{ij}', dependsOn: ['A'] },
        { id: 'outer', type: 'tensor', content: 'P_{ij} := u_i * v_j', dependsOn: ['u', 'v'] },
        { id: 'dot', type: 'tensor', content: 's := u_i * v_i', dependsOn: ['u', 'v'] },
        {
          id: 'sym',
          type: 'tensor',
          content: 'S_{ij} := 0.5 * (A_{ij} + A_{ji})',
          dependsOn: ['A'],
        },
        {
          id: 'greek',
          type: 'tensor',
          content: 'R_{μν} := A_{μα} * B^{α}_{ν}',
          dependsOn: ['A', 'B'],
        },
        {
          id: 'r',
          type: 'code',
          content: '3',
        },
        {
          id: 'metricQuad',
          type: 'tensor',
          content: `
coordinates: [r, theta]
metric:
  - [1, 0]
  - [0, "r^2"]
expression: ds2 := g_{ij} * u_i * u_j
`,
          dependsOn: ['r', 'u'],
        },
      ],
    };

    const report = await createExecutor(wb).runReport();
    expect(report.ok).toBe(true);
    const out = Object.fromEntries(report.cells.map((c) => [c.id, c.output]));

    expect(out.mul).toEqual([
      [19, 22],
      [43, 50],
    ]);
    expect(out.tr).toBe(5);
    expect(out.mv).toEqual([8, 18]);
    expect(out.trans).toEqual([
      [1, 3],
      [2, 4],
    ]);
    expect(out.outer).toEqual([
      [8, 10],
      [12, 15],
    ]);
    expect(out.dot).toBe(23);
    expect(out.sym).toEqual([
      [1, 2.5],
      [2.5, 4],
    ]);
    expect(out.greek).toEqual([
      [19, 22],
      [43, 50],
    ]);
    // 1 * 2^2 + 3^2 * 3^2 = 4 + 81 = 85
    expect(out.metricQuad).toBe(85);
  });

  it('reports clear errors on tensor dimension or rank mismatch', async () => {
    const wb: Workbook = {
      version: '2.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [
        { id: 'A', type: 'data', content: '[[1, 2, 3], [4, 5, 6]]' },
        { id: 'u', type: 'data', content: '[1, 2]' },
        { id: 'badDim', type: 'tensor', content: 'w_i := A_{ij} * u_j', dependsOn: ['A', 'u'] },
        { id: 'badRank', type: 'tensor', content: 'w_i := A_{i}', dependsOn: ['A'] },
      ],
    };
    const report = await createExecutor(wb).runReport();
    expect(report.ok).toBe(false);
    expect(report.cells.find((c) => c.id === 'badDim')?.error).toMatch(/Dimension mismatch/);
    expect(report.cells.find((c) => c.id === 'badRank')?.error).toMatch(/rank 2/);
  });

  it('evaluates import and export cells safely without touching disk', async () => {
    const wb: Workbook = {
      version: '2.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [
        {
          id: 'imp',
          type: 'import',
          content: 'from: "./physics/constants.mtsw"\nsymbols: [c, h]\n',
        },
        { id: 'val', type: 'code', content: '42' },
        {
          id: 'exp',
          type: 'export',
          content: 'format: json\ntarget: "out/value.json"\nsource: val\n',
          dependsOn: ['val'],
        },
        { id: 'badImp', type: 'import', content: 'from: "../escape.mtsw"' },
        { id: 'badExp', type: 'export', content: 'format: json\ntarget: "/etc/passwd"\n' },
      ],
    };

    const report = await createExecutor(wb).runReport();
    expect(report.cells.find((c) => c.id === 'imp')?.output).toEqual({
      from: './physics/constants.mtsw',
      symbols: ['c', 'h'],
      resolved: false,
    });
    expect(report.cells.find((c) => c.id === 'exp')?.output).toEqual({
      format: 'json',
      target: 'out/value.json',
      sourceCell: 'val',
      ready: true,
    });
    expect(report.cells.find((c) => c.id === 'badImp')?.status).toBe('error');
    expect(report.cells.find((c) => c.id === 'badImp')?.error).toMatch(/parent traversal/);
    expect(report.cells.find((c) => c.id === 'badExp')?.status).toBe('error');
    expect(report.cells.find((c) => c.id === 'badExp')?.error).toMatch(/absolute paths/);

    // With custom importResolver
    const resolvedReport = await createExecutor(
      { ...wb, cells: [wb.cells[0]!] },
      {
        importResolver: async ({ from, symbols }) => ({ from, count: symbols?.length ?? 0 }),
      }
    ).runReport();
    expect(resolvedReport.ok).toBe(true);
    expect(resolvedReport.cells[0]?.output).toEqual({
      from: './physics/constants.mtsw',
      symbols: ['c', 'h'],
      resolved: true,
      exports: { from: './physics/constants.mtsw', count: 2 },
    });
  });

  it('supports custom handlers registered on CellHandlerRegistry', async () => {
    const registry = createDefaultCellRegistry();
    expect(registry.has('tensor')).toBe(true);
    expect(registry.list()).toEqual(expect.arrayContaining(['code', 'tensor', 'import', 'export']));

    const customCode: ICellHandler = {
      type: 'code',
      execute: (cell) => `custom:${cell.content}`,
    };
    const customRegistry = new CellHandlerRegistry().register(customCode);
    const wb: Workbook = {
      version: '1.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [{ id: 'a', type: 'code', content: 'hello' }],
    };
    const report = await new WorkbookExecutor(wb, { registry: customRegistry }).runReport();
    expect(report.ok).toBe(true);
    expect(report.cells[0]?.output).toBe('custom:hello');
  });
});

describe('Compiled expression cache, timing, parallel wave scheduling & AbortSignal', () => {
  it('caches compiled expressions in a bounded LRU cache and records durationMs + backend', async () => {
    clearExpressionCache();
    expect(getExpressionCacheSize()).toBe(0);

    const smallCache = new CompiledExpressionCache(2);
    smallCache.get('1 + 1');
    smallCache.get('2 + 2');
    smallCache.get('1 + 1'); // refresh '1 + 1'
    smallCache.get('3 + 3'); // evicts '2 + 2'
    expect(smallCache.size).toBe(2);

    const wb: Workbook = {
      version: '1.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [
        { id: 'a', type: 'code', content: '10 + 5' },
        { id: 'b', type: 'code', content: 'a * 3', dependsOn: ['a'] },
      ],
    };

    const report = await createExecutor(wb).runReport();
    expect(report.ok).toBe(true);
    expect(getExpressionCacheSize()).toBeGreaterThanOrEqual(2);
    for (const cell of report.cells) {
      expect(typeof cell.durationMs).toBe('number');
      expect(cell.durationMs!).toBeGreaterThanOrEqual(0);
      expect(cell.backend).toBe('js');
    }
  });

  it('executes independent DAG waves concurrently when parallel: true while preserving topo order', async () => {
    let active = 0;
    let maxConcurrent = 0;

    const registry = createDefaultCellRegistry();
    registry.register({
      type: 'code',
      async execute(cell, ctx) {
        active++;
        if (active > maxConcurrent) maxConcurrent = active;
        await new Promise((r) => setTimeout(r, 25));
        active--;
        if (cell.id === 'root') return 10;
        if (cell.id === 'left') return (ctx.scope.root as number) + 1;
        if (cell.id === 'right') return (ctx.scope.root as number) + 2;
        if (cell.id === 'join') return (ctx.scope.left as number) + (ctx.scope.right as number);
        return 0;
      },
    });

    const wb: Workbook = {
      version: '2.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive', parallel: true },
      cells: [
        { id: 'root', type: 'code', content: '10' },
        { id: 'left', type: 'code', content: 'root + 1', dependsOn: ['root'] },
        { id: 'right', type: 'code', content: 'root + 2', dependsOn: ['root'] },
        { id: 'join', type: 'code', content: 'left + right', dependsOn: ['left', 'right'] },
      ],
    };

    const report = await new WorkbookExecutor(wb, { registry }).runReport({ parallel: true });
    expect(report.ok).toBe(true);
    expect(maxConcurrent).toBe(2);
    expect(report.cells.map((c) => c.id)).toEqual(['root', 'left', 'right', 'join']);
    expect(report.cells.map((c) => c.output)).toEqual([10, 11, 12, 23]);
  });

  it('honors AbortSignal cancellation cleanly', async () => {
    const controller = new AbortController();
    controller.abort();
    const wb: Workbook = {
      version: '1.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [{ id: 'a', type: 'code', content: '1 + 1' }],
    };
    await expect(createExecutor(wb).runReport({ signal: controller.signal })).rejects.toThrow(
      /aborted/i
    );
  });
});

describe('WASM & WebGPU backend controls and diagnostics (§15.2)', () => {
  const originalEnv = process.env.MATHTS_BACKEND;
  const originalNavigator = (globalThis as { navigator?: unknown }).navigator;

  afterEach(() => {
    if (originalEnv === undefined) delete process.env.MATHTS_BACKEND;
    else process.env.MATHTS_BACKEND = originalEnv;
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    });
    resetBackendState();
  });

  it('defaults to js f64 and reads MATHTS_BACKEND override safely', async () => {
    delete process.env.MATHTS_BACKEND;
    resetBackendState();
    const def = await configureBackend();
    expect(def.requested).toBe('js');
    expect(def.active).toBe('js');
    expect(def.precision).toBe('f64');

    process.env.MATHTS_BACKEND = 'invalid-tier';
    const invalid = await configureBackend();
    expect(invalid.active).toBe('js');
    expect(invalid.fallbackReason).toMatch(/Invalid MATHTS_BACKEND/);
  });

  it('configures wasm backend without throwing (activates when available, else falls back cleanly)', async () => {
    const diag = await configureBackend('wasm');
    expect(diag.requested).toBe('wasm');
    expect(diag.precision).toBe('f64');
    if (diag.wasmAvailable) {
      expect(diag.active).toBe('wasm');
      expect(diag.fallbackReason).toBeUndefined();
    } else {
      expect(diag.active).toBe('js');
      expect(diag.fallbackReason).toBeDefined();
    }
    expect(getBackendDiagnostics()).toEqual(diag);
  });

  it('falls back from webgpu when no adapter exists and activates f32 notice when adapter exists', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    const noGpu = await configureBackend('webgpu');
    expect(noGpu.requested).toBe('webgpu');
    expect(noGpu.active).toBe('js');
    expect(noGpu.webgpuAvailable).toBe(false);
    expect(noGpu.precision).toBe('f64');
    expect(noGpu.fallbackReason).toMatch(/WebGPU adapter unavailable/);

    Object.defineProperty(globalThis, 'navigator', {
      value: { gpu: { requestAdapter: async () => ({ name: 'mock-adapter' }) } },
      configurable: true,
      writable: true,
    });
    const withGpu = await configureBackend('webgpu');
    expect(withGpu.requested).toBe('webgpu');
    expect(withGpu.active).toBe('webgpu');
    expect(withGpu.webgpuAvailable).toBe(true);
    expect(withGpu.precision).toBe('f32');
    expect(withGpu.precisionNotice).toMatch(/f32/);
  });
});
