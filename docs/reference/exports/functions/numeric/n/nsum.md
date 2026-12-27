# nsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/nsum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/nsum.ts)

**Surfaces:** functions export

**Usage**

```ts
nsum(f: (x: number) => number, a: number, b: number, opts: NsumOptions = {}): NsumResult
```

<!-- END GENERATED -->

Finite or accelerated-infinite series summation (SciPy `nsum`).

## Details

- `nsum(f, a, b, opts?)` sums `f(a + k * step)` from `a` through `floor((b - a) / step) + 1` terms; with `b = Infinity` the tail is Euler-Maclaurin accelerated — a direct partial sum, an adaptive-quadrature tail integral and Bernoulli derivative corrections.
- `opts` carries `step` (default `1`), `log`, `maxterms`, `rtol` and `atol`; the result `{ sum, error, converged, status, nfev }` reports the estimate.
- A lower limit above the upper, a non-positive step or an infinite `a` throw.

## Examples

### Basic Examples

The Basel series to `pi^2 / 6`:

```ts
nsum((k) => 1 / (k * k), 1, Infinity).sum; // => 1.6449340668482264
Math.PI ** 2 / 6; // => 1.6449340668482264
```

A finite geometric tail:

```ts
nsum((k) => 1 / (k * (k + 1)), 1, 100).sum; // => 0.9900990099009901
```

## See Also

[`definiteIntegral`](../d/definiteIntegral.md) integrates instead of summing, and [`quadgk`](../q/quadgk.md) carries the tail integral this composes.
