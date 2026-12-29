import { execFile } from 'node:child_process';
import {
  closeSync,
  fchmodSync,
  lstatSync,
  mkdtempSync,
  openSync,
  readSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Unit } from '@danielsimonjr/mathts-core';
import {
  AccessorNode,
  ArrayNode,
  AssignmentNode,
  BlockNode,
  ConditionalNode,
  ConstantNode,
  FunctionAssignmentNode,
  IndexNode,
  Node,
  ObjectNode,
  OperatorNode,
  ParenthesisNode,
  RangeNode,
  RelationalNode,
  createFunctionNode,
  createParse,
  createSymbolNode,
  defaultMathScope,
  parse as parseExpression,
} from '@danielsimonjr/mathts-expression';
import {
  buildDependencyGraph,
  buildRenderDoc,
  detectCycles,
  formatResult,
  packWorkbook,
  parseWorkbook,
  serializeWorkbook,
  toDOT,
  toHTML,
  toIpynb,
  toMermaid,
  toTeX,
  type Cell,
  type CellType,
  type RuntimeConfig,
  type Workbook,
  type WorkbookMetadata,
} from '@danielsimonjr/mathts-workbook';
import type { SceneExportFormat } from './contract.mjs';
import { sizeLimit, validated, validatedWorkbook } from './documents.mjs';

const execFileAsync = promisify(execFile);

let cachedTexParse: ((expr: string) => unknown) | undefined;

interface TexAstNode {
  isConstantNode?: boolean;
  isSymbolNode?: boolean;
  value?: unknown;
  name?: string;
  toTex(): string;
  toString(): string;
}

/**
 * Build a lightweight expression parser with `Unit` + `derivative.toTex` wired so
 * in-process TeX export matches `@danielsimonjr/mathts-functions`'s `parse().toTex()`
 * byte-for-byte without loading the full 7,000-export functions package (~1.16 s).
 */
function getTexParse(): (expr: string) => unknown {
  if (!cachedTexParse) {
    const formatDeriv = (expr: string, x: string, order: number): string => {
      const d = order === 1 ? `{d\\over d${x}}` : `{d^{${order}}\\over d${x}^{${order}}}`;
      return `${d}\\left[${expr}\\right]`;
    };
    let parseTex: (expr: string) => unknown;
    const derivativeStub = Object.assign(() => undefined, {
      toTex(deriv: { args: unknown[] }): string {
        const [a0, a1, a2] = deriv.args as Array<TexAstNode | undefined>;
        if (a0 && a1) {
          let sym = a1;
          if (sym.isConstantNode && typeof sym.value === 'string') {
            sym = parseTex(sym.value) as TexAstNode;
          }
          if (sym.isSymbolNode) {
            if (a2 && a2.isConstantNode && typeof a2.value === 'number') {
              return formatDeriv(a0.toString(), sym.name ?? sym.toString(), a2.value);
            }
            if (!a2) {
              const exprTex =
                a0.isConstantNode && typeof a0.value === 'string'
                  ? (parseTex(a0.value) as TexAstNode).toString()
                  : a0.toTex();
              return formatDeriv(exprTex, sym.toString(), 1);
            }
          }
        }
        throw new Error("The second parameter to 'derivative' is a non-string constant");
      },
    });
    // `chain`, `min`, and `sec` are functions in mathts-functions whose names collide
    // with units in Unit.UNITS; defining them here keeps SymbolNode._toTex() identical.
    const mathScope: Record<string, unknown> = {
      ...defaultMathScope,
      Unit,
      chain: () => undefined,
      min: () => undefined,
      sec: () => undefined,
      derivative: derivativeStub,
    };
    const SymbolNode = createSymbolNode({ math: mathScope, Unit, Node });
    const FunctionNode = createFunctionNode({ math: mathScope, Node, SymbolNode });
    parseTex = createParse({
      AccessorNode,
      ArrayNode,
      AssignmentNode,
      BlockNode,
      ConditionalNode,
      ConstantNode,
      FunctionAssignmentNode,
      FunctionNode,
      IndexNode,
      ObjectNode,
      OperatorNode,
      ParenthesisNode,
      RangeNode,
      RelationalNode,
      SymbolNode,
    });
    cachedTexParse = parseTex;
  }
  return cachedTexParse;
}

/** All export formats supported by the Workbench multi-format I/O engine (§10.4). */
export type ExportFormat =
  'html' | 'tex' | 'tex-fragment' | 'pdf' | 'ipynb' | 'json' | 'lean' | 'dot' | 'mermaid';

/** Subset of export formats that can render purely in-memory without writing to disk. */
export type InMemoryExportFormat =
  'html' | 'ipynb' | 'dot' | 'mermaid' | 'tex' | 'tex-fragment' | 'json';

/** Metadata describing one export format for dialogs, UI pickers, and validation. */
export interface ExportFormatInfo {
  readonly label: string;
  readonly extension: string;
  readonly mimeType: string;
  readonly filterName: string;
  readonly supportsStatic: boolean;
  readonly requiresRun: boolean;
  readonly description: string;
}

/** Registry of all §10.4 export formats and their capabilities. */
export const EXPORT_FORMATS: Readonly<Record<ExportFormat, ExportFormatInfo>> = Object.freeze({
  html: Object.freeze({
    label: 'HTML Report',
    extension: 'html',
    mimeType: 'text/html',
    filterName: 'HTML Document',
    supportsStatic: true,
    requiresRun: false,
    description:
      'Self-contained offline HTML5 report with native MathML equations and inline SVG charts.',
  }),
  tex: Object.freeze({
    label: 'LaTeX Document',
    extension: 'tex',
    mimeType: 'application/x-latex',
    filterName: 'LaTeX Document',
    supportsStatic: true,
    requiresRun: false,
    description:
      'Standalone LaTeX document with equation typesetting and native vector TikZ charts.',
  }),
  'tex-fragment': Object.freeze({
    label: 'LaTeX Fragment',
    extension: 'tex',
    mimeType: 'application/x-latex',
    filterName: 'LaTeX Fragment',
    supportsStatic: true,
    requiresRun: false,
    description:
      'Body-only LaTeX fragment suitable for \\input{} inclusion without a document preamble.',
  }),
  pdf: Object.freeze({
    label: 'PDF Document',
    extension: 'pdf',
    mimeType: 'application/pdf',
    filterName: 'PDF Document',
    supportsStatic: true,
    requiresRun: false,
    description: 'Compiled PDF document via a local LaTeX engine with vector TikZ figures.',
  }),
  ipynb: Object.freeze({
    label: 'Jupyter Notebook',
    extension: 'ipynb',
    mimeType: 'application/x-ipynb+json',
    filterName: 'Jupyter Notebook',
    supportsStatic: true,
    requiresRun: false,
    description:
      'Jupyter notebook (nbformat v4) with markdown prose, code outputs, and inline SVG charts.',
  }),
  json: Object.freeze({
    label: 'JSON Report',
    extension: 'json',
    mimeType: 'application/json',
    filterName: 'JSON Report',
    supportsStatic: true,
    requiresRun: false,
    description: 'Structured { ok, cells } execution or static status report in JSON format.',
  }),
  lean: Object.freeze({
    label: 'Lean 4 Source',
    extension: 'lean',
    mimeType: 'text/plain',
    filterName: 'Lean 4 Source',
    supportsStatic: true,
    requiresRun: false,
    description:
      'Static unchecked Lean 4 identity theorems generated via optional @danielsimonjr/mathts-lean.',
  }),
  dot: Object.freeze({
    label: 'Graphviz DOT',
    extension: 'dot',
    mimeType: 'text/vnd.graphviz',
    filterName: 'Graphviz DOT Graph',
    supportsStatic: true,
    requiresRun: false,
    description: 'Dependency graph in Graphviz DOT syntax (digraph deps).',
  }),
  mermaid: Object.freeze({
    label: 'Mermaid Diagram',
    extension: 'mmd',
    mimeType: 'text/vnd.mermaid',
    filterName: 'Mermaid Diagram',
    supportsStatic: true,
    requiresRun: false,
    description: 'Dependency graph as a Mermaid graph TD flowchart.',
  }),
});

/** Options for {@link exportWorkbookToFormat}. */
export interface ExportWorkbookOptions {
  workbook: Workbook;
  format: ExportFormat;
  outputPath: string;
  sourceFormat?: 'mtsw' | 'mdz';
  runBeforeExport?: boolean;
  trustMdz?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  writeSnapshot?: (path: string, wb: Workbook) => Promise<void>;
}

/** Options for {@link exportWorkbookInMemory}. */
export interface InMemoryExportOptions {
  sourceFormat?: 'mtsw' | 'mdz';
}

/** Result returned by {@link exportWorkbookToFormat}. */
export interface ExportWorkbookResult {
  format: ExportFormat;
  outputPath: string;
  bytes: number;
  mode: 'in-process' | 'subprocess';
  durationMs: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const STATIC_MDZ_WARNING =
  'Static MDZ preview. Stored values may be stale. No cells or tests were run.';
const POLLUTION_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ALL_CELL_TYPE_KEYS: readonly string[] = [
  'markdown',
  'code',
  'tensor',
  'equation',
  'visualization',
  'data',
  'test',
  'export',
];
const SUPPORTED_CELL_TYPES = new Set<CellType>([
  'code',
  'markdown',
  'data',
  'test',
  'equation',
  'visualization',
]);
const RESERVED_CELL_TYPES = new Set<string>(['tensor', 'export']);
const LOCK_CODES = new Set(['EPERM', 'EBUSY', 'EACCES']);
const RENAME_ATTEMPTS = 12;
let atomicCounter = 0;

/** Type guard for {@link ExportFormat}. */
export function isExportFormat(value: string): value is ExportFormat {
  return Object.prototype.hasOwnProperty.call(EXPORT_FORMATS, value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function findPollutionKeys(
  value: unknown,
  seen: WeakSet<object> = new WeakSet(),
  found: string[] = []
): string[] {
  if (!isPlainObject(value) && !Array.isArray(value)) return found;
  if (seen.has(value)) return found;
  seen.add(value);

  if (Array.isArray(value)) {
    for (const item of value) findPollutionKeys(item, seen, found);
    return found;
  }

  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    found.push('__proto__');
  }

  for (const key of Object.getOwnPropertyNames(value)) {
    if (POLLUTION_KEYS.has(key)) {
      found.push(key);
      continue;
    }
    findPollutionKeys(value[key], seen, found);
  }
  return found;
}

function assertNoPollution(value: unknown): void {
  const keys = findPollutionKeys(value);
  if (keys.length > 0) {
    throw new Error(`Disallowed key "${keys[0]}" (prototype pollution)`);
  }
}

/**
 * Parse a YAML snippet using `@danielsimonjr/mathts-workbook`'s own hardened
 * `parseWorkbook` parser (YAML core schema, merge disabled, pollution check),
 * without adding a direct dependency on `yaml` to `workbench/`.
 */
function parseYamlViaWorkbook(rawText: string): unknown {
  const clean = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const trimmed = clean.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      assertNoPollution(parsed);
      return parsed;
    } catch (error) {
      if (error instanceof Error && error.message.includes('prototype pollution')) {
        throw error;
      }
      // Valid YAML flow syntax (e.g. unquoted keys) is not strict JSON; fall through.
    }
  }

  // Strip optional leading document-start marker (`---`) and trailing end marker (`...`).
  const lines = clean.split('\n');
  let start = 0;
  while (start < lines.length && /^\s*(?:#.*)?$/.test(lines[start])) start++;
  if (start < lines.length && /^%YAML\b/.test(lines[start])) start++;
  if (start < lines.length && /^---(?=[ \t]|$)/.test(lines[start])) {
    const rest = lines[start].slice(3).trim();
    if (rest) {
      lines[start] = rest;
    } else {
      start++;
    }
  }
  let end = lines.length;
  while (end > start && /^\s*(?:#.*)?$/.test(lines[end - 1])) end--;
  if (end > start && /^\.\.\.\s*$/.test(lines[end - 1])) end--;

  const body = lines
    .slice(start, end)
    .map((line) => (line.length > 0 ? '    ' + line : ''))
    .join('\n');

  const wrapped = `version: '1.0'\ncells: []\nmetadata:\n  __payload:\n${body}\n`;
  const result = parseWorkbook(wrapped);
  if (!result.success || !result.workbook) {
    throw new Error(result.errors?.join('\n') || 'Invalid YAML');
  }
  const payload = (result.workbook.metadata as Record<string, unknown>).__payload;
  assertNoPollution(payload);
  return payload;
}

interface StaticJsonCellReport {
  id: string;
  type: string;
  status: 'success' | 'pass' | 'fail' | 'error' | 'not-run';
  output?: string;
  error?: string;
}

function buildStaticJsonReport(workbook: Workbook, staticArchive: boolean): string {
  const cells: StaticJsonCellReport[] = workbook.cells.map((c) => {
    if (c.type === 'markdown' || c.type === 'equation' || c.type === 'visualization') {
      return { id: c.id, type: c.type, status: 'success', output: c.content };
    }
    if (c.type === 'test') {
      // Stored assertions in an MDZ archive cannot attest that a test passed.
      if (staticArchive) {
        return { id: c.id, type: c.type, status: 'not-run' };
      }
      if (c.error !== undefined) {
        return { id: c.id, type: c.type, status: 'error', error: c.error };
      }
      if (typeof c.output === 'boolean') {
        return {
          id: c.id,
          type: c.type,
          status: c.output ? 'pass' : 'fail',
          output: formatResult(c.output),
          ...(c.output ? {} : { error: `Assertion failed in cell '${c.id}'` }),
        };
      }
      return { id: c.id, type: c.type, status: 'not-run' };
    }
    if (c.error !== undefined) {
      return { id: c.id, type: c.type, status: 'error', error: c.error };
    }
    if (c.output !== undefined) {
      return {
        id: c.id,
        type: c.type,
        status: 'success',
        output: formatResult(c.output),
      };
    }
    return { id: c.id, type: c.type, status: 'not-run' };
  });

  const ok = !staticArchive && cells.every((c) => c.status === 'success' || c.status === 'pass');
  const payload = staticArchive
    ? {
        ok,
        staticArchive: true,
        warning: STATIC_MDZ_WARNING,
        cells,
      }
    : { ok, cells };
  return JSON.stringify(payload, null, 2);
}

function renderValidatedInMemory(
  snapshot: Workbook,
  format: InMemoryExportFormat,
  staticArchive: boolean
): string {
  switch (format) {
    case 'dot':
      return toDOT(buildDependencyGraph(snapshot.cells));
    case 'mermaid':
      return toMermaid(buildDependencyGraph(snapshot.cells));
    case 'html':
      return toHTML(buildRenderDoc(snapshot, null, staticArchive), { parse: parseExpression });
    case 'ipynb':
      return toIpynb(buildRenderDoc(snapshot, null, staticArchive));
    case 'tex': {
      const hasEq = snapshot.cells.some((c) => c.type === 'equation');
      return toTeX(buildRenderDoc(snapshot, null, staticArchive), {
        parse: hasEq ? getTexParse() : undefined,
        fragment: false,
      });
    }
    case 'tex-fragment': {
      const hasEq = snapshot.cells.some((c) => c.type === 'equation');
      return toTeX(buildRenderDoc(snapshot, null, staticArchive), {
        parse: hasEq ? getTexParse() : undefined,
        fragment: true,
      });
    }
    case 'json':
      return buildStaticJsonReport(snapshot, staticArchive);
  }
}

/**
 * Pure in-memory export returning a formatted string without writing to disk or
 * spawning a subprocess. Supports `'html'`, `'ipynb'`, `'dot'`, `'mermaid'`,
 * `'tex'`, `'tex-fragment'`, and `'json'` (static report).
 */
export function exportWorkbookInMemory(
  workbook: Workbook,
  format: InMemoryExportFormat,
  options: InMemoryExportOptions = {}
): string {
  if (
    format !== 'html' &&
    format !== 'ipynb' &&
    format !== 'dot' &&
    format !== 'mermaid' &&
    format !== 'tex' &&
    format !== 'tex-fragment' &&
    format !== 'json'
  ) {
    throw new Error(`Format '${String(format)}' does not support in-memory export.`);
  }
  const snapshot = validatedWorkbook(workbook);
  return renderValidatedInMemory(snapshot, format, options.sourceFormat === 'mdz');
}

function isMdzPath(filePath: string): boolean {
  return /\.mdz[. ]*$/i.test(filePath);
}

function hasZipHeader(bytes: Buffer): boolean {
  return (
    bytes.length >= 4 &&
    (bytes.readUInt32LE(0) === 0x04034b50 ||
      bytes.readUInt32LE(0) === 0x06054b50 ||
      bytes.readUInt32LE(0) === 0x08074b50)
  );
}

/** Validate the extension, file type and existing contents before an export. */
function assertOutputPath(outputPath: string, format: ExportFormat | SceneExportFormat): string {
  if (typeof outputPath !== 'string' || !outputPath.trim()) {
    throw new Error('Export output path is required.');
  }
  const target = resolve(outputPath);
  if (isMdzPath(target)) {
    throw new Error('Use Save As MDZ to create an MDZ archive.');
  }
  const expectedExt = '.' + (isExportFormat(format) ? EXPORT_FORMATS[format].extension : format);
  if (extname(target).toLowerCase() !== expectedExt) {
    throw new Error(`Expected a ${expectedExt} file for ${format} export.`);
  }
  const stat = lstatSync(target, { throwIfNoEntry: false });
  if (stat) {
    if (!stat.isFile()) {
      throw new Error('Choose a regular file, not a directory or symbolic link.');
    }
    if (format !== 'pdf') {
      const fd = openSync(target, 'r');
      try {
        const header = Buffer.alloc(4);
        if (readSync(fd, header, 0, 4, 0) === 4 && hasZipHeader(header)) {
          throw new Error('Refusing to overwrite a ZIP archive with an export.');
        }
      } finally {
        closeSync(fd);
      }
    }
  }
  return target;
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** Validate and atomically save the rendered graph or scene in the selected format. */
export function writeVisualizationExport(
  path: string,
  format: SceneExportFormat,
  content: string | Uint8Array
): void {
  writeFileAtomic(assertOutputPath(path, format), content);
}

/** Replace one directory entry after writing all bytes, leaving hard-linked sources intact. */
function writeFileAtomic(target: string, content: string | Uint8Array): number {
  const bytes = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  const tmp = `${target}.${process.pid}.${++atomicCounter}.tmp`;
  const previous = lstatSync(target, { throwIfNoEntry: false });
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, bytes);
      if (process.platform !== 'win32' && previous?.isFile()) {
        fchmodSync(fd, previous.mode & 0o777);
      }
    } finally {
      closeSync(fd);
    }
    for (let attempt = 1; ; attempt++) {
      try {
        renameSync(tmp, target);
        return bytes.length;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (attempt >= RENAME_ATTEMPTS || code === undefined || !LOCK_CODES.has(code)) {
          throw error;
        }
        sleepSync(Math.min(10 * attempt, 50));
      }
    }
  } catch (error) {
    try {
      unlinkSync(tmp);
    } catch {
      // Best-effort cleanup of staging file.
    }
    throw error;
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeExportError(
  error: unknown,
  redactedPaths: readonly string[],
  signal?: AbortSignal
): Error {
  const errObj = error as {
    name?: string;
    code?: string | number;
    killed?: boolean;
    stderr?: string | Buffer;
    message?: string;
  } | null;

  if (signal?.aborted || errObj?.name === 'AbortError' || errObj?.code === 'ABORT_ERR') {
    return new Error('Export cancelled.');
  }
  if (errObj?.killed) {
    return new Error('Export timed out.');
  }

  const rawStderr =
    typeof errObj?.stderr === 'string'
      ? errObj.stderr.trim()
      : Buffer.isBuffer(errObj?.stderr)
        ? errObj.stderr.toString('utf8').trim()
        : '';
  let text = rawStderr || (typeof errObj?.message === 'string' ? errObj.message : String(error));

  // Redact any known temporary, snapshot, CLI, or output paths before generic scrubbing.
  const variants = new Set<string>();
  for (const p of [...redactedPaths, tmpdir()]) {
    if (!p) continue;
    variants.add(p);
    variants.add(p.replaceAll('\\', '/'));
    variants.add(p.replaceAll('/', '\\'));
  }
  const ordered = [...variants].sort((a, b) => b.length - a.length);
  const flags = process.platform === 'win32' ? 'gi' : 'g';
  for (const candidate of ordered) {
    text = text.replace(new RegExp(escapeRegExp(candidate), flags), '<path>');
  }

  // Strip any remaining absolute filesystem paths (Windows drive or POSIX root dirs).
  text = text
    .replace(/[A-Za-z]:\\[^\s'"<>|]+/g, '<path>')
    .replace(/[A-Za-z]:\/[^\s'"<>|]+/g, '<path>')
    .replace(/(?:^|[\s'":(])\/(?:tmp|var|private|Users|home|usr|opt|etc)\/[^\s'"<>):]+/g, (m) => {
      const lead = m[0] === '/' ? '' : m[0];
      return lead + '<path>';
    })
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) text = 'Export failed.';
  if (text.length > 400) text = text.slice(0, 397) + '...';
  return new Error(text);
}

function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Export cancelled.');
  }
}

/**
 * Export a validated workbook to any §10.4 format.
 *
 * - Fast in-process path (zero subprocess spawn, atomic write):
 *   `'dot'`, `'mermaid'`, and static `'tex'`, `'tex-fragment'`, `'json'`.
 * - Subprocess CLI path (`ELECTRON_RUN_AS_NODE=1`, `windowsHide: true`, timeout & `AbortSignal`):
 *   `'html'`, `'pdf'`, `'ipynb'`, `'lean'`, and any format with `runBeforeExport: true`.
 * - Enforces MDZ static trust invariants: MDZ exports stay static (`--no-run`) by default
 *   and reject `runBeforeExport: true` unless `trustMdz: true` is also supplied.
 */
export async function exportWorkbookToFormat(
  options: ExportWorkbookOptions
): Promise<ExportWorkbookResult> {
  return runExportWorkbookToFormat(options);
}

/**
 * Internal entry point for callers (e.g. {@link DesktopHost}) that already ran
 * {@link validatedWorkbook} prior to prompting for a destination path.
 */
export async function exportValidatedWorkbookToFormat(
  options: ExportWorkbookOptions,
  snapshot: Workbook
): Promise<ExportWorkbookResult> {
  return runExportWorkbookToFormat(options, snapshot);
}

async function runExportWorkbookToFormat(
  options: ExportWorkbookOptions,
  prevalidatedSnapshot?: Workbook
): Promise<ExportWorkbookResult> {
  const startedAt = performance.now();
  if (!options || typeof options !== 'object') {
    throw new Error('Invalid export options.');
  }
  const { format, signal } = options;
  if (typeof format !== 'string' || !isExportFormat(format)) {
    throw new Error(`Unsupported export format '${String(format)}'.`);
  }
  checkAborted(signal);

  const sourceFormat = options.sourceFormat ?? 'mtsw';
  if (sourceFormat !== 'mtsw' && sourceFormat !== 'mdz') {
    throw new Error(`Unsupported source format '${String(sourceFormat)}'.`);
  }
  const runBeforeExport = options.runBeforeExport === true;
  const trustMdz = options.trustMdz === true;
  if (sourceFormat === 'mdz' && runBeforeExport && !trustMdz) {
    throw new Error(
      'MDZ workbooks require explicit trust (trustMdz: true) before running cells during export.'
    );
  }

  const target = assertOutputPath(options.outputPath, format);
  const snapshot = prevalidatedSnapshot ?? validatedWorkbook(options.workbook);
  checkAborted(signal);

  // Fast in-process path: zero subprocess overhead for graph and static HTML/TeX/Jupyter/JSON exports.
  const canRunInProcess =
    format === 'dot' ||
    format === 'mermaid' ||
    (!runBeforeExport &&
      (format === 'html' ||
        format === 'ipynb' ||
        format === 'tex' ||
        format === 'tex-fragment' ||
        format === 'json'));

  if (canRunInProcess) {
    const rendered = renderValidatedInMemory(snapshot, format, sourceFormat === 'mdz');
    checkAborted(signal);
    const bytes = writeFileAtomic(target, rendered);
    return {
      format,
      outputPath: target,
      bytes,
      mode: 'in-process',
      durationMs: performance.now() - startedAt,
    };
  }

  // Subprocess CLI path for HTML, PDF, ipynb, Lean, or live-executed exports.
  const timeoutMs =
    typeof options.timeoutMs === 'number' &&
    Number.isFinite(options.timeoutMs) &&
    options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_TIMEOUT_MS;

  let dir: string | undefined;
  let source = '';
  let cli = '';
  try {
    dir = mkdtempSync(join(tmpdir(), 'mathts-export-'));
    source = join(dir, 'snapshot.' + sourceFormat);
    if (options.writeSnapshot) {
      await options.writeSnapshot(source, snapshot);
    } else if (sourceFormat === 'mdz') {
      const yamlBytes = Buffer.from(serializeWorkbook(snapshot), 'utf8');
      writeFileSync(source, packWorkbook(yamlBytes));
    } else {
      writeFileSync(source, serializeWorkbook(snapshot), 'utf8');
    }
    checkAborted(signal);

    const manifest = import.meta.resolve('@danielsimonjr/mathts-workbook/package.json');
    cli = fileURLToPath(new URL('dist/cli.js', manifest));
    const cliFormat = format === 'tex-fragment' ? 'tex' : format;
    const args: string[] = [cli, 'export', source, '--format', cliFormat];
    if (format === 'tex-fragment') {
      args.push('--fragment');
    }
    if (format === 'lean') {
      args.push('--no-run');
    } else if (runBeforeExport) {
      args.push('--run');
      if (sourceFormat === 'mdz') args.push('--trust');
    } else {
      args.push('--no-run');
    }
    args.push('-o', target);

    const env: NodeJS.ProcessEnv = {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      // Prevent MiKTeX from hanging headless PDF exports on interactive/network package prompts.
      ...(format === 'pdf' && process.env.MIKTEX_ENABLE_INSTALLER === undefined
        ? { MIKTEX_ENABLE_INSTALLER: 'f' }
        : {}),
    };

    await execFileAsync(process.execPath, args, {
      env,
      signal,
      timeout: timeoutMs,
      killSignal: 'SIGKILL',
      windowsHide: true,
    });

    const stat = lstatSync(target, { throwIfNoEntry: false });
    return {
      format,
      outputPath: target,
      bytes: stat?.size ?? 0,
      mode: 'subprocess',
      durationMs: performance.now() - startedAt,
    };
  } catch (error) {
    throw sanitizeExportError(error, [dir ?? '', source, target, cli], signal);
  } finally {
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
}

function isStructuredCellShape(cells: unknown[]): boolean {
  if (cells.length === 0) return true;
  return cells.some((raw) => {
    if (!isPlainObject(raw)) return false;
    const hasMtswTypeKey = ALL_CELL_TYPE_KEYS.some((key) =>
      Object.prototype.hasOwnProperty.call(raw, key)
    );
    return !hasMtswTypeKey && ('type' in raw || 'content' in raw);
  });
}

function normalizeStructuredDocument(root: Record<string, unknown>): Workbook {
  assertNoPollution(root);
  if (!Array.isArray(root.cells)) {
    throw new Error('Input must have a "cells" array.');
  }

  const rawVersion = root.version !== undefined ? String(root.version) : '1.0';
  const isV2 = rawVersion === '2.0' || rawVersion === '2';
  if (rawVersion !== '1.0' && rawVersion !== '1' && !isV2) {
    throw new Error('Unsupported workbook version. Workbench reads versions 1.0 and 2.0.');
  }

  const metadata: WorkbookMetadata = isPlainObject(root.metadata)
    ? (root.metadata as WorkbookMetadata)
    : {};

  let runtime: RuntimeConfig = { engine: 'mathts', execution: 'reactive' };
  if (root.runtime !== undefined) {
    if (!isPlainObject(root.runtime)) {
      throw new Error('Workbook "runtime" must be an object.');
    }
    const rt = root.runtime;
    runtime = {
      engine: rt.engine === 'custom' ? 'custom' : 'mathts',
      execution:
        rt.execution === 'reactive' || rt.execution === 'sequential' || rt.execution === 'manual'
          ? rt.execution
          : 'reactive',
    };
    if (typeof rt.timeout === 'number' && Number.isFinite(rt.timeout)) {
      runtime.timeout = rt.timeout;
    }
  }

  const cells: Cell[] = root.cells.map((raw, index) => {
    if (!isPlainObject(raw)) {
      throw new Error(`Cell at index ${index}: must be an object.`);
    }
    const id = raw.id;
    if (typeof id !== 'string' || !IDENTIFIER_RE.test(id)) {
      throw new Error(
        `Cell at index ${index}: id must be a valid identifier ([A-Za-z_][A-Za-z0-9_]*).`
      );
    }

    const rawType = raw.type;
    if (typeof rawType !== 'string' || !rawType) {
      throw new Error(`Cell "${id}": missing or invalid cell "type".`);
    }
    const v2Allowed =
      isV2 && (rawType === 'tensor' || rawType === 'export' || rawType === 'import');
    if (!v2Allowed && RESERVED_CELL_TYPES.has(rawType)) {
      throw new Error(`Cell "${id}": type '${rawType}' is reserved but not yet supported.`);
    }
    if (!v2Allowed && !SUPPORTED_CELL_TYPES.has(rawType as CellType)) {
      throw new Error(
        `Cell "${id}": unsupported cell type "${rawType}" (supported: ${[...SUPPORTED_CELL_TYPES].join(', ')}).`
      );
    }

    const content =
      typeof raw.content === 'string'
        ? raw.content
        : raw.content === null || raw.content === undefined
          ? ''
          : String(raw.content);

    const depsRaw = raw.dependsOn !== undefined ? raw.dependsOn : raw.depends_on;
    let dependsOn: string[] | undefined;
    if (depsRaw !== undefined) {
      if (!Array.isArray(depsRaw)) {
        throw new Error(`Cell "${id}": dependsOn must be an array of cell IDs.`);
      }
      dependsOn = depsRaw.map((dep) => {
        if (typeof dep !== 'string' || !IDENTIFIER_RE.test(dep)) {
          throw new Error(`Cell "${id}": invalid dependency id "${String(dep)}".`);
        }
        return dep;
      });
    }

    const cell: Cell = { id, type: rawType as CellType, content };
    if (dependsOn && dependsOn.length > 0) cell.dependsOn = dependsOn;
    if (isPlainObject(raw.metadata) && Object.keys(raw.metadata).length > 0) {
      cell.metadata = raw.metadata;
    }
    if (raw.output !== undefined) cell.output = raw.output;
    if (raw.error !== undefined) cell.error = String(raw.error);
    return cell;
  });

  const candidate: Workbook = { version: isV2 ? '2.0' : '1.0', metadata, runtime, cells };
  // Re-run through the canonical hardened validator.
  return validatedWorkbook(candidate);
}

/**
 * Import a JSON or YAML structured workbook document (matching `mtsw import` shape
 * `{ metadata?, runtime?, version?, cells: [{ id, type, content, dependsOn? }] }`)
 * or a standard `.mtsw` YAML workbook.
 *
 * Enforces the 4 MiB size limit, prototype-pollution checks, identifier validation,
 * cell-type validation, reference integrity, and dependency-cycle rejection.
 */
export function importStructuredWorkbook(sourceText: string): Workbook {
  if (typeof sourceText !== 'string' || !sourceText.trim()) {
    throw new Error('Empty workbook content.');
  }
  if (Buffer.byteLength(sourceText, 'utf8') > sizeLimit) {
    throw new Error('Workbook exceeds 4 MiB.');
  }

  const clean = sourceText.replace(/^\uFEFF/, '');
  const trimmed = clean.trim();

  // Validate the original bytes before JSON.parse can discard duplicate keys
  // or a structured fallback can reinterpret a partial document as valid.
  const direct = parseWorkbook(clean);
  const syntax = direct.errors?.find((error) => error.startsWith('Parse error:'));
  if (syntax) throw new Error(syntax.split('\n', 1)[0]);
  if (direct.errors?.some((error) => error.includes('prototype pollution'))) {
    throw new Error(direct.errors.join('\n'));
  }

  // Strict JSON document (structured `mtsw import` shape or `.mtsw` JSON).
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsedJson: unknown;
    let isJson = false;
    try {
      parsedJson = JSON.parse(trimmed);
      isJson = true;
    } catch {
      // May be YAML flow syntax; fall through to YAML parsing.
    }
    if (isJson) {
      assertNoPollution(parsedJson);
      if (!isPlainObject(parsedJson) || !Array.isArray(parsedJson.cells)) {
        throw new Error('Input must be an object with a "cells" array.');
      }
      if (isStructuredCellShape(parsedJson.cells)) {
        return normalizeStructuredDocument(parsedJson);
      }
      return validated(trimmed);
    }
  }

  // Standard `.mtsw` YAML path first.
  if (direct.success && direct.workbook) {
    if (direct.warnings?.length) {
      throw new Error(direct.warnings.join('\n'));
    }
    if (
      direct.workbook.version !== '1.0' &&
      direct.workbook.version !== '1' &&
      direct.workbook.version !== '2.0' &&
      direct.workbook.version !== '2'
    ) {
      throw new Error('Unsupported workbook version. Workbench reads versions 1.0 and 2.0.');
    }
    const [cycle] = detectCycles(buildDependencyGraph(direct.workbook.cells));
    if (cycle) {
      throw new Error('Dependency cycle: ' + cycle.join(' → '));
    }
    return direct.workbook;
  }

  // Fallback: structured YAML matching `mtsw import` shape.
  let structured: unknown;
  try {
    structured = parseYamlViaWorkbook(clean);
  } catch (error) {
    if (error instanceof Error && error.message.includes('prototype pollution')) {
      throw error;
    }
    throw new Error(direct.errors?.join('\n') || errMessage(error));
  }

  if (!isPlainObject(structured) || !Array.isArray(structured.cells)) {
    throw new Error(direct.errors?.join('\n') || 'Input must be an object with a "cells" array.');
  }

  if (isStructuredCellShape(structured.cells)) {
    return normalizeStructuredDocument(structured);
  }

  throw new Error(direct.errors?.join('\n') || 'Invalid workbook.');
}
