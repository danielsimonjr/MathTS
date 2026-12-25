# legvander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legvander(x: number | readonly number[] | Float64Array, deg: number, options?: SeriesMapOptions): number[][]
legvander(x: SeriesOperand, deg: number, options?: SeriesMapOptions): SeriesValue[] | OutputMatrix
```

**See Also:** [`leg2poly`](../l-2/leg2poly.md) · [`legadd`](../l-2/legadd.md) · [`legcompanion`](../l-2/legcompanion.md) · [`legder`](../l-2/legder.md) · [`legdiv`](../l-2/legdiv.md) · [`legfit`](../l-2/legfit.md) · [`legfromroots`](../l-2/legfromroots.md) · [`leggrid2d`](../l-2/leggrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix with the columns `P_0(x), ..., P_deg(x)`, as `numpy.polynomial.legendre.legvander`.

## Details

- `x` — Sample points; a scalar gives one row.
- `deg` — Largest degree.
- `options` — `{ domain, window }` to map the points first.
- Returns matrix of the shape `[...x.shape, deg + 1]`.

## Examples

### Basic Examples

```ts
legvander([0, 2], 2); // => [[1, 0, -0.5], [1, 2, 5.5]]
```

## See Also

[[`legadd`](../l-2/legadd.md)](../l-2/legadd.md), [[`legsub`](../l-2/legsub.md)](../l-2/legsub.md), [[`legmulx`](../l-2/legmulx.md)](../l-2/legmulx.md), [[`legmul`](../l-2/legmul.md)](../l-2/legmul.md) of the same series family.
