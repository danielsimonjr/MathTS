# mapdomain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/series-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/series-domain.ts)

**Surfaces:** functions export

**Usage**

```ts
mapdomain(x: number, from: SeriesDomain, to: SeriesDomain): number
mapdomain(x: readonly number[] | Float64Array, from: SeriesDomain, to: SeriesDomain): number[]
mapdomain(x: SeriesOperand, from: SeriesDomain, to: SeriesDomain): SeriesValue | OutputMatrix
```

**See Also:** [`getdomain`](../g/getdomain.md) · [`mapparms`](mapparms.md)
<!-- END GENERATED -->

Map point lists from one interval to another (affine, like `numpy.polynomial` mapdomain).

## Details

- `x` — Points to map.
- `source`, `target` — The two intervals.

## Examples

### Basic Examples

```ts
mapdomain([0, 1], [0, 1], [10, 20]); // => [10, 20]
```

## See Also

[[`mapparms`](mapparms.md)](mapparms.md) gives the affine parameters.
