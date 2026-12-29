/**
 * Workbook YAML parser
 */

import { stringify as stringifyYaml } from 'yaml';
import { copyCell } from './cell-history.js';
import { parseYamlHardened, findPollutionKeys } from './yaml-safe.js';
import { buildDependencyGraph, detectCycles } from './graph.js';
import type {
  Workbook,
  ParseResult,
  CellType,
  Cell,
  RuntimeConfig,
  WorkbookMetadata,
  WorkbookBackendPreference,
  BibliographyEntry,
  CellDisplayMetadata,
} from '../types.js';

/**
 * Canonical cell-type keys, in detection-precedence order. Shared between the
 * `detectCellType` helper and the parser's exactly-one-type-key rule.
 */
const CELL_TYPE_KEYS: CellType[] = [
  'markdown',
  'code',
  'tensor',
  'equation',
  'visualization',
  'data',
  'test',
  'export',
  'import',
];

/** Non-type cell keys that are handled explicitly and excluded from metadata. */
const RESERVED_CELL_KEYS = ['id', 'depends_on', 'language', 'format', 'output', 'error'];

// Existing v1 workbooks may carry custom fields named import and display.
// Only v2 assigns them structural meaning.
function isReservedCellKey(key: string, v2: boolean): boolean {
  if (key === 'display' || key === 'import') return v2;
  return RESERVED_CELL_KEYS.includes(key) || (CELL_TYPE_KEYS as string[]).includes(key);
}

/** Valid MathTS identifier — required for cell ids so by-id dependency refs work. */
const IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Whether a string is a valid cell id (a MathTS identifier). */
export function isValidIdentifier(id: string): boolean {
  return typeof id === 'string' && IDENTIFIER_RE.test(id);
}

/** Cell types supported in `.mtsw` v1.0 (tensor, export, import are reserved in v1.0). */
export const SUPPORTED_CELL_TYPES: CellType[] = [
  'code',
  'markdown',
  'data',
  'test',
  'equation',
  'visualization',
];

/** Cell types supported in `.mtsw` v2.0. */
export const V2_SUPPORTED_CELL_TYPES: CellType[] = [
  ...SUPPORTED_CELL_TYPES,
  'tensor',
  'export',
  'import',
];

const EXECUTION_MODES = ['reactive', 'sequential', 'manual'];
const BACKEND_PREFERENCES: readonly WorkbookBackendPreference[] = ['js', 'wasm', 'webgpu'];

/**
 * Return true when `version` denotes a `.mtsw` v2.x workbook (e.g. `'2.0'`, `'2'`, `'2.1'`).
 */
export function isV2Version(version: string | number | undefined): boolean {
  if (version === undefined || version === null) return false;
  const trimmed = String(version).trim();
  return trimmed === '2' || /^2\.\d+(?:\.\d+)?$/.test(trimmed);
}

/**
 * Detect cell type from YAML keys (first match by precedence).
 */
function detectCellType(cell: Record<string, unknown>): CellType {
  for (const key of CELL_TYPE_KEYS) {
    if (key in cell) {
      return key;
    }
  }

  return 'code'; // Default
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Coerce a cell's type-key value to string content (block scalars stay verbatim). */
function toContent(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'string') return raw;
  return stringifyYaml(raw).trim();
}

function normalizeRuntime(raw: unknown, errors: string[], v2: boolean): RuntimeConfig {
  const rt = isPlainObject(raw) ? raw : {};
  const runtime: RuntimeConfig = {
    engine: rt.engine === 'custom' ? 'custom' : 'mathts',
    execution:
      typeof rt.execution === 'string' && EXECUTION_MODES.includes(rt.execution)
        ? (rt.execution as RuntimeConfig['execution'])
        : 'reactive',
  };
  if (typeof rt.timeout === 'number') runtime.timeout = rt.timeout;
  if (!v2) return runtime;
  if (rt.backend !== undefined) {
    if (
      typeof rt.backend === 'string' &&
      (BACKEND_PREFERENCES as readonly string[]).includes(rt.backend)
    ) {
      runtime.backend = rt.backend as WorkbookBackendPreference;
    } else {
      errors.push(
        `Runtime "backend" must be one of ${BACKEND_PREFERENCES.join(', ')}, got "${String(rt.backend)}"`
      );
    }
  }
  if (rt.parallel !== undefined) {
    if (typeof rt.parallel === 'boolean') {
      runtime.parallel = rt.parallel;
    } else {
      errors.push('Runtime "parallel" must be a boolean');
    }
  }
  if (rt.coordinates !== undefined) {
    if (
      Array.isArray(rt.coordinates) &&
      rt.coordinates.every((c) => typeof c === 'string' && c.trim().length > 0)
    ) {
      runtime.coordinates = [...rt.coordinates];
    } else {
      errors.push('Runtime "coordinates" must be a list of non-empty coordinate names');
    }
  }
  return runtime;
}

function validateMetadata(raw: unknown, errors: string[], v2: boolean): WorkbookMetadata {
  if (!isPlainObject(raw)) return {};
  const metadata = { ...raw } as WorkbookMetadata;
  if (v2 && raw.bibliography !== undefined) {
    if (!Array.isArray(raw.bibliography)) {
      errors.push('Metadata "bibliography" must be a list of entries');
    } else {
      const entries: BibliographyEntry[] = [];
      for (let i = 0; i < raw.bibliography.length; i++) {
        const item = raw.bibliography[i];
        if (!isPlainObject(item)) {
          errors.push(`Metadata bibliography[${i}]: must be a mapping`);
          continue;
        }
        if (typeof item.id !== 'string' || item.id.trim().length === 0) {
          errors.push(`Metadata bibliography[${i}]: missing non-empty "id"`);
        }
        if (typeof item.type !== 'string' || item.type.trim().length === 0) {
          errors.push(`Metadata bibliography[${i}]: missing non-empty "type"`);
        }
        if (item.csl !== undefined && !isPlainObject(item.csl)) {
          errors.push(`Metadata bibliography[${i}]: "csl" must be a mapping`);
        }
        const entry: BibliographyEntry = {
          id: typeof item.id === 'string' ? item.id : '',
          type: typeof item.type === 'string' ? item.type : '',
        };
        if (typeof item.title === 'string') entry.title = item.title;
        if (typeof item.author === 'string') entry.author = item.author;
        if (typeof item.year === 'number' || typeof item.year === 'string') entry.year = item.year;
        if (typeof item.bibtex === 'string') entry.bibtex = item.bibtex;
        if (isPlainObject(item.csl)) entry.csl = item.csl;
        if (typeof item.doi === 'string') entry.doi = item.doi;
        if (typeof item.url === 'string') entry.url = item.url;
        entries.push(entry);
      }
      metadata.bibliography = entries;
    }
  }
  return metadata;
}

/**
 * Map and validate a single raw cell. Pushes any problems into `errors` and
 * returns a best-effort `Cell` (so downstream dependency checks still have ids).
 */
function mapCell(raw: unknown, index: number, errors: string[], v2: boolean): Cell {
  if (!isPlainObject(raw)) {
    errors.push(`Cell at index ${index}: must be a mapping`);
    return { id: `#${index}`, type: 'code', content: '' };
  }

  const rawId = raw.id;
  let id: string;
  if (rawId === undefined || rawId === null) {
    errors.push(`Cell at index ${index}: missing "id"`);
    id = `#${index}`;
  } else if (typeof rawId !== 'string' || !IDENTIFIER_RE.test(rawId)) {
    errors.push(`Cell "${String(rawId)}": id must be a valid identifier ([A-Za-z_][A-Za-z0-9_]*)`);
    id = String(rawId);
  } else {
    id = rawId;
  }

  const allowedTypes = v2 ? V2_SUPPORTED_CELL_TYPES : SUPPORTED_CELL_TYPES;
  const presentTypeKeys = CELL_TYPE_KEYS.filter(
    (k) => (v2 || k !== 'import') && Object.hasOwn(raw, k)
  );
  // An import on its own is an unsupported v2 cell, not a v1 annotation.
  if (!v2 && !presentTypeKeys.length && Object.hasOwn(raw, 'import'))
    presentTypeKeys.push('import');
  if (presentTypeKeys.length === 0) {
    errors.push(
      `Cell "${id}": no recognized type key (expected one of ${CELL_TYPE_KEYS.join(', ')})`
    );
  } else if (presentTypeKeys.length > 1) {
    errors.push(`Cell "${id}": multiple type keys (${presentTypeKeys.join(', ')})`);
  }
  const type: CellType = presentTypeKeys[0] ?? 'code';
  const content = presentTypeKeys[0] ? toContent(raw[presentTypeKeys[0]]) : '';

  // Reject cell types not supported by the workbook's schema version at parse
  // time with a clear message rather than failing mid-run.
  if (presentTypeKeys[0] && !allowedTypes.includes(type)) {
    errors.push(
      `Cell "${id}": type '${type}' is reserved but not yet supported ` +
        `(supported: ${allowedTypes.join(', ')})`
    );
  }

  let dependsOn: string[] | undefined;
  if (raw.depends_on !== undefined) {
    if (!Array.isArray(raw.depends_on)) {
      errors.push(`Cell "${id}": depends_on must be a list`);
    } else {
      dependsOn = raw.depends_on.map((d) => String(d));
    }
  }

  let display: CellDisplayMetadata | undefined;
  if (v2 && raw.display !== undefined) {
    if (!isPlainObject(raw.display)) {
      errors.push(`Cell "${id}": display must be a mapping`);
    } else {
      display = { ...raw.display } as CellDisplayMetadata;
    }
  }

  const metadata: Record<string, unknown> = {};
  for (const key of Object.keys(raw)) {
    if (isReservedCellKey(key, v2)) continue;
    metadata[key] = raw[key];
  }

  const cell: Cell = { id, type, content };
  if (dependsOn) cell.dependsOn = dependsOn;
  if (display) cell.display = display;
  if (Object.keys(metadata).length > 0) cell.metadata = metadata;
  if (raw.output !== undefined) cell.output = raw.output;
  if (raw.error !== undefined) cell.error = String(raw.error);
  return cell;
}

/**
 * Parse a workbook from YAML content.
 */
export function parseWorkbook(content: string): ParseResult {
  try {
    return parseWorkbookSource(content);
  } catch (error) {
    return {
      success: false,
      errors: [`Parse error: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
}

/** Let syntax errors abort file reads before a partial snapshot can be opened or replaced. */
export function parseWorkbookSource(content: string): ParseResult {
  if (!content.trim()) return { success: false, errors: ['Empty workbook content'] };
  return parseWorkbookDocument(parseYamlHardened(content));
}

/** Apply the same model rules to a prevalidated YAML document from a distribution package. */
export function parseWorkbookDocument(doc: unknown): ParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(doc)) {
    return { success: false, errors: ['Workbook must be a YAML mapping'] };
  }

  for (const key of findPollutionKeys(doc)) {
    errors.push(`Disallowed key "${key}" (prototype pollution)`);
  }

  const version = doc.version != null ? String(doc.version) : '1.0';
  const v2 = isV2Version(version);
  const metadata = validateMetadata(doc.metadata, errors, v2);
  const workbook: Workbook = {
    version,
    metadata,
    runtime: normalizeRuntime(doc.runtime, errors, v2),
    cells: [],
  };

  if (doc.cells === undefined) {
    warnings.push('Workbook has no cells');
  } else if (!Array.isArray(doc.cells)) {
    errors.push('Workbook "cells" must be a list');
  } else {
    const idSet = new Set<string>();
    const cells = doc.cells.map((raw, i) => {
      const cell = mapCell(raw, i, errors, v2);
      if (IDENTIFIER_RE.test(cell.id)) {
        if (idSet.has(cell.id)) {
          errors.push(`Duplicate cell id: "${cell.id}"`);
        } else {
          idSet.add(cell.id);
        }
      }
      return cell;
    });

    for (const cell of cells) {
      for (const dep of cell.dependsOn ?? []) {
        if (!idSet.has(dep)) {
          errors.push(`Cell "${cell.id}": depends_on references unknown cell "${dep}"`);
        }
      }
    }

    workbook.cells = cells;
  }

  const success = errors.length === 0;
  return {
    success,
    workbook: success ? workbook : undefined,
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Directly validate an in-memory `Workbook` object without serializing to YAML
 * and re-parsing. Applies the same structural, identifier, version, type,
 * dependency-reference, metadata, runtime, and prototype-pollution rules as
 * {@link parseWorkbookDocument}.
 */
export function validateWorkbookObject(input: unknown): ParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(input)) {
    return { success: false, errors: ['Workbook must be an object'] };
  }

  for (const key of findPollutionKeys(input)) {
    errors.push(`Disallowed key "${key}" (prototype pollution)`);
  }

  const version = input.version != null ? String(input.version) : '1.0';
  const v2 = isV2Version(version);
  const allowedTypes = v2 ? V2_SUPPORTED_CELL_TYPES : SUPPORTED_CELL_TYPES;
  const metadata = validateMetadata(input.metadata, errors, v2);
  const runtime = normalizeRuntime(input.runtime, errors, v2);

  const cells: Cell[] = [];
  if (input.cells === undefined) {
    warnings.push('Workbook has no cells');
  } else if (!Array.isArray(input.cells)) {
    errors.push('Workbook "cells" must be a list');
  } else {
    const idSet = new Set<string>();
    for (let index = 0; index < input.cells.length; index++) {
      const raw = input.cells[index];
      if (!isPlainObject(raw)) {
        errors.push(`Cell at index ${index}: must be an object`);
        continue;
      }

      const rawId = raw.id;
      let id: string;
      if (rawId === undefined || rawId === null) {
        errors.push(`Cell at index ${index}: missing "id"`);
        id = `#${index}`;
      } else if (typeof rawId !== 'string' || !IDENTIFIER_RE.test(rawId)) {
        errors.push(
          `Cell "${String(rawId)}": id must be a valid identifier ([A-Za-z_][A-Za-z0-9_]*)`
        );
        id = String(rawId);
      } else {
        id = rawId;
        if (idSet.has(id)) {
          errors.push(`Duplicate cell id: "${id}"`);
        } else {
          idSet.add(id);
        }
      }

      const rawType = raw.type;
      if (typeof rawType !== 'string' || !(CELL_TYPE_KEYS as string[]).includes(rawType)) {
        errors.push(
          `Cell "${id}": no recognized type key (expected one of ${CELL_TYPE_KEYS.join(', ')})`
        );
      } else if (!allowedTypes.includes(rawType as CellType)) {
        errors.push(
          `Cell "${id}": type '${rawType}' is reserved but not yet supported ` +
            `(supported: ${allowedTypes.join(', ')})`
        );
      }
      const type = (typeof rawType === 'string' ? rawType : 'code') as CellType;

      let content: string;
      if (raw.content === undefined || raw.content === null) {
        content = '';
      } else if (typeof raw.content === 'string') {
        content = raw.content;
      } else {
        content = String(raw.content);
      }

      let dependsOn: string[] | undefined;
      if (raw.dependsOn !== undefined) {
        if (!Array.isArray(raw.dependsOn)) {
          errors.push(`Cell "${id}": dependsOn must be a list`);
        } else if (raw.dependsOn.length > 0) {
          dependsOn = raw.dependsOn.map((d) => String(d));
        }
      }

      let display: CellDisplayMetadata | undefined;
      if (v2 && raw.display !== undefined) {
        if (!isPlainObject(raw.display)) {
          errors.push(`Cell "${id}": display must be a mapping`);
        } else if (Object.keys(raw.display).length > 0) {
          display = { ...raw.display } as CellDisplayMetadata;
        }
      }

      let cellMetadata: Record<string, unknown> | undefined;
      if (raw.metadata !== undefined) {
        if (!isPlainObject(raw.metadata)) {
          errors.push(`Cell "${id}": metadata must be a mapping`);
        } else {
          const safeMeta: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(raw.metadata)) {
            if (isReservedCellKey(k, v2)) continue;
            safeMeta[k] = v;
          }
          if (Object.keys(safeMeta).length > 0) cellMetadata = safeMeta;
        }
      }

      const cell: Cell = { id, type, content };
      if (dependsOn) cell.dependsOn = dependsOn;
      if (display) cell.display = display;
      if (cellMetadata) cell.metadata = cellMetadata;
      if (raw.output !== undefined) cell.output = raw.output;
      if (raw.error !== undefined) cell.error = String(raw.error);
      cells.push(cell);
    }

    for (const cell of cells) {
      for (const dep of cell.dependsOn ?? []) {
        if (!idSet.has(dep)) {
          errors.push(`Cell "${cell.id}": depends_on references unknown cell "${dep}"`);
        }
      }
    }
  }

  const workbook: Workbook = { version, metadata, runtime, cells };
  const success = errors.length === 0;
  return {
    success,
    workbook: success ? workbook : undefined,
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/** Serialize one cell to its YAML mapping shape (round-trips through mapCell). */
function serializeCell(cell: Cell, v2: boolean): Record<string, unknown> {
  // Structural keys come from the cell fields, never from metadata.
  const out: Record<string, unknown> = { [cell.type]: cell.content, id: cell.id };
  if (cell.dependsOn && cell.dependsOn.length > 0) out.depends_on = cell.dependsOn;
  if (v2 && cell.display && Object.keys(cell.display).length > 0) out.display = cell.display;

  if (cell.metadata) {
    for (const [key, value] of Object.entries(cell.metadata)) {
      // Never let metadata clobber a structural/type key (would brick re-parse).
      if (isReservedCellKey(key, v2)) continue;
      out[key] = value;
    }
  }

  if (cell.output !== undefined) out.output = cell.output;
  if (cell.error !== undefined) out.error = String(cell.error);
  return out;
}

/**
 * Serialize a workbook to YAML that round-trips through {@link parseWorkbook}.
 *
 * Structural fidelity (version/metadata/runtime/cells: id/type/content/dependsOn/
 * display/metadata) is exact. Persisted `output` values are best-effort: plain
 * primitives/arrays/objects round-trip exactly (the YAML serializer quotes
 * scalars that would otherwise re-type); exotic class instances serialize to
 * their plain shape. Throws only on a structurally invalid workbook.
 */
export function serializeWorkbook(workbook: Workbook): string {
  return stringifyYaml(workbookMapping(workbook), { lineWidth: 0 });
}

/** Build the mapping shared by text serialization and structured imports. */
function workbookMapping(workbook: Workbook) {
  if (!workbook || !Array.isArray(workbook.cells)) {
    throw new Error('serializeWorkbook: invalid workbook (missing "cells" array)');
  }

  const runtime: RuntimeConfig = {
    engine: workbook.runtime?.engine ?? 'mathts',
    execution: workbook.runtime?.execution ?? 'reactive',
  };
  if (workbook.runtime?.timeout !== undefined) runtime.timeout = workbook.runtime.timeout;
  if (workbook.runtime?.backend !== undefined) runtime.backend = workbook.runtime.backend;
  if (workbook.runtime?.parallel !== undefined) runtime.parallel = workbook.runtime.parallel;
  if (workbook.runtime?.coordinates !== undefined) {
    runtime.coordinates = workbook.runtime.coordinates;
  }

  const v2 = isV2Version(workbook.version);
  return {
    version: String(workbook.version ?? '1.0'),
    metadata: workbook.metadata ?? {},
    runtime,
    cells: workbook.cells.map((cell) => serializeCell(cell, v2)),
  };
}

/**
 * Strip outputs from workbook (for git)
 */
export function stripOutputs(workbook: Workbook): Workbook {
  return {
    ...workbook,
    cells: workbook.cells.map((cell) => copyCell(cell, { output: undefined, error: undefined })),
  };
}

export { detectCellType, CELL_TYPE_KEYS };

/**
 * Build a validated Workbook from a structured document (JSON or YAML — YAML is
 * a JSON superset, so both parse). Accepts the friendly, `describe`-style shape
 * `{ metadata?, runtime?, version?, cells: [{ id, type, content, dependsOn? }] }`
 * (the inverse of `describe --json`), normalizes each cell to the `.mtsw` shape,
 * then passes the normalized mapping through the usual model validation
 * (identifier ids, uniqueness, supported types, existing deps, no cycle,
 * prototype-pollution) is reused. Returns a ParseResult.
 */
export function importWorkbook(input: string): ParseResult {
  let obj: unknown;
  try {
    obj = parseYamlHardened(input);
  } catch (error) {
    return {
      success: false,
      errors: [`Invalid JSON/YAML: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { success: false, errors: ['Input must be an object with a "cells" array'] };
  }
  const pollution = findPollutionKeys(obj);
  if (pollution.length > 0) {
    return { success: false, errors: [`Disallowed key "${pollution[0]}" (prototype pollution)`] };
  }
  const root = obj as Record<string, unknown>;
  if (!Array.isArray(root.cells)) {
    return { success: false, errors: ['Input must have a "cells" array'] };
  }

  const errors: string[] = [];
  const cells: Cell[] = [];
  root.cells.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push(`Cell at index ${index}: must be an object`);
      return;
    }
    const c = raw as Record<string, unknown>;
    const id = typeof c.id === 'string' ? c.id : '';
    const type = typeof c.type === 'string' ? c.type : '';
    const content =
      typeof c.content === 'string' ? c.content : c.content == null ? '' : String(c.content);
    const depsRaw = Array.isArray(c.dependsOn)
      ? c.dependsOn
      : Array.isArray(c.depends_on)
        ? c.depends_on
        : undefined;
    const dependsOn = depsRaw?.map((d) => String(d));
    const cell: Cell = { id, type: type as CellType, content };
    if (dependsOn && dependsOn.length > 0) cell.dependsOn = dependsOn;
    if (isPlainObject(c.display)) cell.display = c.display as CellDisplayMetadata;
    cells.push(cell);
  });
  if (errors.length > 0) return { success: false, errors };

  const metadata =
    root.metadata && typeof root.metadata === 'object' && !Array.isArray(root.metadata)
      ? (root.metadata as WorkbookMetadata)
      : {};
  const runtime =
    root.runtime && typeof root.runtime === 'object' && !Array.isArray(root.runtime)
      ? (root.runtime as RuntimeConfig)
      : ({ engine: 'mathts', execution: 'reactive' } as RuntimeConfig);
  // Structured imports generate fresh source. Normalize v1 to the MDZ profile
  // spelling and retain numeric v2 so it always stays on the YAML path.
  const importedVersion =
    typeof root.version === 'string' || typeof root.version === 'number'
      ? String(root.version)
      : '1.0';
  const version = importedVersion === '1' ? '1.0' : importedVersion;

  const workbook: Workbook = { version, metadata, runtime, cells };
  // The hardened reader has already decoded the entire input. Validate the
  // same mapping as a text save without encoding and parsing a second YAML tree.
  const parsed = parseWorkbookDocument(workbookMapping(workbook));
  if (!parsed.success || !parsed.workbook) return parsed;
  // ...then reject dependency cycles (parseWorkbook validates refs, not cycles).
  const cycles = detectCycles(buildDependencyGraph(parsed.workbook.cells));
  if (cycles.length > 0) {
    return { success: false, errors: cycles.map((c) => `Dependency cycle: ${c.join(' -> ')}`) };
  }
  return parsed;
}
