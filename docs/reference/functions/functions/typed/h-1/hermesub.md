# hermesub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermesub(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
hermesub(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md)
<!-- END GENERATED -->

Difference `c1 - c2` of two HermiteE series, as `numpy.polynomial.hermite_e.hermesub`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
hermesub([1, 2, 3], [3, 2, 1]); // => [-2, 0, 2]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md), [[`hermediv`](hermediv.md)](hermediv.md) of the same series family.
