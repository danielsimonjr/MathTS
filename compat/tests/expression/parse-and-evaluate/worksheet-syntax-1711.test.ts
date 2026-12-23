import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

/** The worksheet notation (#1711) is native only: the mathjs grammar refuses it, also with the option. */
describe('worksheet notation in compat', () => {
  const compat = create(all);
  const texts = ['1..3', 'x := 1', 'k ≡ 5', '1 ∈ [1]', '2∠3', 'program { 1 }', 'a → b'];

  it.each(texts)('%s', (text) => {
    const message = (parse: (t: string) => unknown): string => {
      try {
        return String(parse(text));
      } catch (error) {
        return (error as Error).message;
      }
    };
    const expected = message((t) => mathjs.parse(t));
    expect(message((t) => compat.parse(t))).toBe(expected);
    expect(message((t) => compat.parse(t, { worksheet: true } as never))).toBe(expected);
    expect(message((t) => compat.evaluate(t))).toBe(message((t) => mathjs.evaluate(t)));
  });
});
