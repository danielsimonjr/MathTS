import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const fixtures = [
  './chain-generic-2484-s4-type-consumer.mts',
  './chain-members-2484-s6-type-consumer.mts',
  './chain-members-2484-s6-challenge-type-consumer.mts',
  './chain-rounding-2484-s7-type-consumer.mts',
  './chain-predicates-2484-s8-type-consumer.mts',
  './chain-predicates-2484-s8-challenge-type-consumer.mts',
  './chain-number-theory-2484-s9-type-consumer.mts',
  './chain-conversions/chain-conversions-2484-s10-type-consumer.mts',
  './chain-cube-cbrt-2484-s11-type-consumer.mts',
  '../../linear-algebra/solvers-and-products/chain-linear-solve-2484-s12-type-consumer.mts',
  './chain-clone-boolean-2484-s13-type-consumer.mts',
  './chain-clone-boolean-2484-s13-challenge-type-consumer.mts',
].map((file) => fileURLToPath(new URL(file, import.meta.url)));

describe('MathJsChain<T> propagates through methods like mathjs 15.3.0 (Refs #2484)', () => {
  it('strict NodeNext tsc reports no diagnostics on the chain fixtures', () => {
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
        ...fixtures,
      ],
      { encoding: 'utf8', timeout: 300_000 }
    );
    expect(run.stdout.split('\n').filter((l) => l.includes('error TS'))).toEqual([]);
  }, 300_000);
});
