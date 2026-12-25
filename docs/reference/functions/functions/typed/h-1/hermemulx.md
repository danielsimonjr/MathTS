# hermemulx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermemulx(c: RealSeriesOperand): number[]
hermemulx(c: SeriesOperand): SeriesVector
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md)
<!-- END GENERATED -->

Product of a HermiteE series and the variable `x`, as `numpy.polynomial.hermite_e.hermemulx`.

## Details

- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermemulx([1, 2, 3]); // => [2, 7, 2, 3]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemul`](hermemul.md)](hermemul.md), [[`hermediv`](hermediv.md)](hermediv.md) of the same series family.
