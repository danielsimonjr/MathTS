/**
 * #1787: the error of a typed callback that fails inside `map`, `forEach` or `filter`
 * names the mapping function as "Function map ...". The text read "AnyFunction map ...":
 * a rename of the type alias `Function` to `AnyFunction` had also changed the message.
 */
import { describe, it, expect } from 'vitest';
import { forEach, map } from '../../../src/index.js';
import { factory_sqrt } from '../../../src/factories/internal.js';

type Callable = (...args: unknown[]) => unknown;
const mapOf = map as unknown as Callable;
const forEachOf = forEach as unknown as Callable;
const sqrt = factory_sqrt as unknown as Callable;

function messageOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return 'no error';
}

describe('#1787 the message of a failed map callback', () => {
  it('a typed callback that rejects the value type reports "Function map"', () => {
    const message = messageOf(() => mapOf([{ a: 1 }], sqrt));
    expect(message).toMatch(/^Function map cannot apply callback arguments /);
    expect(message).not.toContain('AnyFunction');
  });

  it('forEach reports "Function forEach"', () => {
    const message = messageOf(() => forEachOf([{ a: 1 }], sqrt));
    expect(message).toMatch(/^Function forEach cannot apply callback arguments /);
  });
});
