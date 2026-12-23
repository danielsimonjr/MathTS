/**
 * Issue #1619 rows 3, 7, 13, 17, 43: substitution, parts, total and functional derivatives.
 *
 * Oracle: identities. A change of variables or an integration by parts must keep the value of a
 * definite integral, so both sides are compared by quadrature; the Euler-Lagrange expression is
 * compared with the first variation `d/de J[y + e*h]` of the functional.
 */
import { describe, expect, it } from 'vitest';
import {
  changeIntegrationVariable,
  Dt,
  functionalDerivative,
  integrate,
  IntegrateChangeVariables,
  integrateByParts,
} from '../../../src/index.js';
import { near, valueOf } from '../calculus/ref-1619.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

/** The value of a text with `integral(f, x, a, b)` calls, by quadrature. */
function integralValue(text: string): number {
  const at = text.indexOf('integral(');
  if (at < 0) return valueOf(text);
  let depth = 0;
  let end = at + 8;
  const cuts: number[] = [end];
  for (; ; end++) {
    if (text[end] === '(') depth++;
    if (text[end] === ')' && --depth === 0) break;
    if (text[end] === ',' && depth === 1) cuts.push(end);
  }
  cuts.push(end);
  const [f, x, a, b] = cuts.slice(1).map((c, i) => text.slice(cuts[i] + 1, c).trim());
  const v = integrate((t: number) => valueOf(f, { [x]: t }), valueOf(a), valueOf(b));
  return integralValue(`${text.slice(0, at)}(${v})${text.slice(end + 1)}`);
}

describe('changeIntegrationVariable', () => {
  it.each([
    ['integral(x*exp(x^2), x, 0, 2)', 'x^2', 'u'],
    ['integral(cos(log(x)), x, 1, 3)', 'log(x)', 't'],
    ['integral(sqrt(1 - x^2), x, 0, 1/2)', 'x', 'sin(t)'],
    ['integral(1/(1 + x^2), x, 0, 1)', 'x', 'tan(t)'],
  ])('%s with %s = %s keeps the value', (f, from, to) => {
    const g = changeIntegrationVariable(f, from, to);
    expect(g).not.toBe(f);
    near(integralValue(g), integralValue(f), 1e-11);
  });
  it('works with unknown functions and without bounds', () => {
    expect(changeIntegrationVariable('integral(f(x + c), x, a, b)', 'x + c', 'x')).toBe(
      'integral(f(x), x, a + c, b + c)'
    );
    expect(changeIntegrationVariable('integral(cos(log(x)), x)', 'log(x)', 't')).toBe(
      'integral(cos(t) * exp(t), t)'
    );
  });
  it('rejects a text without an integral', () => {
    expect(() => changeIntegrationVariable('x^2', 'x', 't')).toThrow(RangeError);
  });
});

describe('IntegrateChangeVariables', () => {
  it('one variable', () => {
    const f = 'integral(x*exp(x^2), x, 0, 2)';
    const g = IntegrateChangeVariables(f, 'u', 'u == x^2');
    expect(g).toBe('integral(exp(u) / 2, u, 0, 4)');
    near(integralValue(g), integralValue(f), 1e-11);
  });
  it('polar coordinates bring the Jacobian', () => {
    const g = IntegrateChangeVariables(
      'integral(integral(exp(-x^2 - y^2), x), y)',
      ['r', 't'],
      ['x == r*cos(t)', 'y == r*sin(t)']
    );
    // The marker of a double integral lists both variables
    const inner = /^integral\((.*), r, t\)$/.exec(g);
    expect(inner, g).not.toBeNull();
    const p = { r: 0.8, t: 0.3 };
    near(valueOf(inner?.[1] ?? '', p), 0.8 * Math.exp(-0.64));
  });
});

describe('integrateByParts', () => {
  it.each([
    ['integral(x^2*exp(x), x, 0, 1)', 'exp(x)'],
    ['integral(x*sin(x), x, 0, pi)', 'sin(x)'],
    ['integral(log(x)*x, x, 1, 2)', 'x'],
  ])('%s with du = %s keeps the value', (f, du) => {
    const g = integrateByParts(f, du);
    near(integralValue(g), integralValue(f), 1e-11);
  });
  it('gives the texts of the documentation', () => {
    expect(integrateByParts('integral(x^2*exp(x), x)', 'exp(x)')).toBe(
      'x^2 * exp(x) - integral(2 * x * exp(x), x)'
    );
  });
  it('rejects a wrong part', () => {
    expect(() => integrateByParts('x', 'x')).toThrow(RangeError);
  });
});

describe('Dt', () => {
  it('total derivatives by the chain rule', () => {
    // x = 0.7, y(x) = sin(x): d/dx of x^2*y + exp(y)
    const x = 0.7;
    const y = Math.sin(x);
    const text = Dt('x^2*y + exp(y)', 'x').replace(/Dt\(y, x\)/g, `(${Math.cos(x)})`);
    near(valueOf(text, { x, y }), 2 * x * y + (x * x + Math.exp(y)) * Math.cos(x));
  });
  it('total differentials, constants and higher orders', () => {
    const text = Dt('x*y')
      .replace(/Dt\(x\)/g, 'dx')
      .replace(/Dt\(y\)/g, 'dy');
    near(valueOf(text, { x: 2, y: 3, dx: 5, dy: 7 }), 3 * 5 + 2 * 7);
    near(valueOf(Dt('a*x^2', 'x', { constants: ['a'] }), { a: 3, x: 2 }), 12);
    near(valueOf(Dt('x^5', ['x', 3]), { x: 2 }), 60 * 4);
    expect(Dt('3')).toBe('0');
  });
  it('rejects wrong input', () => {
    expect(() => Dt('x', ['x', -1])).toThrow(RangeError);
    expect(() => invokeRuntime(Dt, null)).toThrow(TypeError);
  });
});

describe('functionalDerivative', () => {
  it('is the first variation of the functional', () => {
    // J[y] = ∫ y'^2 y + y^3 sin(x); y = x^2 + 1 and h = (x(1-x))^4 vanishes at both ends
    const E = functionalDerivative('diff(y(x), x)^2*y(x) + y(x)^3*sin(x)', 'y(x)');
    const at = E.replace(/diff\(y\(x\), x, 2\)/g, '2')
      .replace(/diff\(y\(x\), x, 1\)/g, '(2*x)')
      .replace(/y\(x\)/g, '(x^2 + 1)');
    const h = '(x*(1 - x))^4';
    const dh = '(4*(x*(1 - x))^3*(1 - 2*x))';
    const J = (e: number): number =>
      integralValue(
        `integral((2*x + ${e}*${dh})^2*(x^2 + 1 + ${e}*${h}) + (x^2 + 1 + ${e}*${h})^3*sin(x), x, 0, 1)`
      );
    // J is a cubic in e: the central difference with Richardson is exact up to rounding / step
    const slope = (4 * (J(0.5) - J(-0.5)) - (J(1) - J(-1)) / 2) / 3;
    near(integralValue(`integral((${at})*${h}, x, 0, 1)`), slope, 1e-9);
  });
  it('gives the equation of motion and several unknowns', () => {
    const E = functionalDerivative('m*diff(x(t), t)^2/2 - k*x(t)^2/2', 'x(t)');
    const v = E.replace(/diff\(x\(t\), t, 2\)/g, 'a').replace(/x\(t\)/g, 'q');
    near(valueOf(v, { m: 2, k: 3, a: 5, q: 7 }), -2 * 5 - 3 * 7);
    expect(functionalDerivative('u(x)*v(x)', ['u(x)', 'v(x)'])).toEqual(['v(x)', 'u(x)']);
  });
});
