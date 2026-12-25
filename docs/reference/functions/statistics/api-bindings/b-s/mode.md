# mode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mode(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix)): number[] | number
mode(a: NumberTypedArray | Float32Array): number[] | number
mode(a: readonly number[] | readonly (readonly number[])[] | (DenseMatrix | SparseMatrix), b: StatReduceOptions): u...
mode(a: NumberTypedArray | Float32Array, b: StatReduceOptions): unknown
mode<T extends Fraction | BigNumber | Complex | bigint>(a: ExactData<T>): T[]
mode(first: number, ...rest: number[]): number[]
mode(first: number | string, ...rest: (number | string)[]): (number | string)[]
mode<T extends Fraction | BigNumber | Complex | bigint>(first: T, ...rest: T[]): T[]
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->
