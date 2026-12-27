# matchNaN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
matchNaN(M: readonly (readonly number[])[]): [number, number][]
matchNaN(M: SplineVectorInput): number[]
matchNaN(M: ScreeningData): number[] | [number, number][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](markNaN.md)
<!-- END GENERATED -->

Positions of the NaN entries.

## Details

- `matchNaN(M)` returns, for a vector, the zero-based indices of the `NaN` entries; for a matrix, the `[row, column]` pairs, scanned row-major.
- Clean input answers an empty list.

## Examples

### Basic Examples

```ts
matchNaN([1, NaN, 3]); // => [1]
```

## See Also

[`markNaN`](markNaN.md) writes the positions this reads, and [`filterNaN`](../f-1/filterNaN.md) removes them.
