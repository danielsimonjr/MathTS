import { readFileSync } from 'node:fs';
import { isMdzPath } from '../execution/fs-atomic.js';
import { SCHEMA_VERSION } from '../document/contract.js';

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

/** Read a UTF-8 file or return a diagnostic for the command. */
export function readFile(file: string): { content?: string; error?: string } {
  if (isMdzPath(file)) return { error: 'Use mtsw extract to recover an MDZ workbook first' };
  try {
    return { content: readFileSync(file, 'utf-8') };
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
