import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createEvaluate } from '../../src/evaluator/evaluate.js';
import { createParse } from '../../src/parsing/parse.js';

const parse = createParse();
const evaluate = createEvaluate(parse, {});
const child = fileURLToPath(new URL('./promise-observe-child.mjs', import.meta.url));

function runChild(mode: string): void {
  const result = spawnSync('bun', [child, mode], {
    encoding: 'utf8',
    timeout: 10_000,
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(result.stdout).toContain('alive');
}

describe('a rejected promise produced by an expression', () => {
  it('does not end the process when the safe evaluator refuses a scope promise', () => {
    runChild('safe-symbol');
    runChild('safe-nested');
  });

  it('does not end the process when a scope function or method rejects', () => {
    runChild('safe-call');
    runChild('safe-method');
    runChild('safe-block');
  });

  it('does not end the process when the unsafe evaluator returns a promise the caller ignores', () => {
    runChild('unsafe-symbol');
    runChild('unsafe-nested');
    runChild('unsafe-call');
    runChild('unsafe-method');
  });

  it('does not end the process on the factory compile path', () => {
    runChild('factory-symbol');
    runChild('factory-nested');
    runChild('factory-call');
    runChild('factory-method');
  });

  it('still lets a caller await the same rejected promise', async () => {
    const pending = Promise.reject(new Error('awaited'));
    const result = evaluate('p', { p: pending }, { unsafe: true });
    expect(result).toBe(pending);
    await expect(result).rejects.toThrow('awaited');
  });

  it('still lets a caller await a promise returned by a scope function', async () => {
    const result = evaluate(
      'f()',
      {
        f: async () => {
          throw new Error('call awaited');
        },
      },
      { unsafe: true }
    );
    await expect(result).rejects.toThrow('call awaited');
  });

  it('factory compile returns the same promise a caller can await', async () => {
    const pending = Promise.resolve(7);
    const node = parse('p') as {
      _compile: (
        math: Record<string, unknown>,
        argNames: Record<string, boolean>
      ) => (
        scope: Map<string, unknown>,
        args: Record<string, unknown>,
        context: unknown
      ) => unknown;
    };
    const compiled = node._compile({ config: { matrix: 'Array' } }, {});
    const result = compiled(new Map([['p', pending]]), {}, null);
    expect(result).toBe(pending);
    await expect(result).resolves.toBe(7);
  });
});
