import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/index.js';

const child = fileURLToPath(new URL('./expression-promise-child.mjs', import.meta.url));

function runChild(mode: string): void {
  const result = spawnSync(process.execPath, [child, mode], {
    encoding: 'utf8',
    timeout: 15_000,
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(result.stdout).toContain('alive');
}

describe('evaluate and a rejected promise', () => {
  it('keeps the process alive when the scope holds a rejected promise', () => {
    runChild('scope-promise');
    runChild('nested-promise');
  });

  it('keeps the process alive when a scope function rejects', () => {
    runChild('scope-call');
    runChild('unsafe-call');
  });

  it('keeps the process alive when chiSquareTest rejects', () => {
    runChild('chi-square');
  });

  it('still returns the same promise for an unsafe caller to await', async () => {
    const pending = Promise.reject(new Error('awaited'));
    const result = evaluate('p', { p: pending }, { unsafe: true });
    expect(result).toBe(pending);
    await expect(result).rejects.toThrow('awaited');
  });
});
