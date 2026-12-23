/**
 * The Unit rows that #1639 adds to the native functions stay out of compat: mathjs 15.3.0, which
 * runs beside compat here, throws for each of these calls.
 */
import { describe, it, expect } from 'vitest';
import { all as mathjsAll, create as mathjsCreate } from 'mathjs';
import * as compat from '../../../src/index.js';

type AnyMath = Record<string, (...args: unknown[]) => unknown>;
/** The calls pass arguments that the types refuse. */
const untyped = (library: unknown): AnyMath => library as AnyMath;
const mathjs = untyped(mathjsCreate(mathjsAll));
const instance = untyped(compat.create(compat.all));
const named = untyped(compat);

type Call = [string, (m: AnyMath, u: (s: string) => unknown) => unknown];
const calls: Call[] = [
  ...(['floor', 'ceil', 'fix', 'round'] as const).flatMap((fn): Call[] => [
    [`${fn}(unit)`, (m, u) => m[fn]!(u('5.7 m'))],
    [`${fn}([unit])`, (m, u) => m[fn]!([u('5.7 m')])],
  ]),
  ['mod(unit, unit)', (m, u) => m.mod!(u('5 m'), u('3 m'))],
  ['mod([unit], [unit])', (m, u) => m.mod!([u('5 m')], [u('3 m')])],
  ['mod([unit], unit)', (m, u) => m.mod!([u('5 m')], u('3 m'))],
  ['norm([unit, unit])', (m, u) => m.norm!([u('3 m'), u('4 m')])],
];

describe('#1639 native Unit rows do not reach compat', () => {
  for (const [name, call] of calls) {
    it(`${name} throws a TypeError, as mathjs does`, () => {
      expect(() => call(mathjs, (s) => mathjs.unit!(s))).toThrow(TypeError);
      expect(() => call(instance, (s) => instance.unit!(s))).toThrow(TypeError);
      expect(() => call(named, (s) => named.unit!(s))).toThrow(TypeError);
    });
  }

  it('the two-argument rounding of a Unit gives the mathjs result', () => {
    for (const fn of ['floor', 'ceil', 'fix', 'round']) {
      const got = instance[fn]!(instance.unit!('5.7 m'), instance.unit!('m'));
      const want = mathjs[fn]!(mathjs.unit!('5.7 m'), mathjs.unit!('m'));
      expect(String(got)).toBe(String(want));
    }
  });
});
