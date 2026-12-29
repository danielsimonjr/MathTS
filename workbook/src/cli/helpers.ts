import { readDocument, type DocumentFile } from '../execution/document-file.js';
import { SCHEMA_VERSION, defaultWorkbookFormat } from '../document/contract.js';

function workbookSuffix(path: string) {
  if (/\.(mdz|mtsw|ya?ml)[. ]+$/i.test(path)) {
    throw new Error('Ambiguous workbook filename. Remove trailing dots and spaces.');
  }
  const suffix = /\.(mdz|mtsw|ya?ml)$/i.exec(path)?.[0];
  if (!suffix) return undefined;
  return { suffix, format: suffix.toLowerCase() === '.mdz' ? 'mdz' : 'mtsw' };
}

/** Resolve a scaffold name or an explicit import format without overriding a filename. */
export function workbookTarget(path: string, formats?: string[], name?: string) {
  const requested = formats?.[0];
  if (
    (formats?.length ?? 0) > 1 ||
    (requested !== undefined && requested !== 'mtsw' && requested !== 'mdz')
  ) {
    throw new Error('Specify one workbook format: --format mtsw or --format mdz');
  }
  const output = workbookSuffix(path);
  const named = name ? workbookSuffix(name)?.format : undefined;
  if (named && output && named !== output.format) {
    throw new Error('Workbook name and output filename disagree');
  }
  const explicit = output?.format ?? named;
  if (explicit && requested && explicit !== requested) {
    throw new Error('Workbook filename and --format disagree');
  }
  const format = requested ?? explicit ?? defaultWorkbookFormat();
  const suffix = output?.suffix;
  return { format, target: suffix ? path : `${path}.${format}`, suffix: suffix ?? '.' + format };
}

/**
 * Build the unified --json envelope as a string. Uses a cycle- and BigInt-safe
 * replacer so it can NEVER throw — a workbook with a circular value (YAML
 * anchors/aliases) or a BigInt must still produce a valid envelope, preserving
 * the "envelope always emitted" contract.
 */
export function jsonEnvelope(
  command: string,
  ok: boolean,
  data: unknown,
  problems: string[] = []
): string {
  // Ancestor stack: only a value that is its own ancestor is circular. A shared
  // (diamond) reference reached via two sibling paths is serialized in full both
  // times. JSON.stringify calls the replacer with `this` = the parent holder, so
  // unwinding the stack to `this` tracks the current path.
  const ancestors: object[] = [];
  const replacer = function (this: unknown, _key: string, value: unknown): unknown {
    if (typeof value === 'bigint') return `${value}n`;
    if (value !== null && typeof value === 'object') {
      while (ancestors.length > 0 && ancestors[ancestors.length - 1] !== this) ancestors.pop();
      if (ancestors.includes(value)) return '[Circular]';
      ancestors.push(value);
    }
    return value;
  };
  return JSON.stringify(
    {
      schemaVersion: { major: SCHEMA_VERSION.major, minor: SCHEMA_VERSION.minor },
      command,
      ok,
      data,
      problems: problems ?? [],
    },
    replacer,
    2
  );
}

/** Flags that consume the following argument as their value. */
const VALUE_FLAGS = new Set([
  '-f',
  '--format',
  '-t',
  '--template',
  '-c',
  '--cell',
  '--timeout',
  '--expect-hash',
  '--type',
  '--id',
  '--content',
  '--content-file',
  '--depends-on',
  '--before',
  '--after',
  '--at',
  '--title',
  '--author',
  '--description',
  '--tags',
  '-o',
  '--output',
]);

/**
 * First argument that is neither a flag nor the value of a value-flag, so the
 * filename is found regardless of where flags appear (`graph -f mermaid file`
 * and `graph file -f mermaid` both work).
 */
export function firstPositional(args: string[]): string | undefined {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (VALUE_FLAGS.has(arg)) {
      i++; // skip this flag's value
      continue;
    }
    if (!arg.startsWith('-')) return arg;
  }
  return undefined;
}

/** Return the argument after the first occurrence of the flag. */
export function flagValue(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

/** Verify an input file once and retain its identity for conditional write-back. */
export function readFile(file: string): DocumentFile | { error: string } {
  try {
    return readDocument(file);
  } catch (error) {
    return {
      error: `Cannot read file '${file}': ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/** Format each item as an indented bullet. */
export function bullets(items: string[]): string {
  return items.map((item) => `  - ${item}`).join('\n');
}

/** Extract the error message or convert the thrown value to text. */
export function errMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** All non-flag positional args, skipping value-flag values. */
export function positionals(args: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (VALUE_FLAGS.has(a)) {
      i++;
      continue;
    }
    if (!a.startsWith('-')) out.push(a);
  }
  return out;
}
