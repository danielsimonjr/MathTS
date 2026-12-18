import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

type FormatFixtures = {
  bignumber(value: number): unknown;
  complex(re: number, im: number): unknown;
  divide(a: never, b: never): unknown;
  fraction(n: number, d?: number): unknown;
};

type FormatCase = [name: string, args: unknown[]];

function formatCases(api: FormatFixtures): FormatCase[] {
  const sum = Object.assign((a: number, b: number) => a + b, { syntax: 'f(x, y)' });
  const custom = {
    format: (options?: unknown) => ['obj', JSON.stringify(options)].join(' ').trim(),
  };
  return [
    ['null', [null]],
    ['undefined', [undefined]],
    ['number', [2.3]],
    ['decimal', [Reflect.apply(api.divide, api, [api.bignumber(1), api.bignumber(3)])]],
    ['default fraction', [api.fraction(1, 3)]],
    ['reduced fraction', [api.fraction(2, 6)]],
    ['negative fraction', [api.fraction(-0.125)]],
    ['fraction ratio', [api.fraction(1, 3), { fraction: 'ratio' }]],
    ['reduced fraction ratio', [api.fraction(2, 6), { fraction: 'ratio' }]],
    ['repeating fraction decimal', [api.fraction(1, 3), { fraction: 'decimal' }]],
    ['reduced fraction decimal', [api.fraction(2, 6), { fraction: 'decimal' }]],
    ['numeric precision', [1.23456, 3]],
    ['precision options', [1.23456, { precision: 3 }]],
    [
      'nested array',
      [
        [
          [1, 2],
          [3, 4],
        ],
      ],
    ],
    ['string', ['string']],
    ['escaped string', ['quote " backslash \\ controls \b\f\n\r\t']],
    ['object', [{ a: 1.1111, b: api.complex(2.2222, 3) }]],
    ['object with precision', [{ a: 1.1111, b: api.complex(2.2222, 3) }, 3]],
    ['escaped property name', [{ 'backslash \\ and quote "': 42 }]],
    ['custom formatter', [custom]],
    ['custom formatter with numeric precision', [custom, 4]],
    ['custom formatter with options', [custom, { precision: 4 }]],
    ['function', [(a: number, b: number) => a + b]],
    ['function syntax', [sum]],
    ['empty object', [{}]],
    ['boolean', [true]],
    ['truncated string', ['01234567890123456789', { truncate: 17 }]],
  ];
}

it.each(['bin', 'hex', 'oct', 'format', 'print', 'string'] as const)(
  'exposes the MathJS function name for %s',
  (name) => {
    const math = compat.create(compat.all);
    const upstream = oracle.create(oracle.all);
    expect(compat[name].name).toBe(Reflect.get(oracle, name).name);
    expect(math[name].name).toBe(Reflect.get(upstream, name).name);
  }
);

describe('public equivalents of the upstream string utility formatting cases (#1855)', () => {
  it.each(['named', 'instance'] as const)('matches MathJS through the %s API', (surface) => {
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all, { precision: 20 });
    const actual = surface === 'named' ? compat : compat.create(compat.all, { precision: 20 });
    const expectedCases = new Map(formatCases(expected));
    for (const [name, args] of formatCases(actual)) {
      expect(Reflect.apply(actual.format, actual, args), name).toBe(
        Reflect.apply(expected.format, expected, expectedCases.get(name)!)
      );
    }
  });
});
