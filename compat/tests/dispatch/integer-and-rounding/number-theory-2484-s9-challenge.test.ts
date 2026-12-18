import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Challenge for PR #2723 (Refs #2484, Refs #1855); findings in
// compat/docs/baseline/1855-07-issue-2484-s9-challenge.md.
const invalid = fileURLToPath(
  new URL('../../types/number-theory-2484-s9-challenge-invalid.mts', import.meta.url)
);
const valid = fileURLToPath(
  new URL('../../types/number-theory-2484-s9-challenge-valid.mts', import.meta.url)
);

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

describe('gcd/lcm/hypot declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('rejects calls that throw in both runtimes', () => {
    const lines = readFileSync(invalid, 'utf8').split('\n');
    const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
    const errored = new Set(tscErrors(invalid).map((l) => Number(/\((\d+),/.exec(l)?.[1])));
    expect(expected.filter((line) => !errored.has(line))).toEqual([]);
  }, 300_000);

  it('types results both runtimes agree on', () => {
    expect(tscErrors(valid)).toEqual([]);
  }, 300_000);
});
