/**
 * Machine-contract constants shared by the CLI and the public API.
 *
 * `SCHEMA_VERSION` is the version of the `--json` envelope shape. Clients
 * negotiate with the rule: ignore unknown fields when `major` matches; refuse
 * on a `major` mismatch. Additive fields bump `minor`; breaking changes bump
 * `major`.
 */
export const SCHEMA_VERSION = { major: 1, minor: 1 } as const;

/** Resolve the v1 creation policy per request. Browser clients have no process environment. */
export function defaultWorkbookFormat(): 'mdz' | 'mtsw' {
  const format = globalThis.process?.env?.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  if (format === undefined || format === 'mdz') return 'mdz';
  if (format === 'mtsw') return 'mtsw';
  throw new Error('MATHTS_WORKBOOK_DEFAULT_FORMAT must be mdz or mtsw.');
}

/** Package/engine version reported by `--version`, `capabilities`, and serve. */
// Injected at build time by tsdown's `define` (see tsdown.config.ts) from this
// package's package.json version, so VERSION can never drift (and `mtsw
// version` always reports the real published version).
declare const __PKG_VERSION__: string;
export const VERSION: string = readDefinedPkgVersion();

function readDefinedPkgVersion(): string {
  try {
    return __PKG_VERSION__;
  } catch (error) {
    if (error instanceof ReferenceError) {
      const injected = (globalThis as Record<string, unknown>)[['__PKG', 'VERSION__'].join('_')];
      if (typeof injected === 'string') return injected;
    }
    throw error;
  }
}

/** Canonical dispatchable command list (advertised by `capabilities`; a test guards drift). */
export const COMMAND_NAMES = [
  'run',
  'describe',
  'validate',
  'graph',
  'strip',
  'new',
  'capabilities',
  'templates',
  'cell',
  'serve',
  'functions',
  'meta',
  'import',
  'export',
  'pack',
  'extract',
] as const;
