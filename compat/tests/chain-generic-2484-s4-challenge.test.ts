import { describe, it, expect } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(
  new URL('./chain-generic-2484-s4-type-consumer.mts', import.meta.url)
);

describe('MathJsChain<T> propagates through methods like mathjs 15.3.0 (Refs #2484)', () => {
  it('strict NodeNext tsc reports no diagnostics on the chain fixture', () => {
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
