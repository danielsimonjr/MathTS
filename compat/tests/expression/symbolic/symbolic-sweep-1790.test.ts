/**
 * #1790, #1846 — a generated adversarial sweep of the symbolic functions against the mathjs
 * 15.3.0 oracle: nested operators, implicit multiplication, unary minus and plus, powers,
 * constants and fractions, functions of functions, units, matrices, ranges, indexing, relational
 * and logical operators inside an expression.
 *
 * Each probe of `helpers/symbolic-oracle.ts` runs on the same expressions on the named exports
 * and on a `create(all)` instance of both libraries. The text of a result (its string, its node
 * type and its TeX) or of a thrown error (constructor, `name`, `message`) must be equal. The
 * seeds are fixed, so the expressions are the same in every run.
 *
 * mathjs itself does not terminate on some inputs (`simplify('1 + x + 0.5 ^ x', {}, {context:
 * simplify.realContext})` loops between two forms), and a test cannot compare a call that never
 * returns. The real context is therefore probed on the fixed list of `REAL_CONTEXT_INPUTS`,
 * and the generated expressions take every other probe.
 */
import { requireMembers } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../../src/index.js';
import {
  compareProbe,
  polynomialCases,
  RATIONALIZE_PROBES,
  SYMBOLIC_PROBES,
  sweepCases,
  type Mismatch,
  type SweepCase,
  type SymbolicApi,
} from '../../helpers/symbolic-oracle.js';

interface Surface {
  name: string;
  oracle: SymbolicApi;
  compat: SymbolicApi;
  cases: SweepCase[];
  polynomials: SweepCase[];
}

const SWEEP_SIZE = 100;
const POLYNOMIAL_SWEEP_SIZE = 24;

const asCases = (expressions: readonly string[]): SweepCase[] =>
  expressions.map((expr) => ({ expr, other: expr }));

const SURFACES: Surface[] = [
  {
    name: 'named exports',
    oracle: requireMembers<SymbolicApi>(oracle, 'simplify', 'derivative'),
    compat: requireMembers<SymbolicApi>(compat, 'simplify', 'derivative'),
    cases: sweepCases(1790, SWEEP_SIZE),
    polynomials: asCases(polynomialCases(1846, POLYNOMIAL_SWEEP_SIZE)),
  },
  {
    name: 'create(all) instance',
    oracle: requireMembers<SymbolicApi>(oracle.create(oracle.all), 'simplify', 'derivative'),
    compat: requireMembers<SymbolicApi>(compat.create(compat.all), 'simplify', 'derivative'),
    cases: sweepCases(17900, SWEEP_SIZE),
    polynomials: asCases(polynomialCases(18460, POLYNOMIAL_SWEEP_SIZE)),
  },
];

/** Expressions on which mathjs terminates under the real context. */
const REAL_CONTEXT_INPUTS: readonly string[] = [
  'x/x',
  'x - x',
  'x * y / y',
  '2x + x',
  '-(x + 1)',
  'x^2 * x',
  'sqrt(x^2)',
  '(x - 1) / (x - 1) + y',
  'abs(x) + x',
  '0.4 * x',
  'x * 0',
  'log(exp(x))',
  '-3x^2',
  'cot(4)',
  '3 m + z + y',
  'x[1] * 0',
];

function report(mismatches: readonly Mismatch[]): string {
  return mismatches
    .slice(0, 5)
    .map((m) => `${m.probe}: ${m.expr}\n  mathjs: ${m.oracle}\n  compat: ${m.compat}`)
    .join('\n');
}

for (const surface of SURFACES) {
  describe(`#1790 generated sweep, ${surface.name}`, () => {
    for (const [name, probe] of Object.entries(SYMBOLIC_PROBES)) {
      it(`${name}: ${SWEEP_SIZE} expressions`, () => {
        const { compared, mismatches } = compareProbe(
          name,
          probe,
          surface.oracle,
          surface.compat,
          surface.cases
        );
        expect(compared).toBe(SWEEP_SIZE);
        expect(report(mismatches)).toBe('');
      });
    }

    it(`simplify, real context: ${REAL_CONTEXT_INPUTS.length} expressions`, () => {
      const { mismatches } = compareProbe(
        'simplify, real context',
        (api, expr) => api.simplify(expr, {}, { context: api.simplify.realContext }),
        surface.oracle,
        surface.compat,
        asCases(REAL_CONTEXT_INPUTS)
      );
      expect(report(mismatches)).toBe('');
    });

    for (const [name, probe] of Object.entries(RATIONALIZE_PROBES)) {
      it(`${name}: ${POLYNOMIAL_SWEEP_SIZE} polynomial expressions`, () => {
        const { compared, mismatches } = compareProbe(
          name,
          probe,
          surface.oracle,
          surface.compat,
          surface.polynomials
        );
        expect(compared).toBe(POLYNOMIAL_SWEEP_SIZE);
        expect(report(mismatches)).toBe('');
      });
    }
  });
}

describe('#1790 the generated sweep is not vacuous', () => {
  it('the expressions differ, and a large share of them simplify to another text', () => {
    const cases = SURFACES[0].cases;
    expect(new Set(cases.map((c) => c.expr)).size).toBeGreaterThan(SWEEP_SIZE * 0.8);
    const changed = cases.filter((c) => {
      try {
        return String(SURFACES[0].oracle.simplify(c.expr)) !== c.expr;
      } catch {
        return false;
      }
    });
    expect(changed.length).toBeGreaterThan(SWEEP_SIZE * 0.4);
  });

  it('a thrown error is part of the comparison', () => {
    const throwing = SURFACES[0].cases.filter((c) => {
      try {
        SURFACES[0].oracle.derivative(c.expr, 'x');
        return false;
      } catch {
        return true;
      }
    });
    expect(throwing.length).toBeGreaterThan(0);
  });
});
