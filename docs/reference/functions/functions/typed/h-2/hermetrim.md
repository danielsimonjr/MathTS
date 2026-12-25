# hermetrim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermetrim(c: RealSeriesOperand, tol?: number): number[]
hermetrim(c: SeriesOperand, tol?: number): SeriesVector
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Remove the trailing coefficients of magnitude at most `tol` from a HermiteE series, as `numpy.polynomial.hermite_e.hermetrim`. The zero series is `[0]`.

## Details

- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- `tol` — Largest magnitude to remove (default 0).
- Returns the remaining coefficients.

## Examples

### Basic Examples

```ts
hermetrim([1, 2, 0.001, 0], 0.01); // => [1, 2]
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
