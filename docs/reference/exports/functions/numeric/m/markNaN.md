# markNaN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
markNaN(data: readonly (readonly number[])[], vindex: DataIndex | readonly DataIndex[]): number[][]
markNaN(data: SplineVectorInput, vindex: number | readonly number[]): number[]
markNaN(data: ScreeningData, vindex: DataIndex | readonly DataIndex[]): number[] | number[][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`matchNaN`](matchNaN.md)
<!-- END GENERATED -->

Replace chosen entries by NaN (Mathcad `markNaN`).

## Details

- `markNaN(data, vindex)` copies the vector or matrix and writes `NaN` at the zero-based indices `vindex`; for a matrix each index is a `[row, column]` pair, or a bare number that marks the whole row.
- The input is never modified; `filterNaN` drops what this marks.

## Examples

### Basic Examples

```ts
markNaN([1, 99, 3], [1])[1]; // => NaN
```

## See Also

[`filterNaN`](../f-1/filterNaN.md) removes the marks, [`matchNaN`](matchNaN.md) lists the positions, and [`excludedata`](../e/excludedata.md) masks by rule.
