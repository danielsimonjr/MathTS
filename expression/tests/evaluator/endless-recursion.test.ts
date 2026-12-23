/**
 * A recursive call in tail position. JavaScriptCore (Safari, Bun) reuses its stack frame, so an
 * endless recursion once ran forever there instead of overflowing the stack as it does on V8.
 */
import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/index.js';
import { withStackFrame } from '../../src/compiler/nested-calls.js';

const run = (text: string) => evaluate(text, {}, { unsafe: true });

describe('endless recursion', () => {
  it.each([
    'f(x) = f(x); f(1)',
    'f(x) = x < 0 ? 0 : f(x); f(1)',
    'f(x) = g(x); g(x) = f(x); f(1)',
    'f(x) = f(x) + 0; f(1)',
  ])('%s ends with an error', (text) => {
    expect(() => run(text)).toThrow(/call stack/);
  });

  it('the node classes use the same wrapper, which keeps arguments, result and errors', () => {
    const loop: (n: number) => number = withStackFrame((n: number) => loop(n));
    expect(() => loop(1)).toThrow(/call stack/);
    expect(withStackFrame((a: number, b: number) => a - b)(5, 3)).toBe(2);
    const fails = withStackFrame(() => {
      throw new TypeError('inner');
    });
    expect(fails).toThrow(new TypeError('inner'));
  });

  it('a function works again after the overflow, and finite recursion does not change', () => {
    const scope = {};
    evaluate('f(x) = x < 1 ? 0 : f(x + s)', scope, { unsafe: true });
    expect(() => evaluate('s = 1; f(1)', scope, { unsafe: true })).toThrow(/call stack/);
    expect(String(evaluate('s = -1; f(300)', scope, { unsafe: true }))).toBe('0');
  });
});
