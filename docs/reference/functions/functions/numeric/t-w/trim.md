# trim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
trim(v: readonly (readonly number[])[], vindex: DataIndex | readonly DataIndex[]): number[][]
trim(v: SplineVectorInput, vindex: number | readonly number[]): number[]
trim(v: ScreeningData, vindex: DataIndex | readonly DataIndex[]): number[] | number[][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md)
<!-- END GENERATED -->

Trim problem values by a mask or bounds.

## Details

- `trim(v, vindex)` removes the zero-based indices `vindex` from the vector `v` (or the listed [row, column] pairs from a matrix, dropping whole rows); the input stays unchanged and the survivors come back in order.

## Examples

### Basic Examples

```ts
trim([10, 20, 30, 40], [1, 3]); // => [10, 30]
```

## See Also

[`markNaN`](../m/markNaN.md) masks instead of removing, and [`matchNaN`](../m/matchNaN.md) names the rows [`trim`](trim.md) drops.
