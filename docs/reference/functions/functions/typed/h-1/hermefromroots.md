# hermefromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermefromroots(roots: readonly number[] | Float64Array): number[]
hermefromroots(roots: SeriesOperand): number[] | Complex[]
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermegauss`](hermegauss.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

HermiteE series of the monic polynomial with the given roots, as `numpy.polynomial.hermite_e.hermefromroots`. Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest coefficient are rounding).

## Details

- [`roots`](../r-2/roots.md) — Real or complex roots; a multiple root occurs as often as its multiplicity.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermefromroots([-1, 1]); // => [0, 0, 1]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
