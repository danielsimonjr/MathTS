# hermevalnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermevalnd(pts: readonly number[], c: readonly SeriesOperand[] | RealVectorInput): SeriesValue
hermevalnd(pts: readonly SeriesOperand[], c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Values of an N-dimensional HermiteE series at paired points, as `numpy.polynomial.hermite_e.hermevalnd`.

## Details

- `pts` — Array of the N coordinates, all with the same shape.
- `c` — N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`.
- Returns the values, with the shape of one coordinate.

## Examples

### Basic Examples

```ts
hermevalnd(
  [2, 3],
  [
    [1, 2],
    [3, 4],
  ]
); // => 37
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
