/**
 * #1794 — `rationalize` against the mathjs 15.3.0 oracle.
 *
 * The mathjs unit test "processes a really complex expression" did not finish on compat: native
 * `simplifyCore` cost 2^depth on a left-nested sum or product. Every expected value here is read
 * from the oracle at run time.
 */
import { requireMembers } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compatNamed from '../../../src/index.js';
import { all, create } from '../../../src/index.js';

const math = create(all);

type Scope = Record<string, unknown>;

interface RationalizeApi {
  rationalize(...args: unknown[]): unknown;
  parse(expr: string): unknown;
  simplifyCore(node: unknown): unknown;
  format(value: unknown): string;
}

const compatApi = requireMembers<RationalizeApi>(
  math,
  'rationalize',
  'parse',
  'simplifyCore',
  'format'
);
const compatNamedApi = requireMembers<RationalizeApi>(
  compatNamed,
  'rationalize',
  'parse',
  'simplifyCore',
  'format'
);
const oracleApi = requireMembers<RationalizeApi>(
  oracle,
  'rationalize',
  'parse',
  'simplifyCore',
  'format'
);

interface DetailedResult {
  expression: unknown;
  numerator: unknown;
  denominator: unknown;
  coefficients: unknown;
  variables: unknown;
}

/** A comparable text of the result of `run`, or of the error that it throws. */
function outcome(run: () => unknown): string {
  try {
    return String(run());
  } catch (error) {
    const e = error as Error;
    return `THROW ${e.constructor.name}: ${e.message}`;
  }
}

const plain = (api: RationalizeApi, expr: string, scope?: Scope): string =>
  outcome(() => (scope ? api.rationalize(expr, scope) : api.rationalize(expr)));

const detailed = (api: RationalizeApi, expr: string, scope: Scope = {}): string =>
  outcome(() => {
    const d = api.rationalize(expr, scope, true) as DetailedResult;
    return JSON.stringify({
      keys: Object.keys(d).sort(),
      expression: String(d.expression),
      numerator: String(d.numerator),
      denominator: String(d.denominator),
      coefficients: api.format(d.coefficients),
      variables: d.variables,
    });
  });

function expectParity(expr: string, scope?: Scope): void {
  expect(plain(compatApi, expr, scope), `rationalize(${expr})`).toBe(plain(oracleApi, expr, scope));
  expect(detailed(compatApi, expr, scope), `rationalize(${expr}, scope, true)`).toBe(
    detailed(oracleApi, expr, scope)
  );
}

interface NodeLike {
  forEach(callback: (child: unknown, path: string, parent: unknown) => void): void;
}

/** The number of forEach calls on operator nodes of `api` during `run`: a clock-free cost. */
function countForEach(api: RationalizeApi, run: () => void): number {
  const proto = Object.getPrototypeOf(api.parse('a + b')) as NodeLike;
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

const COMPLEX_CASE = 'x/(1-x)/(x-2)/(x-3)/(x-4) + 2x/ ( (1-2x)/(2-3x) )/ ((3-4x)/(4-5x) )';

describe('#1794 the mathjs "really complex expression" case', () => {
  // mathjs itself needs about 5 s for this input, and compat now needs the same.
  it('finishes with the oracle result', () => {
    const expected = plain(oracleApi, COMPLEX_CASE);
    expect(expected).toBe(
      '(-30 * x ^ 7 + 344 * x ^ 6 - 1506 * x ^ 5 + 3200 * x ^ 4 - 3472 * x ^ 3 + 1846 * x ^ 2 - 381 * x) / (-8 * x ^ 6 + 90 * x ^ 5 - 383 * x ^ 4 + 780 * x ^ 3 - 797 * x ^ 2 + 390 * x - 72)'
    );
    expect(plain(compatApi, COMPLEX_CASE)).toBe(expected);
  }, 180_000);

  it('the issue reproduction matches the oracle', () => {
    expectParity('(x^2 + 2x + 1)/(x + 1)');
  });

  it('parts of the complex case match the oracle', () => {
    expectParity('x/(1-x)/(x-2)/(x-3)/(x-4)');
    expectParity('2x/ ( (1-2x)/(2-3x) )/ ((3-4x)/(4-5x) )');
    expectParity('x/(1-x)/(x-2)/(x-3) + 2x/((1-2x)/(2-3x))');
  });

  it('simplifyCore cost grows linearly with the length of a chain', () => {
    const chain = (terms: number): string =>
      Array.from({ length: terms }, (_, i) => `x${i}`).join(' + ');
    const cost = (terms: number): number =>
      countForEach(compatApi, () => compatApi.simplifyCore(compatApi.parse(chain(terms))));
    const at16 = cost(16);
    const at32 = cost(32);
    // Before the fix the cost doubled with every term (2^15 at 16 terms, 2^31 at 32).
    expect(at16).toBeLessThanOrEqual(16 * 4);
    expect(at32).toBeLessThanOrEqual(at16 * 2 + 8);
  });

  it('rationalize does no more node traversals than the oracle on a medium case', () => {
    const expr = 'x/(1-x)/(x-2)/(x-3) + 2x/((1-2x)/(2-3x))';
    const oracleCalls = countForEach(oracleApi, () => oracleApi.rationalize(expr));
    const compatCalls = countForEach(compatApi, () => compatApi.rationalize(expr));
    expect(oracleCalls).toBeGreaterThan(0);
    expect(compatCalls).toBeLessThanOrEqual(oracleCalls * 2);
  });
});

describe('#1794 mathjs documentation examples', () => {
  it('string results', () => {
    expectParity('sin(x)+y');
    expectParity('2x/y - y/(x+1)');
    expectParity('2x/( (2x-1) / (3x+2) ) - 5x/ ( (3x+4) / (2x^2-5) ) + 3');
    expectParity('x^2-2*x+5.3+3*x-x^2');
  });

  it('scope examples', () => {
    expectParity('sin(x)+y', { x: 4 });
    expectParity('2x/y - y/(x+1)', { x: 3 });
    expectParity('2x/y - y/(x+1)', { y: 2 });
  });

  // The rule engine expands the power term by term: about 10 s in mathjs and in compat.
  it('(2x+1)^6', () => {
    const expected = plain(oracleApi, '(2x+1)^6');
    expect(expected).toBe(
      '64 * x ^ 6 + 192 * x ^ 5 + 240 * x ^ 4 + 160 * x ^ 3 + 60 * x ^ 2 + 12 * x + 1'
    );
    expect(plain(compatApi, '(2x+1)^6')).toBe(expected);
  }, 180_000);

  it('detailed example', () => {
    expectParity('-2+5x^2');
    expectParity('2x/y - y/(x+1)', {});
  });
});

describe('#1794 inputs of the mathjs rationalize unit tests', () => {
  it('invalid and unsuitable expressions throw the same error', () => {
    for (const expr of [
      '(x*/2)',
      'a=2',
      'sin(x)+x',
      '(x+2)/(x % 2)',
      'x^2.5 - 2*x + 3',
      'x^x',
      'x^2.5',
    ]) {
      const expected = plain(oracleApi, expr);
      expect(expected.startsWith('THROW '), expr).toBe(true);
      expectParity(expr);
    }
  });

  it('a wrong argument type throws the same error', () => {
    const run = (api: RationalizeApi): string =>
      outcome(() => api.rationalize('x^2 + 2*x + 3', 23));
    expect(run(oracleApi).startsWith('THROW ')).toBe(true);
    expect(run(compatApi)).toBe(run(oracleApi));
    const number = (api: RationalizeApi): string => outcome(() => api.rationalize(3));
    expect(number(compatApi)).toBe(number(oracleApi));
  });

  it('constant expressions', () => {
    for (const expr of ['-2+3+32-32', '1^2 + 20 + 3', '7', '1/2 + 1/3']) expectParity(expr);
  });

  it('simple and reducible expressions', () => {
    for (const expr of [
      'x',
      '-x',
      '2x',
      '-2x',
      'x^2',
      '2x^2',
      '-2x^2',
      'x+1',
      '2x+1',
      '-2x+1',
      '-2x-1',
      'x^2-2x-5',
      '3x^2-2x-5',
      '-3x^2-2x-5',
      '4x^4-3x^2-2x-5',
      '-4x^4+3x^2-2x-5',
      '-4x^4+3x^2-2x-1',
      '-4x^4+3x^2-2x',
    ]) {
      expectParity(expr);
    }
  });

  it('like terms and expansion', () => {
    for (const expr of [
      'x+x+x+y',
      'x*5',
      '2*x^2+x+3+x^2',
      '1+3+5+7',
      '2*x^2+x+3+x^2-x',
      '(2x+1)^3',
      '(x+1)(x+2)(x+3)',
      '(a+b)*(a-b)',
    ]) {
      expectParity(expr);
    }
  });

  it('compound fractions', () => {
    for (const expr of [
      'x/(1-x)/(x-2)/(x-3)',
      '(x+1)/(x-1)*(x+2)/(x-2)',
      '1/(x+1) + 1/(x-1)',
      '3/x + 4/x^2',
    ]) {
      expectParity(expr);
    }
  });

  it('scope', () => {
    expectParity('x+x+x+y', { y: 1 });
    expectParity('x+x+x+y', {});
    expectParity('2x/y - y/(x+1)', { x: 1 });
    expectParity('2x/y - y/(x+1)', { x: 1, y: 2 });
    expectParity('x^2 + 2x*y + 3', { y: 5 });
    expectParity('(x^2 + 2x*y + 3)/(2y-3x)', { y: 5 });
    expectParity('sin(y)+x', { y: Math.PI / 6 });
  });

  it('argument forms: Node input and a boolean second argument', () => {
    for (const expr of ['2x/y - y/(x+1)', 'x^2+1', 'sin(x)']) {
      const forms: Array<(api: RationalizeApi) => string> = [
        (api) => outcome(() => api.rationalize(api.parse(expr))),
        (api) => outcome(() => api.rationalize(expr, false)),
        (api) =>
          outcome(() => {
            const d = api.rationalize(expr, true) as DetailedResult;
            return [d.numerator, d.denominator, api.format(d.coefficients), d.variables].join('|');
          }),
        (api) =>
          outcome(() => {
            const d = api.rationalize(api.parse(expr), { y: 2 }, true) as DetailedResult;
            return [d.numerator, d.denominator, api.format(d.coefficients), d.variables].join('|');
          }),
      ];
      forms.forEach((form, index) => {
        expect(form(compatApi), `${expr} form ${index}`).toBe(form(oracleApi));
      });
    }
  });
});

describe('#1794 adversarial sweep', () => {
  it('nested fractions', () => {
    for (const expr of [
      '1/(1/(1/x))',
      '1/(1+1/(1+1/x))',
      'x/(1/x + 1/y)',
      '(1/x)/(1/y)',
      'x*(1/x)',
      'x/x',
      '(x^2-1)/(x-1)',
      '-(x+1)/(x-1)',
      '((x+1)/(x-1))^2',
      'x/2 + x/3',
    ]) {
      expectParity(expr);
    }
  });

  it('negative and symbolic exponents', () => {
    for (const expr of [
      'x^(-2)',
      'x^-2 + x^-1',
      '(x+1)^(-2)',
      '2/(x^(-1))',
      '((x+1)/(x-1))^(-2)',
      'x^(-1.5)',
      'x^(2+1)',
      'x^y',
      '2^x',
      'x^(1/2)',
      '(x+1)/(x^2.5)',
    ]) {
      expectParity(expr);
    }
  });

  it('scope substitution', () => {
    expectParity('a*x + b', { a: 2, b: 5 });
    expectParity('a*x^2 + b*x + c', { a: 1, b: -2 });
    expectParity('x^n', { n: 3 });
    expectParity('x^n', { n: -3 });
    expectParity('x + y', { z: 4 });
    expectParity('2x/y - y/(x+1)', { x: 3, y: 2 });
    expectParity('(x+a)^3 - x^3', { a: 2 });
  });

  it('non-polynomial input throws the same error', () => {
    for (const expr of [
      'sqrt(x)',
      'log(x)+1',
      'abs(x)',
      'x!',
      'x + [1,2]',
      'x == 1',
      'f(x) = x',
      'x[1]',
    ]) {
      const expected = plain(oracleApi, expr);
      expect(expected.startsWith('THROW '), expr).toBe(true);
      expectParity(expr);
    }
  });

  it('constants, decimals and mixed terms', () => {
    for (const expr of [
      'x + pi',
      'x + i',
      'x + e^2',
      '2^3 + x',
      '0*x',
      'x - -x',
      '0.5x + 0.25',
      '1e3*x + 1e-3',
      'x*y*z + x',
      '3x^2 + 2x^2',
      'sin(3)*x+7^6',
      '(x+y)^4',
      'x^10 - 1',
      // #1846: the last digit of a decimal expansion follows the float order of mathjs.
      '(0.1*x+0.2)^4',
      '(0.1x+0.2)^4',
      '(0.3x - 0.7)^3',
    ]) {
      expectParity(expr);
    }
  });

  // The exact reader of native rationalize (expansions of more than 8 terms) reported fewer
  // coefficients than mathjs when the leading powers cancel: [1, 3, 3] for [1, 3, 3, 0].
  it('coefficients of an expansion whose leading powers cancel', () => {
    for (const expr of [
      '(x+1)^3 - x^3',
      '(x+1)^4 - x^4',
      '(x+2)^3 - (x+1)^3',
      '(x+1)^2*(x+2) - x^3',
      '(x+1)^3 - x^3 - 3x^2',
      '(x+1)^5 - (x+1)^5',
      '(x+1)^3 + x^3',
      '(x+1)^3*(x-1)',
      '0*x^5 + (x+1)^3',
      '(x-x)*x^5 + (x+1)^3',
      '((x+1)^3 - x^3)/2',
      '(x+1)^3/4 - x^3/4',
      '(0.5x+1)^3 - 0.125x^3',
      '(x+1)^4',
      '(x+1)^2*(x-1)^2 - x^4',
      '(x+1)^3 - x^3 + 0*x^7',
      '(x^2+x+1)^2 - x^4 - 2x^3',
      '(x+1)*(x+2)*(x+3)*(x+4) - x^4',
      'x*(x+1)^3 - x^4',
      '(x+1)^3 - (x-1)^3',
      '((x+1)^2)^2 - x^4',
      'x^3 + 3x^2 + 3x + 1 - x^3',
      '(x^2+1)^2 - x^4',
      '((x+1)^3 - x^3)/(x+2)',
      '(x+1)^3 - x^3 + 1/x',
      // #1846: mathjs 15.3.0 throws `Invalid ^ placing` on these.
      '-(x+1)^2 + x^2',
      '-(x+1)^3 + x^3',
      '-(x+2)^2 + x^2 + 1',
    ]) {
      expectParity(expr);
    }
  });
});

/** The number of `toJSON` calls on the nodes of `api` during `run`: a cost without a clock. */
function countToJson(api: RationalizeApi, run: () => void): number {
  const prototypes = new Set<Record<string, (...args: unknown[]) => unknown>>();
  for (const expr of ['a + b', '2', 'x', 'f(x)', '(x)', '-x']) {
    let proto = Object.getPrototypeOf(api.parse(expr)) as Record<
      string,
      (...args: unknown[]) => unknown
    > | null;
    while (proto !== null && proto !== Object.prototype) {
      if (Object.hasOwn(proto, 'toJSON')) {
        prototypes.add(proto);
        break;
      }
      proto = Object.getPrototypeOf(proto) as typeof proto;
    }
  }
  let calls = 0;
  const saved = [...prototypes].map((proto) => [proto, proto.toJSON] as const);
  for (const [proto, original] of saved) {
    proto.toJSON = function (this: unknown, ...args: unknown[]) {
      calls++;
      return original.apply(this, args);
    };
  }
  try {
    run();
  } finally {
    for (const [proto, original] of saved) proto.toJSON = original;
  }
  return calls;
}

const SURFACES_1846: ReadonlyArray<{
  name: string;
  oracle: RationalizeApi;
  compat: RationalizeApi;
}> = [
  { name: 'named exports', oracle: oracleApi, compat: compatNamedApi },
  {
    name: 'create(all) instance',
    oracle: requireMembers<RationalizeApi>(
      oracle.create(oracle.all),
      'rationalize',
      'parse',
      'simplifyCore',
      'format'
    ),
    compat: compatApi,
  },
];

describe('#1846 the three remaining differences, on both surfaces', () => {
  it('row 1: mathjs throws `Invalid ^ placing`, and so does compat', () => {
    for (const { name, oracle: o, compat: c } of SURFACES_1846) {
      for (const expr of ['-(x+1)^2 + x^2', '-(x+1)^3 + x^3']) {
        const expected = plain(o, expr);
        expect(expected, `${expr} [${name}]`).toBe('THROW Error: Invalid ^ placing');
        expect(plain(c, expr), `${expr} [${name}]`).toBe(expected);
        expect(detailed(c, expr), `${expr} detailed [${name}]`).toBe(detailed(o, expr));
      }
    }
  });

  it('row 2: decimal expansions have the digits of mathjs', () => {
    for (const { name, oracle: o, compat: c } of SURFACES_1846) {
      for (const expr of ['(0.1*x+0.2)^4', '(0.1x+0.2)^4']) {
        const expected = plain(o, expr);
        expect(expected, `${expr} [${name}]`).toContain('8.000000000000003e-4 * x ^ 3');
        expect(plain(c, expr), `${expr} [${name}]`).toBe(expected);
        expect(detailed(c, expr), `${expr} detailed [${name}]`).toBe(detailed(o, expr));
      }
    }
  });

  // A wall clock on a shared runner measures the other processes as well. The rule engine
  // serializes nodes to tell its matches apart, so the number of `toJSON` calls is its cost.
  it('row 3: the implicit form costs no more than the explicit form, nor than in mathjs', () => {
    for (const power of [4, 5]) {
      const implicit = `(2x+1)^${power}`;
      const explicit = `(2*x+1)^${power}`;
      let implicitText = '';
      let explicitText = '';
      const compatImplicit = countToJson(compatNamedApi, () => {
        implicitText = plain(compatNamedApi, implicit);
      });
      const compatExplicit = countToJson(compatNamedApi, () => {
        explicitText = plain(compatNamedApi, explicit);
      });
      const oracleImplicit = countToJson(oracleApi, () => {
        expect(plain(oracleApi, implicit)).toBe(implicitText);
      });
      expect(implicitText).toBe(explicitText);
      expect(oracleImplicit).toBeGreaterThan(0);
      expect(compatImplicit, implicit).toBeLessThanOrEqual(compatExplicit);
      expect(compatImplicit, implicit).toBeLessThanOrEqual(oracleImplicit);
    }
  });
});
