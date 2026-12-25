# hermevander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermevander(x: number | readonly number[] | Float64Array, deg: number, options?: SeriesMapOptions): number[][]
hermevander(x: SeriesOperand, deg: number, options?: SeriesMapOptions): SeriesValue[] | OutputMatrix
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Vandermonde matrix with the columns `He_0(x), ..., He_deg(x)`, as `numpy.polynomial.hermite_e.hermevander`.

## Details

- `x` — Sample points; a scalar gives one row.
- `deg` — Largest degree.
- `options` — `{ domain, window }` to map the points first.
- Returns matrix of the shape `[...x.shape, deg + 1]`.

## Examples

### Basic Examples

```ts
hermevander([0, 2], 2); // => [[1, 0, -1], [1, 2, 3]]
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
