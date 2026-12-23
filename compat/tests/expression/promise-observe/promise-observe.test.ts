import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';

const child = fileURLToPath(new URL('./promise-observe-child.mjs', import.meta.url));
const math = create(all);

function runChild(mode: string): void {
  const result = spawnSync('bun', [child, mode], {
    encoding: 'utf8',
    timeout: 20_000,
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(result.stdout).toContain('alive');
}

describe('compat evaluate and a rejected promise', () => {
  it('keeps the process alive when the default evaluator ignores chiSquareTest', () => {
    runChild('default-chi-square');
    runChild('default-nested');
  }, 30_000);

  it('keeps the process alive when a scope function rejects', () => {
    runChild('default-scope-call');
    runChild('safe-scope-call');
  }, 30_000);

  it('still lets a caller await chiSquareTest', async () => {
    const observed = [10, 20, 30];
    const expected = [20, 20, 20];
    const direct = await math.chiSquareTest(observed, expected);
    const fromExpression = await math.evaluate('chiSquareTest(observed, expected)', {
      observed,
      expected,
    });
    expect(fromExpression).toEqual(direct);
  });
});
