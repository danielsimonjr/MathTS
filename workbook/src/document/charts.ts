import type { Workbook } from '../types.js';
import { parseYamlSafe } from './yaml-safe.js';

const CLASSIC_CHART_TYPES = ['line', 'scatter', 'bar'] as const;

const FOURJS_SCENE_TYPES = [
  'surface',
  'parametric',
  'curve3d',
  'vectorField',
  'tensorGlyph',
  'spacetime',
  'custom',
] as const;

const SCIENGJS_ENGINES = ['dot', 'smiles', 'mol', 'mathml', 'cad'] as const;

const FOURJS_DATA_REF_KEYS = [
  'x',
  'y',
  'z',
  'u',
  'v',
  'values',
  'points',
  'vectors',
  'tensor',
  'metric',
  'cell',
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateFourJsSpec(
  cellId: string,
  s: Record<string, unknown>,
  ids: ReadonlySet<string>,
  problems: string[]
): void {
  if (
    typeof s.sceneType !== 'string' ||
    !(FOURJS_SCENE_TYPES as readonly string[]).includes(s.sceneType)
  ) {
    problems.push(
      `Cell "${cellId}": fourjs visualization sceneType must be one of ${FOURJS_SCENE_TYPES.join('|')}`
    );
  }

  if (typeof s.data === 'string') {
    if (!ids.has(s.data)) {
      problems.push(`Cell "${cellId}": fourjs data references unknown cell "${s.data}"`);
    }
  } else if (isPlainObject(s.data)) {
    for (const key of FOURJS_DATA_REF_KEYS) {
      const ref = s.data[key];
      if (typeof ref === 'string' && !ids.has(ref)) {
        problems.push(`Cell "${cellId}": fourjs data.${key} references unknown cell "${ref}"`);
      }
    }
  } else if (s.data !== undefined && !Array.isArray(s.data)) {
    problems.push(`Cell "${cellId}": fourjs "data" must be a cell id, array, or mapping`);
  }

  for (const axis of ['x', 'y', 'z'] as const) {
    const a = s[axis];
    if (a === undefined) continue;
    if (typeof a === 'string') {
      if (!ids.has(a)) {
        problems.push(`Cell "${cellId}": fourjs ${axis} references unknown cell "${a}"`);
      }
    } else if (isPlainObject(a)) {
      const ref = a.data;
      if (typeof ref === 'string' && !ids.has(ref)) {
        problems.push(`Cell "${cellId}": fourjs ${axis}.data references unknown cell "${ref}"`);
      }
    }
  }

  if (s.camera !== undefined && !isPlainObject(s.camera)) {
    problems.push(`Cell "${cellId}": fourjs "camera" must be a mapping`);
  }

  if (s.bounds !== undefined && !isPlainObject(s.bounds)) {
    problems.push(`Cell "${cellId}": fourjs "bounds" must be a mapping`);
  }
}

function validateSciEngJsSpec(
  cellId: string,
  s: Record<string, unknown>,
  ids: ReadonlySet<string>,
  problems: string[]
): void {
  const engine = s.engine ?? s.format;
  if (typeof engine !== 'string' || !(SCIENGJS_ENGINES as readonly string[]).includes(engine)) {
    problems.push(
      `Cell "${cellId}": sciengjs visualization format/engine must be one of ${SCIENGJS_ENGINES.join('|')}`
    );
  }
  if (
    s.format !== undefined &&
    (typeof s.format !== 'string' || !(SCIENGJS_ENGINES as readonly string[]).includes(s.format))
  ) {
    problems.push(
      `Cell "${cellId}": sciengjs visualization format must be one of ${SCIENGJS_ENGINES.join('|')}`
    );
  }
  if (
    s.engine !== undefined &&
    (typeof s.engine !== 'string' || !(SCIENGJS_ENGINES as readonly string[]).includes(s.engine))
  ) {
    problems.push(
      `Cell "${cellId}": sciengjs visualization engine must be one of ${SCIENGJS_ENGINES.join('|')}`
    );
  }

  const hasSource = typeof s.source === 'string' && s.source.trim().length > 0;
  const hasDataRef = typeof s.data === 'string' && s.data.trim().length > 0;
  if (s.source !== undefined && !hasSource) {
    problems.push(`Cell "${cellId}": sciengjs "source" must be a non-empty string`);
  } else if (!hasSource && !hasDataRef) {
    problems.push(
      `Cell "${cellId}": sciengjs visualization requires a "source" or "data" cell ref`
    );
  }

  if (typeof s.data === 'string' && !ids.has(s.data)) {
    problems.push(`Cell "${cellId}": sciengjs data references unknown cell "${s.data}"`);
  }
}

/** Validate `visualization` cells' chart/scene specs (shape + data references). */
export function validateChartSpecs(workbook: Workbook, parseChart = parseYamlSafe): string[] {
  const problems: string[] = [];
  const ids = new Set(workbook.cells.map((c) => c.id));
  for (const cell of workbook.cells) {
    if (cell.type !== 'visualization') continue;
    let spec: unknown;
    try {
      spec = parseChart(cell.content);
    } catch (error) {
      problems.push(
        `Cell "${cell.id}": invalid chart spec (${error instanceof Error ? error.message : String(error)})`
      );
      continue;
    }
    if (!isPlainObject(spec)) {
      problems.push(`Cell "${cell.id}": chart spec must be a mapping with type/x/y`);
      continue;
    }

    const renderer = spec.renderer;
    if (renderer === 'fourjs') {
      validateFourJsSpec(cell.id, spec, ids, problems);
      continue;
    }
    if (renderer === 'sciengjs') {
      validateSciEngJsSpec(cell.id, spec, ids, problems);
      continue;
    }
    if (renderer !== undefined && renderer !== 'plot') {
      problems.push(`Cell "${cell.id}": visualization renderer must be plot|fourjs|sciengjs`);
      continue;
    }

    if (
      spec.type !== undefined &&
      (typeof spec.type !== 'string' ||
        !(CLASSIC_CHART_TYPES as readonly string[]).includes(spec.type))
    ) {
      problems.push(`Cell "${cell.id}": chart type must be line|scatter|bar`);
    }
    for (const axis of ['x', 'y'] as const) {
      const a = spec[axis];
      if (!a || typeof a !== 'object') {
        problems.push(`Cell "${cell.id}": chart "${axis}" must be a mapping with a "data" field`);
        continue;
      }
      const data = (a as Record<string, unknown>).data;
      if (data === undefined) {
        problems.push(`Cell "${cell.id}": chart ${axis}.data is required`);
      } else if (typeof data === 'string' && !ids.has(data)) {
        problems.push(`Cell "${cell.id}": chart ${axis}.data references unknown cell "${data}"`);
      }
    }
  }
  return problems;
}
