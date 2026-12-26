/**
 * `scripts/gen-public-overloads.mjs`: the type aliases it reads, the per-export `sigTypes`
 * override, the `fallback` lines, and the public overloads that the committed manifest writes
 * for the typed-return contract (median, mode, mad, parallelFFT).
 *
 * The first group runs the real script on a fixture folder (`--root`), so it needs no change
 * of the repository files.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const FUNCTIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), '../..');
const SCRIPT = join(FUNCTIONS_DIR, 'scripts/gen-public-overloads.mjs');
const GENERATED = join(FUNCTIONS_DIR, 'types/public-overloads.generated.d.ts');

/** Files that the script reads from every root, to check that the public option types agree. */
const OPTION_FILES = [
  '../matrix/src/bridge/reduction-input.ts',
  'types/stat-reduce-options.d.ts',
  'src/support/evaluate.ts',
  'types/physics-evaluate-options.d.ts',
];

let scratch = '';
let counter = 0;

beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), 'gen-overloads-'));
});

afterAll(() => {
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

type Run = { out: string; error: string };

/** Run the generator on a fixture root with one source file and a manifest. */
function generate(source: string, entry: Record<string, unknown>): Run {
  const root = join(scratch, `root-${counter++}`);
  mkdirSync(join(root, 'src/typed'), { recursive: true });
  mkdirSync(join(root, '../matrix/src/bridge'), { recursive: true });
  mkdirSync(join(root, 'src/support'), { recursive: true });
  mkdirSync(join(root, 'types'), { recursive: true });
  for (const file of OPTION_FILES) copyFileSync(join(FUNCTIONS_DIR, file), join(root, file));
  writeFileSync(join(root, 'src/typed/fixture.ts'), source);
  writeFileSync(
    join(root, 'types/public-overloads.manifest.json'),
    JSON.stringify({ exports: [{ source: 'src/typed/fixture.ts', ...entry }] })
  );
  try {
    execFileSync(process.execPath, [SCRIPT, `--root=${root}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    return { out: '', error: String((error as { stderr?: unknown }).stderr ?? error) };
  }
  return {
    out: readFileSync(join(root, 'types/public-overloads.generated.d.ts'), 'utf8'),
    error: '',
  };
}

describe('gen-public-overloads: rest parameters', () => {
  it('puts a union element of a rest parameter in parentheses', () => {
    const SOURCE = [
      "export const f = mathTyped('f', {",
      "  '...number | Fraction': (values: unknown[]): number => values.length,",
      "  '...number': (values: number[]): number => values.length,",
      '});',
      '',
    ].join('\n');
    const { out, error } = generate(SOURCE, { name: 'f' });
    expect(error).toBe('');
    expect(out).toContain('(...rest: (number | Fraction)[]): number;');
    expect(out).toContain('(...rest: number[]): number;');
  });
});

describe('gen-public-overloads: type aliases', () => {
  const SOURCE = [
    'type Poly = number[]; // ascending powers; a note with a semicolon',
    'type Pair = [number, string]; // a tuple',
    'type Box = { a: number; b: string };',
    "export const f = mathTyped('f', {",
    '  number: (x: number): Poly => [x],',
    '  string: (x: string): Pair => [1, x],',
    "  Float64Array: (x: Float64Array): Box => ({ a: x.length, b: 'x' }),",
    '});',
    '',
  ].join('\n');

  it('reads an alias value up to its own `;`, with or without a trailing comment', () => {
    const { out, error } = generate(SOURCE, { name: 'f' });
    expect(error).toBe('');
    expect(out).toContain('  (a: number): number[];');
    expect(out).toContain('  (a: string): [number, string];');
    expect(out).toContain('  (a: NumberTypedArray): { a: number; b: string };');
  });
});

describe('gen-public-overloads: sigTypes override', () => {
  const SOURCE = [
    "export const g = mathTyped('g', {",
    '  Array: (xs: number[]): number => xs.length,',
    "  'Array | Matrix, number': (xs: number[], n: number): number => n,",
    "  '...': (args: unknown[]): unknown => args,",
    '});',
    '',
  ].join('\n');

  it('keeps the shared mapping when the export has no override', () => {
    const { out, error } = generate(SOURCE, { name: 'g' });
    expect(error).toBe('');
    expect(out).toContain('  (a: number[] | number[][]): number;');
    expect(out).toContain('  (a: number[] | Matrix, b: number): number;');
  });

  it('replaces the type of a name for that export only', () => {
    const { out, error } = generate(SOURCE, {
      name: 'g',
      sigTypes: { Array: 'number[]', 'Array | Matrix': 'number[] | number[][] | Matrix' },
    });
    expect(error).toBe('');
    expect(out).toContain('  (a: number[]): number;');
    expect(out).not.toContain('(a: number[] | number[][]): number;');
    expect(out).toContain('  (a: number[] | number[][] | Matrix, b: number): number;');
  });

  it('writes the manifest fallback lines after the specific overloads', () => {
    const { out, error } = generate(SOURCE, {
      name: 'g',
      fallback: ['(...rest: number[]): number;', '(...rest: unknown[]): unknown;'],
    });
    expect(error).toBe('');
    const block = out.slice(out.indexOf('export interface GCallable'), out.indexOf('PublicG'));
    const lines = block.split('\n').map((line) => line.trim());
    expect(lines.indexOf('(...rest: number[]): number;')).toBeGreaterThan(
      lines.indexOf('(a: number[] | Matrix, b: number): number;')
    );
    expect(lines.indexOf('(...rest: unknown[]): unknown;')).toBeGreaterThan(
      lines.indexOf('(...rest: number[]): number;')
    );
  });

  it('fails when an override name matches no signature part', () => {
    const { out, error } = generate(SOURCE, { name: 'g', sigTypes: { Float32Array: 'number[]' } });
    expect(out).toBe('');
    expect(error).toContain('g: sigTypes "Float32Array" matches no signature part');
  });
});

describe('gen-public-overloads: leadingOverloads', () => {
  const SOURCE = [
    "export const h = mathTyped('h', {",
    '  Number: (x: number): number => x,',
    "  'Array | Matrix': (a: number[]): number => a.length,",
    "  '...': (args: unknown[]): unknown => args,",
    '});',
    '',
  ].join('\n');
  const LEAD = ['(A: number[][]): number;', '(A: readonly number[][]): number;'];
  const blockOf = (out: string): string[] =>
    out
      .slice(out.indexOf('export interface HCallable'), out.indexOf('PublicH'))
      .split('\n')
      .map((line) => line.trim());

  it('writes the lines first among the overloads of that key, in the listed order', () => {
    const { out, error } = generate(SOURCE, {
      name: 'h',
      leadingOverloads: { 'Array | Matrix': LEAD },
    });
    expect(error).toBe('');
    const lines = blockOf(out);
    const generic = lines.indexOf('(a: number[] | Matrix): number;');
    expect(generic).toBeGreaterThan(0);
    expect(lines.indexOf(LEAD[0])).toBe(generic - 2);
    expect(lines.indexOf(LEAD[1])).toBe(generic - 1);
  });

  it('writes nothing extra when the entry has no leadingOverloads', () => {
    const { out, error } = generate(SOURCE, { name: 'h' });
    expect(error).toBe('');
    expect(blockOf(out)).not.toContain(LEAD[0]);
  });

  it('fails when a key matches no signature key', () => {
    const { out, error } = generate(SOURCE, {
      name: 'h',
      leadingOverloads: { 'Array, Array': LEAD },
    });
    expect(out).toBe('');
    expect(error).toContain('h: leadingOverloads "Array, Array" matches no signature key');
  });

  it('fails when the lines are not an array of strings', () => {
    const { out, error } = generate(SOURCE, {
      name: 'h',
      leadingOverloads: { 'Array | Matrix': '(A: number[][]): number;' },
    });
    expect(out).toBe('');
    expect(error).toContain('h: leadingOverloads "Array | Matrix" must be an array of strings');
  });

  it('the committed det block keeps its two number[][] lines ahead of the generic line', () => {
    const text = readFileSync(GENERATED, 'utf8');
    const start = text.indexOf('export interface DetCallable {');
    const lines = text
      .slice(start, text.indexOf('\n}\n', start))
      .split('\n')
      .map((line) => line.trim());
    expect(lines.slice(1, 4)).toEqual([
      '(A: number[][]): number;',
      '(A: readonly number[][]): number;',
      '(a: number[] | Matrix): number | BigNumber | Complex;',
    ]);
  });
});

describe('gen-public-overloads: the typed-return contract in the committed files', () => {
  const text = readFileSync(GENERATED, 'utf8');
  const interfaceOf = (name: string, source = text): string => {
    const start = source.indexOf(`export interface ${name} {`);
    expect(start, `${name} is declared`).toBeGreaterThanOrEqual(0);
    return source.slice(start, source.indexOf('\n}\n', start));
  };

  it('parallelFFT takes a vector: no 2-D overload', () => {
    expect(text).toContain(
      "export type { ParallelFFTCallable, PublicParallelFFT } from '@danielsimonjr/mathts-signal/internal';"
    );
    const signal = readFileSync(
      join(FUNCTIONS_DIR, '../signal/src/overloads.generated.ts'),
      'utf8'
    );
    const block = interfaceOf('ParallelFFTCallable', signal);
    expect(block).toContain('(a: readonly number[]): {');
    expect(block).toContain('(a: NumberTypedArray): Promise<{');
    expect(block).not.toContain('number[][]');
  });

  it.each(['MedianCallable', 'ModeCallable', 'MadCallable'])(
    '%s takes a readonly vector, a readonly 2-D array and a Matrix (#964)',
    (name) => {
      expect(interfaceOf(name)).toContain(
        '(a: readonly number[] | readonly (readonly number[])[] | Matrix)'
      );
      expect(interfaceOf(name)).not.toContain('(a: number[] | number[][] | Matrix)');
    }
  );

  it.each(['MedianCallable', 'ModeCallable', 'MadCallable'])(
    '%s has no zero-argument and no bare rest overload; its last overload takes a collection (#964)',
    (name) => {
      const block = interfaceOf(name);
      expect(block).not.toContain('(...rest: unknown[]): unknown;');
      expect(block).not.toContain('(...rest: number[])');
      expect(block).toContain('(first: number, ...rest: number[])');
      const overloads = block
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.endsWith(';') && !line.startsWith('readonly'));
      expect(overloads[overloads.length - 1]).toMatch(
        /^\(a: readonly unknown\[\] \| (NumberTypedArray \| )?Matrix/
      );
    }
  );

  it('the dimension form returns one number per slice for a 2-D input', () => {
    expect(interfaceOf('MedianCallable')).toContain(
      '(a: readonly number[] | readonly (readonly number[])[] | Matrix, b: number | BigNumber): number | number[];'
    );
  });
});
