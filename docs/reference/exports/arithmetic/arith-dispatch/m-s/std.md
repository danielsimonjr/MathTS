# std

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
std(a: number[] | number[][]): number
std(a: number[] | number[][], b: string): number
std(a: number[] | number[][], b: StatReduceOptions): number | number[]
std(a: number[] | number[][], b: string, c: StatReduceOptions): number | number[]
std(a: number[] | number[][], b: number | BigNumber): number | number[]
std(a: number[] | number[][], b: number | BigNumber, c: string): number | number[]
std(a: number[] | number[][], b: number | BigNumber, c: StatReduceOptions): number | number[]
std(a: NumberTypedArray): number
std(a: Float32Array): number
std(a: NumberTypedArray, b: string): number
std(a: Float32Array, b: string): number
std(a: NumberTypedArray, b: StatReduceOptions): number
std(a: Float32Array, b: StatReduceOptions): number
std(a: NumberTypedArray, b: string, c: StatReduceOptions): number
std(a: Float32Array, b: string, c: StatReduceOptions): number
std(a: Matrix): number
std(a: Matrix, b: string): number
std(a: Matrix, b: StatReduceOptions): number | number[]
std(a: Matrix, b: string, c: StatReduceOptions): number | number[]
std(a: Matrix, b: number | BigNumber): number | number[]
std(a: Matrix, b: number | BigNumber, c: string): number | number[]
std(a: Matrix, b: number | BigNumber, c: StatReduceOptions): number | number[]
std(...rest: (number | bigint | Fraction | BigNumber | Complex | UnitInstance)[]): number
std(a: ExactData<BigNumber>): BigNumber
std(a: ExactData<Fraction | Complex | bigint>): number
std(a: number | bigint | Fraction | BigNumber | Complex | UnitInstance | readonly unknown[] | Matrix | MatrixValue, b: number | bigint | Fraction | BigNumber | Complex | UnitInstance | readonly unknown[] | Matrix | MatrixValue, ...rest: (number | bigint | Fraction | BigNumber | Complex | UnitInstance | readonly unknown[] | Matrix | MatrixValue)[]): unknown
std(a: readonly unknown[] | Matrix | MatrixValue, b?: number | BigNumber | string | StatReduceOptions, c?: string | StatReduceOptions): unknown
std(data: AxisReductionInput, options: AxisReduceOptions): unknown
std(data: AxisReductionInput, axis: number, options: AxisReduceOptions): unknown
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`mean`](mean.md) · [`nanmean`](nanmean.md) · [`nanstd`](nanstd.md) · [`nanvariance`](nanvariance.md) · [`sum`](sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Standard deviation of values.

## Details

- `std(array)` is the square root of `variance`, using the same normalization and options.
- The default is the unbiased sample standard deviation.
- A dimension and an options object select axis reduction and `ddof` alternatives.

## Examples

### Basic Examples

```ts
std([1, 2, 3]); // => 1
std([1, 2, 3], 'uncorrected'); // => 0.816496580927726
```

### Scope

```ts
std(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [1.4142135623730951, 1.4142135623730951]
```

### Properties and Relations

```ts
std([1, 2, 3], { ddof: 0 }); // => 0.816496580927726
```

## See Also

[`variance`](../t-v/variance.md), [`mean`](mean.md), [`nanstd`](nanstd.md), and [`sum`](sum.md).
