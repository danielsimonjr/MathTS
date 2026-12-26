# mode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mode(a: readonly number[] | readonly (readonly number[])[] | Matrix): number[] | number
mode(a: NumberTypedArray | Float32Array): number[] | number
mode(a: readonly number[] | readonly (readonly number[])[] | Matrix, b: StatReduceOptions): unknown
mode(a: NumberTypedArray | Float32Array, b: StatReduceOptions): unknown
mode<T extends Fraction | BigNumber | Complex | bigint>(a: ExactData<T>): T[]
mode(first: number, ...rest: number[]): number[]
mode(first: number | string, ...rest: (number | string)[]): (number | string)[]
mode<T extends Fraction | BigNumber | Complex | bigint>(first: T, ...rest: T[]): T[]
mode(a: readonly unknown[] | Matrix | MatrixValue): unknown
mode(a: readonly number[] | readonly (readonly number[])[] | Float64Array | Float32Array, opts: ModeOptions): number | number[] | ModeInfoResult
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Most frequent value(s) of a sample.

## Details

- `mode(a)` returns one mode or several (an array when ties exist); options extend it with an `opts` object.

## Examples

### Basic Examples

```ts
mode([1, 2, 2, 3]); // => [2]
```

## See Also

[`median`](median.md) needs an order instead of counts; [`parallelStatMode`](../../parallel-summaries/i-p/parallelStatMode.md) is the worker form.
