# mad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mad(a: readonly number[] | readonly (readonly number[])[] | Matrix): number
mad(a: NumberTypedArray | Float32Array): number
mad(a: readonly number[] | readonly (readonly number[])[] | Matrix, b: StatReduceOptions): number
mad(a: NumberTypedArray | Float32Array, b: StatReduceOptions): number
mad<T extends Fraction | BigNumber>(a: ExactData<T>): T
mad(a: ExactData<bigint>): bigint | Fraction
mad(first: bigint, ...rest: bigint[]): bigint | Fraction
mad(first: number, ...rest: number[]): number
mad<T extends Fraction | BigNumber>(first: T, ...rest: T[]): T
mad(a: readonly unknown[] | Matrix | MatrixValue): unknown
mad(a: readonly number[] | readonly (readonly number[])[] | Float64Array | Float32Array, opts: MadOptions): number
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`median`](median.md) · [`mode`](mode.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Median absolute deviation about the median.

## Details

- `mad(a)` computes the median of `|x - median(x)|` over a flat sample or a matrix.

## Examples

### Basic Examples

```ts
mad([1, 2, 3, 4]); // => 1
```

## See Also

[`median`](median.md) centers it; [`ksdensity`](../../smoothed-densities/k-m/ksdensity.md) uses the same scale rule.
