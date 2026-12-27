# variance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
variance(a: number[] | number[][]): number
variance(a: number[] | number[][], b: string): number
variance(a: number[] | number[][], b: StatReduceOptions): number | number[]
variance(a: number[] | number[][], b: string, c: StatReduceOptions): number | number[]
variance(a: number[] | number[][], b: number | BigNumber): number | number[]
variance(a: number[] | number[][], b: number | BigNumber, c: string): number | number[]
variance(a: number[] | number[][], b: number | BigNumber, c: StatReduceOptions): number | number[]
variance(a: NumberTypedArray): number
variance(a: Float32Array): number
variance(a: NumberTypedArray, b: string): number
variance(a: Float32Array, b: string): number
variance(a: NumberTypedArray, b: StatReduceOptions): number
variance(a: Float32Array, b: StatReduceOptions): number
variance(a: NumberTypedArray, b: string, c: StatReduceOptions): number
variance(a: Float32Array, b: string, c: StatReduceOptions): number
variance(a: Matrix): number
variance(a: Matrix, b: string): number
variance(a: Matrix, b: StatReduceOptions): number | number[]
variance(a: Matrix, b: string, c: StatReduceOptions): number | number[]
variance(a: Matrix, b: number | BigNumber): number | number[]
variance(a: Matrix, b: number | BigNumber, c: string): number | number[]
variance(a: Matrix, b: number | BigNumber, c: StatReduceOptions): number | number[]
variance(...rest: (number | bigint | Fraction | BigNumber | Complex | UnitInstance)[]): number
variance<T extends Fraction | BigNumber>(a: ExactData<T>): T
variance(a: ExactData<Complex | bigint>): number
variance(a: number | bigint | Fraction | BigNumber | Complex | UnitInstance | readonly unknown[] | Matrix | MatrixValue, b: number | bigint | Fraction | BigNumber | Complex | UnitInstance | readonly unknown[] | Matrix | MatrixValue, ...rest: (number | bigint | Fraction | BigNumber | Complex | UnitInstance | readonly unknown[] | Matrix | MatrixValue)[]): unknown
variance(a: readonly unknown[] | Matrix | MatrixValue, b?: number | BigNumber | string | StatReduceOptions, c?: string | StatReduceOptions): unknown
variance(data: AxisReductionInput, options: AxisReduceOptions): unknown
variance(data: AxisReductionInput, axis: number, options: AxisReduceOptions): unknown
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`mean`](../m-s/mean.md) · [`nanmean`](../m-s/nanmean.md) · [`nanstd`](../m-s/nanstd.md) · [`nanvariance`](../m-s/nanvariance.md) · [`std`](../m-s/std.md) · [`sum`](../m-s/sum.md)
<!-- END GENERATED -->

Variance of values with selectable normalization.

## Details

- `variance(array)` defaults to the unbiased sample normalization `sum2 / (n - 1)`.
- The second argument selects `'unbiased'`, `'uncorrected'` (population, `sum2 / n`), or `'biased'` (`sum2 / (n + 1)`).
- A dimension and an options object select axis reduction and `ddof` alternatives.

## Examples

### Basic Examples

```ts
variance([1, 2, 3]); // => 1
variance([1, 2, 3], 'uncorrected'); // => 0.6666666666666666
```

### Scope

```ts
variance([1, 2, 3], 'biased'); // => 0.5
```

### Properties and Relations

```ts
variance(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [2, 2]
```

## See Also

[`std`](../m-s/std.md), [`mean`](../m-s/mean.md), [`nanvariance`](../m-s/nanvariance.md), and [`sum`](../m-s/sum.md).
