import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Refs #2691: the consumer type fixtures assert rejected calls, constructors and method
// calls in separate negative fixtures instead of `@ts-expect-error` directives. Each INVALID
// line must still be reported by the compiler, so a declaration that starts accepting one
// of these forms fails here.
const fixtures = [
  './collection-type-consumer-invalid.mts',
  './vector-callback-type-consumer-invalid.mts',
  './public-type-scan-invalid.mts',
  '../expression/parse-and-evaluate/expression-type-consumer-invalid.mts',
].map((file) => fileURLToPath(new URL(file, import.meta.url)));

function tscErrors(file: string): string[] {
  const run = spawnSync(
    'bunx',
    [
      'tsc',
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--module',
      'nodenext',
      '--moduleResolution',
      'nodenext',
      '--skipLibCheck',
      file,
    ],
    { encoding: 'utf8', timeout: 300_000 }
  );
  return run.stdout.split('\n').filter((l) => l.includes('error TS'));
}

describe('negative consumer type fixtures are still rejected (Refs #2691)', () => {
  it.each(fixtures)(
    '%s reports an error on every INVALID line',
    (file) => {
      const lines = readFileSync(file, 'utf8').split('\n');
      const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
      const errored = new Set(tscErrors(file).map((l) => Number(/\((\d+),/.exec(l)?.[1])));
      expect(expected.length).toBeGreaterThan(0);
      expect(expected.filter((line) => !errored.has(line))).toEqual([]);
    },
    300_000
  );
});
