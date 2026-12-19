import { members } from '../../parity/runtime.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Callable = (...args: unknown[]) => unknown;
type Surface = Record<string, Callable>;

const oracle = members(mathjs.create(mathjs.all), 'sum', 'prod') as Surface;
const surfaces: [string, Surface][] = [
  ['named', members(compat, 'sum', 'prod') as Surface],
  ['default', members(compat.default, 'sum', 'prod') as Surface],
  ['full', members(compat.create(compat.all), 'sum', 'prod') as Surface],
];
const scalarFamilies = ['sum', 'prod', 'max', 'min', 'add', 'multiply'];
type Outcome = { ok: true; value: unknown } | { ok: false; name: string; message: string };

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    const candidate = value as {
      toFraction?: () => string;
      isBigNumber?: boolean;
      toString: () => string;
    };
    if (candidate.isBigNumber) return ['BigNumber', candidate.toString()];
    if (typeof candidate.toFraction === 'function') return ['Fraction', candidate.toFraction()];
  }
  return value;
}

function call(fn: Callable, args: unknown[]): Outcome {
  try {
    return { ok: true, value: normalize(fn(...args)) };
  } catch (error) {
    const e = error as Error;
    return { ok: false, name: e.name, message: e.message };
  }
}

function compareFamily(
  name: string,
  argsFor: (surface: Surface, width: number) => unknown[],
  throwShape = false
) {
  for (const [label, surface] of surfaces) {
    for (let width = 3; width <= 8; width++) {
      const actual = call(surface[name], argsFor(surface, width));
      const expected = call(oracle[name], argsFor(oracle, width));
      if (throwShape && !actual.ok && !expected.ok) {
        expect(actual.name, `${label}.${name}/${width}`).toBe(expected.name);
      } else {
        expect(actual, `${label}.${name}/${width}`).toEqual(expected);
      }
    }
  }
}

it('matches named/default/full variadic scalar families for 3–8 operands', () => {
  for (const name of scalarFamilies) {
    compareFamily(name, (_surface, width) => Array.from({ length: width }, (_, i) => i + 1));
  }
});

it('matches typed Fraction and BigNumber variadic families', () => {
  for (const name of scalarFamilies) {
    compareFamily(name, (surface, width) =>
      Array.from({ length: width }, (_, i) => surface.fraction(i + 1, width + 1))
    );
    compareFamily(name, (surface, width) =>
      Array.from({ length: width }, (_, i) => surface.bignumber(i + 1))
    );
  }
});

it('matches variadic concat for 3–8 array operands', () => {
  compareFamily('concat', (_surface, width) => Array.from({ length: width }, (_, i) => [i + 1]));
});

it('matches variadic throw shape for unsupported scalar operands', () => {
  for (const name of scalarFamilies) {
    compareFamily(
      name,
      (_surface, width) => {
        const args = Array.from({ length: width }, (_, index) => (index === 1 ? 'not numeric' : 1));
        return args;
      },
      true
    );
  }
});
