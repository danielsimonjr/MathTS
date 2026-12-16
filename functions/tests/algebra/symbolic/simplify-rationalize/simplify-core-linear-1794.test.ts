import { describe, it, expect } from 'vitest';
import { parse, rationalize, simplifyCore } from '../../../../src/index.js';

// #1794: simplifyCore simplified the first child of every sum and product twice (once in the
// "trivial" check, once in the binary branch), so a left-nested chain of depth d cost 2^d.
// rationalize('x/(1-x)/(x-2)/(x-3)/(x-4) + 2x/((1-2x)/(2-3x))/((3-4x)/(4-5x))') did not finish:
// its intermediate sums have more than 30 terms. No timer is used here. The proxy is the number
// of forEach calls on operator nodes, which simplifyCore makes once per visit of a sum or product.

interface NodeLike {
  forEach(callback: (child: unknown, path: string, parent: unknown) => void): void;
  toString(): string;
}

function countForEach(run: () => void): number {
  const proto = Object.getPrototypeOf(parse('a + b')) as NodeLike;
  const original = proto.forEach;
  let calls = 0;
  proto.forEach = function (this: NodeLike, callback) {
    calls++;
    original.call(this, callback);
  };
  try {
    run();
  } finally {
    proto.forEach = original;
  }
  return calls;
}

const chain = (terms: number, operator: string): string =>
  Array.from({ length: terms }, (_, i) => `x${i}`).join(` ${operator} `);

describe('#1794: simplifyCore visits each node of a chain once', () => {
  for (const operator of ['+', '*']) {
    it(`a left-nested ${operator} chain costs one visit per operator`, () => {
      for (const terms of [8, 16, 32, 64]) {
        const node = parse(chain(terms, operator));
        const calls = countForEach(() => simplifyCore(node));
        // Before the fix: 2^(terms - 1) - 1 (32,767 for 16 terms; 64 terms never ended).
        expect(calls).toBe(terms - 1);
      }
    });
  }

  it('keeps the result of a chain', () => {
    expect(String(simplifyCore(parse('x0 + 0 + x1 * 1 + x2')))).toBe('x0 + x1 + x2');
    expect(String(simplifyCore(parse('3 * x * 1 * y')))).toBe('3 * x * y');
  });

  it('still removes a one-argument sum or product', () => {
    expect(String(simplifyCore(parse('add(x)')))).toBe('x');
    expect(String(simplifyCore(parse('multiply(x + 0)')))).toBe('x');
    expect(String(simplifyCore(parse('+x')))).toBe('x');
  });
});

interface Detailed {
  coefficients: number[];
  expression: { toString(): string };
}
const detailed = (input: string): Detailed => rationalize(input, {}, true) as unknown as Detailed;

// The exact reader of rationalize (expansions of more than 8 terms) dropped the leading powers
// that cancel, while the rule engine path keeps one coefficient per power of the expansion
// before cancellation, as mathjs 15.3.0 does. Expected arrays are the mathjs 15.3.0 output.
describe('#1794: both rationalize paths report the same coefficient count', () => {
  it('rule engine path (8 terms or fewer) keeps the cancelled leading power', () => {
    expect(detailed('x^3 + 3x^2 + 3x + 1 - x^3').coefficients).toEqual([1, 3, 3, 0]);
  });
  it('exact reader path pads to the same length', () => {
    expect(detailed('(x+1)^3 - x^3').coefficients).toEqual([1, 3, 3, 0]);
    expect(detailed('(x+1)^4 - x^4').coefficients).toEqual([1, 4, 6, 4, 0]);
    expect(detailed('(x+1)^3 - x^3 - 3x^2').coefficients).toEqual([1, 3, 0, 0]);
    expect(detailed('((x+1)^3 - x^3)/2').coefficients).toEqual([0.5, 1.5, 1.5, 0]);
  });
  it('the zero polynomial has one zero per power', () => {
    const zero = detailed('(x+1)^5-(x+1)^5');
    expect(zero.coefficients).toEqual([0, 0, 0, 0, 0, 0]);
    expect(zero.expression.toString()).toBe('0');
  });
  it('adds nothing when no leading power cancels', () => {
    expect(detailed('(x+1)^3 + x^3').coefficients).toEqual([1, 3, 3, 2]);
    expect(detailed('(1+x)^6').coefficients).toEqual([1, 6, 15, 20, 15, 6, 1]);
  });
});
