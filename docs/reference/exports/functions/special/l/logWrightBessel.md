# logWrightBessel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/lambda-riccati-wright.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/lambda-riccati-wright.ts)

**Surfaces:** functions export

**Usage**

```ts
logWrightBessel(a: number, b: number, x: number): number
```

**See Also:** [`lmbda`](lmbda.md) · [`riccatiJn`](../q-r/riccatiJn.md) · [`riccatiYn`](../q-r/riccatiYn.md)
<!-- END GENERATED -->

Natural logarithm of Wright's generalized Bessel function.

## Details

- Computes `ln Phi(a, b; x)`, the `scipy.special.log_wright_bessel`, without forming the (overflown) sum of \`wrightBessel\`: the sum runs outwards from the largest term in a way whose cost does not grow with \`x\`.
- The peak term is located by a doubling-and-halving walk on the log-concave term sequence. A stride `> 1` is used only when the peak is wide and both ends of the sum are negligible, because stride `h` times `h` steps is exact for a near-Gaussian sum.
- Domain `a >= 0`, `b >= 0`, `x >= 0`; outside it gives `NaN`. `x = 0` gives `-1/Gamma(b)` log (`-lgamma(b)`), `a = 0` gives `x - lgamma(b)`.

## Examples

### Basic Examples

```ts
logWrightBessel(1, 1.1, 2); // => 1.409505845344209
```

### Properties and Relations

```ts
logWrightBessel(0, 2, 3); // => 3
Math.log(wrightBessel(1, 1.1, 2)); // => 1.409505845344206
```

## See Also

[`wrightBessel`](../w/wrightBessel.md).
