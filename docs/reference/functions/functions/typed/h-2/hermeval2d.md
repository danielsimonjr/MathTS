# hermeval2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeval2d(x: number, y: number, c: readonly (readonly number[])[]): number
hermeval2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Values of the 2-D HermiteE series `sum c[i][j] He_i(x) He_j(y)` at paired points, as `numpy.polynomial.hermite_e.hermeval2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape of `x`.

## Examples

### Basic Examples

```ts
hermeval2d(2, 3, [
  [1, 2],
  [3, 4],
]); // => 37
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
