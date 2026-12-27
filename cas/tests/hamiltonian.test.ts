import { describe, expect, it } from 'vitest';
import { hamiltonianVectorField, poissonBracket, sym } from '../src/index.js';

const q = ['q'] as const;
const p = ['p'] as const;
const positions = ['x', 'y'] as const;
const momenta = ['px', 'py'] as const;

describe('hamiltonianVectorField', () => {
  it('returns position rates before momentum rates, pairing variables in caller order', () => {
    const h = 'px*py + x*y';
    expect(hamiltonianVectorField(h, positions, momenta)).toEqual(['py', 'px', '-y', '-x']);
    expect(hamiltonianVectorField(h, ['y', 'x'], ['py', 'px'])).toEqual(['px', 'py', '-x', '-y']);
  });

  it('preserves exact coefficients, external parameters and constant Hamiltonians', () => {
    expect(hamiltonianVectorField('(p^2 + q^2)/2', q, p)).toEqual(['p', '-q']);
    expect(hamiltonianVectorField('p^2/6 - cos(q)', q, p)).toEqual(['p / 3', '-sin(q)']);
    expect(hamiltonianVectorField(sym('p^2/2 + k*q^2/2'), q, p)).toEqual(['p', '-k * q']);
    expect(hamiltonianVectorField(42, q, p)).toEqual(['0', '0']);
  });
});

describe('poissonBracket', () => {
  it('uses the canonical sign and pairs only matching coordinates and momenta', () => {
    for (const [i, x] of positions.entries()) {
      for (const [j, px] of momenta.entries()) {
        expect(poissonBracket(x, px, positions, momenta)).toBe(i === j ? '1' : '0');
        expect(poissonBracket(px, x, positions, momenta)).toBe(i === j ? '-1' : '0');
      }
    }
    expect(poissonBracket('x', 'y', positions, momenta)).toBe('0');
    expect(poissonBracket('px', 'py', positions, momenta)).toBe('0');
  });

  it('recovers each Hamiltonian rate and leaves explicit time dependence to the caller', () => {
    const h = 'p^2/2 + cos(q)';
    expect([poissonBracket('q', h, q, p), poissonBracket('p', h, q, p)]).toEqual(
      hamiltonianVectorField(h, q, p)
    );
    expect(poissonBracket('q*(p+t)', 'p', q, p)).toBe('p + t');
    expect(poissonBracket('q^2', 'p/3', q, p)).toBe('2 * q / 3');
    expect(poissonBracket(1n, h, q, p)).toBe('0');
  });

  it('conserves energy and angular momentum in an isotropic oscillator', () => {
    const energy = '(x^2 + y^2 + px^2 + py^2)/2';
    expect(poissonBracket(energy, energy, positions, momenta)).toBe('0');
    expect(poissonBracket('x*py - y*px', energy, positions, momenta)).toBe('0');
  });
});

describe('canonical phase-space validation', () => {
  it('rejects missing, duplicate and non-variable coordinates before differentiating', () => {
    expect(() => hamiltonianVectorField(0, [], [])).toThrow(TypeError);
    expect(() => poissonBracket('q', 'p', q, momenta)).toThrow(RangeError);
    expect(() => hamiltonianVectorField('x', ['x', 'x'], momenta)).toThrow(RangeError);
    expect(() => poissonBracket('q', 'p', q, q)).toThrow(RangeError);
    expect(() => hamiltonianVectorField('q', ['x+y'], p)).toThrow(TypeError);
    expect(() => poissonBracket('q', 'p', q, ['pi'])).toThrow(TypeError);
    expect(() => hamiltonianVectorField('q', ['Infinity'], p)).toThrow(TypeError);
    expect(() => Reflect.apply(poissonBracket, undefined, ['q', 'p', q, 'p'])).toThrow(TypeError);
  });

  it('identifies invalid scalar inputs with the public operation name', () => {
    expect(() => hamiltonianVectorField('q +', q, p)).toThrow(/hamiltonianVectorField/);
    expect(() => poissonBracket('', 'p', q, p)).toThrow(/poissonBracket/);
    expect(() => poissonBracket('q', NaN, q, p)).toThrow(/poissonBracket/);
  });
});
