# filterNaN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
filterNaN(M: readonly (readonly number[])[]): number[][]
filterNaN(M: SplineVectorInput): number[]
filterNaN(M: ScreeningData): number[] | number[][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Remove the entries or rows with a NaN (Mathcad `filterNaN`).

## Details

- `filterNaN(M)` scans the vector or matrix `M` and returns the entries (or the rows of a matrix) that hold no `NaN`.
- A matrix comes back as a new matrix of the surviving rows only; the result is a fresh array either way.
- [`markNaN`](../m/markNaN.md) and `matchNaN` report where the missing values sit instead of dropping them.

## Examples

### Basic Examples

```ts
filterNaN([1, NaN, 3]); // => [1, 3]
```

Matrix rows drop as a block:

```ts
filterNaN([
  [1, 2],
  [NaN, 4],
]); // => [[1, 2]]
```

## See Also

[`markNaN`](../m/markNaN.md) flags the positions, [`matchNaN`](../m/matchNaN.md) lists them, and [`excludedata`](../e/excludedata.md) drops points by a rule.
