/**
 * Engine introspection shared by the CLI (`capabilities`, `functions`) and the
 * serve JSON-RPC router. Imports only constants + the math package, so both the
 * CLI and the RPC layer can use it without an import cycle.
 */

import { getFunctionsSync } from '../execution/lazy-functions.js';
import { VERSION, SCHEMA_VERSION, COMMAND_NAMES, defaultWorkbookFormat } from './contract.js';
import { SUPPORTED_CELL_TYPES } from './parser.js';

let functionsCache: { functions: string[]; constants: string[] } | undefined;

/**
 * Names a code cell can call/use, from the exported surface of
 * `@danielsimonjr/mathts-functions`. Names only (no signatures); computed once.
 * Best-effort — the exported surface, not the engine's full internal symbol table.
 */
export function listFunctions(): { functions: string[]; constants: string[] } {
  if (functionsCache) return functionsCache;
  const mathFunctions = getFunctionsSync();
  const functions: string[] = [];
  const constants: string[] = [];
  for (const [name, value] of Object.entries(mathFunctions)) {
    if (typeof value === 'function') functions.push(name);
    else if (value !== null && typeof value !== 'object') constants.push(name);
  }
  functionsCache = { functions: functions.sort(), constants: constants.sort() };
  return functionsCache;
}

/** Per-cell-type content schema, for discoverability (esp. the chart spec). */
const CELL_SCHEMAS: Record<string, string> = {
  code: 'MathTS expression; the cell output is its evaluated value',
  markdown: 'Markdown text (rendered to HTML on export)',
  equation: 'MathTS expression syntax, rendered to MathML on export (display-only)',
  test: 'Boolean MathTS expression; true = pass, false = fail',
  data: 'A YAML/JSON literal value (e.g. a numeric array)',
  visualization:
    'YAML chart spec: { type: line|scatter|bar, title?, x: {label?, data}, y: {label?, data} }; ' +
    'data = a dependency cell id (numeric array) or an inline array',
};

/**
 * Report CLI and session capabilities, including the current v1 creation default.
 * Version 2 workbooks always require YAML. Explicit filenames override the default.
 * @returns Engine version, document formats, cell types, commands and feature flags.
 * @throws If MATHTS_WORKBOOK_DEFAULT_FORMAT is set to an unsupported value.
 */
export function capabilitiesInfo(): {
  name: string;
  version: string;
  schemaVersion: typeof SCHEMA_VERSION;
  formats: { supported: string[]; default: 'mdz' | 'mtsw'; requiresTrust: string[] };
  cellTypes: { supported: string[]; deferred: string[] };
  cellSchemas: Record<string, string>;
  commands: string[];
  features: Record<string, boolean>;
} {
  return {
    name: 'mtsw',
    version: VERSION,
    schemaVersion: SCHEMA_VERSION,
    formats: {
      supported: ['mtsw', 'mdz'],
      default: defaultWorkbookFormat(),
      requiresTrust: ['mdz'],
    },
    cellTypes: {
      supported: [...SUPPORTED_CELL_TYPES],
      deferred: ['tensor', 'export'],
    },
    cellSchemas: CELL_SCHEMAS,
    commands: [...COMMAND_NAMES],
    features: {
      json: true,
      write: true,
      runCell: true,
      editCell: true,
      serve: true,
      incremental: true,
      functions: true,
      import: true,
      export: true,
      mdzTransfer: true,
      mdzRead: true,
      mdzWrite: true,
    },
  };
}
