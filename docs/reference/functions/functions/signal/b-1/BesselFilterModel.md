# BesselFilterModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
BesselFilterModel(N: number, wn: number | readonly number[] = 1, opts?: { btype?: FilterBtype | string; norm?: BesselNorm }): BesselFilterModelResult
```

**See Also:** [`bessel`](bessel.md) · [`besselap`](besselap.md) · [`besself`](besself.md) · [`iirdesign`](../i-1/iirdesign.md) · [`iirfilter`](../i-1/iirfilter.md) · [`impinvar`](../i-3/impinvar.md)
<!-- END GENERATED -->

Analog Bessel filter model of the Wolfram Language.

## Details

- `BesselFilterModel(N, wn?, opts?)` designs the continuous-time order-`N` lowpass Bessel filter with cutoff `wn` (rad/s, default 1) and the delay normalization `H(s) = theta_N(0) / theta_N(s / wn)`.
- The result carries both forms at once: `{ b, a, z, p, k, order, cutoff, analog }`, with `analog` always `true` and the poles in the left half-plane.

## Examples

### Basic Examples

```ts
const m = BesselFilterModel(2);
m.b; // => [3]
m.a; // => [1, 3, 3]
m.k; // => 3
```

## See Also

[`besselap`](besselap.md) is the prototype under the SciPy normalizations.
