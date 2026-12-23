/**
 * Pinned references of the #1631 special functions. Each `<topic>-ref.py` writes `<topic>-ref.json` and names its
 * engine per function: scipy 1.18.1 where it is accurate, and mpmath or an identity where scipy is
 * wrong or has no such function. A case with a looser tolerance carries it in the JSON (`tol`).
 */
import { readFileSync } from 'node:fs';
import { describe, it } from 'vitest';
import * as special from '../../../src/special/index.js';
import * as statistics from '../../../src/statistics/index.js';
import { rootsChebyshevC } from '../../../src/numeric/index.js';
import { runtimeExport } from '../../helpers/runtime-call.js';
import { expectReference, type ReferenceCase } from '../../helpers/pinned-reference-cases.js';

type AnyFunction = (...args: never[]) => unknown;

/** The first eight coefficients, padded with 0. */
const firstEight = (v: number[]): number[] => [...v, ...new Array<number>(8).fill(0)].slice(0, 8);

/** References that compare a part or another shape of the result. */
const adapters: Record<string, AnyFunction> = {
  legendreCoefficients: (n: number, monic: boolean) =>
    Array.from(special.legendrePolynomial(n, { monic }).coeffs),
  rootsChebyshevC: (n: number) => {
    const { nodes, weights } = rootsChebyshevC(n);
    return [nodes, weights];
  },
  mathieuEvenCoef: (m: number, q: number) => firstEight(special.mathieuEvenCoef(m, q)),
  mathieuOddCoef: (m: number, q: number) => firstEight(special.mathieuOddCoef(m, q)),
};

const registry = { ...special, ...statistics, ...adapters };

/** Topic and default relative tolerance. */
const topics: [string, number][] = [
  ['scalars', 1e-12],
  ['distributions', 1e-12],
  ['legendre', 1e-13],
  ['bessel', 1e-12],
  ['spheroidal', 1e-11],
  ['parabolic', 1e-11],
  ['mathieu', 1e-12],
  ['q-analogues', 1e-12],
  ['zeta-family', 1e-12],
  ['theta-mittag', 1e-12],
];

describe.each(topics)('#1631 %s', (topic, tolerance) => {
  const { cases } = JSON.parse(
    readFileSync(new URL(`./${topic}-ref.json`, import.meta.url), 'utf8')
  ) as { cases: ReferenceCase[] };
  const names = [...new Set(cases.map((c) => c.f))];

  it.each(names)('%s agrees with its reference', (name) => {
    for (const c of cases) {
      if (c.f === name) expectReference(runtimeExport(registry, name), c, tolerance);
    }
  });
});
