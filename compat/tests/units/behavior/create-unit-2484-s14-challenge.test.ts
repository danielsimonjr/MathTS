import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import * as compat from '../../../src/index.js';

// Challenge for slice 14 (Refs #2484, Refs #1855): the named `createUnit`
// export still declares `unknown`, unlike mathjs 15.3.0.
const fixture = fileURLToPath(
  new URL('../reflection-and-types/create-unit-2484-s14-challenge-consumer.mts', import.meta.url)
);

describe('named createUnit matches mathjs 15.3.0 (challenge, Refs #2484)', () => {
  it('returns a Unit from the named export in both runtimes', () => {
    expect(mathjs.isUnit(mathjs.createUnit('s14chalRt', '1 m'))).toBe(true);
    expect(compat.isUnit(compat.createUnit('s14chalRt', '1 m'))).toBe(true);
  });

  it('declares the named export result as Unit', () => {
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
        fixture,
      ],
      { encoding: 'utf8', timeout: 300_000 }
    );
    expect(run.stdout.split('\n').filter((l) => l.includes('error TS'))).toEqual([]);
  }, 300_000);
});
