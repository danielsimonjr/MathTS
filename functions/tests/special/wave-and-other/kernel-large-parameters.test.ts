/**
 * The worker kernels of the built package at large parameters: the kernel source must hold every
 * function that the large-parameter branch calls, under the names that the bundler gave them.
 */
import { describe, it, expect } from 'vitest';
import {
  InverseBetaRegularized,
  InverseGammaRegularized,
  betainc,
  gammainc,
  gammaincp,
  workerKernel as builtWorkerKernel,
} from '@danielsimonjr/mathts-functions';

/** Evaluate a kernel in an own scope, as a worker does. */
function evaluate(source: string): (x: number) => number {
  // eslint-disable-next-line no-new-func -- mirrors worker eval of serialized kernels
  return new Function(`return (${source})`)() as (x: number) => number;
}

describe('built worker kernels at large parameters', () => {
  it('gammainc and gammaincp', () => {
    // SciPy 1.18.1: gammainc(1e4, 9900)
    expect(evaluate(builtWorkerKernel('gammainc', 1e4))(9900)).toBeCloseTo(0.158651192193565, 13);
    for (const x of [500, 9900, 1e4, 1.1e4, 3e4]) {
      expect(evaluate(builtWorkerKernel('gammainc', 1e4))(x)).toBe(gammainc(1e4, x));
      expect(evaluate(builtWorkerKernel('gammaincp', 1e4))(x)).toBe(gammaincp(1e4, x));
    }
  });

  it.each([
    [3e6, 3e6],
    [1e4, 3e3],
    [1e4, 0.05],
    [0.05, 1e4],
    [200, 0.1],
  ])('betainc with (%d, %d)', (a, b) => {
    const kernel = evaluate(builtWorkerKernel('betainc', a, b));
    for (const x of [1e-6, 0.5, 0.77, 0.999, 0.99999]) expect(kernel(x)).toBe(betainc(a, b, x));
  });
});

describe('inverses at large parameters', () => {
  it('stay at the converged point', () => {
    // SciPy 1.18.1: gammainccinv(1000, 0.1) and betaincinv(1000, 2000, 0.3)
    expect(InverseGammaRegularized(1000, 0.1)).toBeCloseTo(1040.73430801369, 9);
    expect(InverseBetaRegularized(0.3, 1000, 2000)).toBeCloseTo(0.32879302774052, 13);
  });
});
