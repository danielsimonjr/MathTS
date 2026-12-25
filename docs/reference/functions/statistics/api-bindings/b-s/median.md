# median

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
median(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix)): number
median(a: NumberTypedArray | Float32Array): number
median(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix), b: string): number
median(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix), b: string, c: string): number
median(a: NumberTypedArray | Float32Array, b: string): number
median(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix), b: StatReduceOptions): n...
median(a: NumberTypedArray | Float32Array, b: StatReduceOptions): number
median(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix), b: number | BigNumber): number | nu...
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`mode`](mode.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Median of a sample: the middle value, or the mean of the two middle values.

## Details

- `median(a)` takes a flat sample or a matrix; the number of values decides between the middle value and the mean of the two middle values.
- The name is the same function object the functions package exports, bound here into the statistics factory scope.

## Examples

### Basic Examples

```ts
median([1, 2, 3, 4]); // => 2.5
median([1, 3, 5]); // => 3
```

## See Also

[`nanmedian`](nanmedian.md) drops NaN values; [`mode`](mode.md) takes the most frequent ones.
