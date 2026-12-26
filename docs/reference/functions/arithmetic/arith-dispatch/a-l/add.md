# add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/add-subtract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/add-subtract.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
add(a: number, b: number): number
add(a: bigint, b: bigint): bigint
add(a: bigint, b: number): number
add(a: number, b: bigint): number
add(a: Complex, b: Complex): Complex
add(a: Fraction, b: Fraction): Fraction
add(a: BigNumber, b: BigNumber): BigNumber
add(a: UnitInstance, b: UnitInstance): UnitInstance
add(a: Dual, b: Dual): Dual
add(a: Dual, b: number): Dual
add(a: number, b: Dual): Dual
add(a: number, b: Complex): Complex
add(a: Complex, b: number): Complex
add(a: number, b: Fraction): Fraction
add(a: Fraction, b: number): Fraction
add(a: number, b: BigNumber): BigNumber
add(a: BigNumber, b: number): BigNumber
add(a: NumberTypedArray, b: NumberTypedArray): Float64Array
add(a: number[], b: number[]): number[]
add(a: number[], b: number): number[]
add(a: number, b: number[]): number[]
add(a: DenseMatrix, b: DenseMatrix): DenseMatrix
add(a: SparseMatrix, b: SparseMatrix): SparseMatrix
add(a: DenseMatrix, b: number): DenseMatrix
add(a: number, b: DenseMatrix): DenseMatrix
add(a: SparseMatrix, b: number): SparseMatrix
add(a: number, b: SparseMatrix): SparseMatrix
add(a: DenseMatrix, b: number[]): DenseMatrix
add(a: number[], b: DenseMatrix): DenseMatrix
add(a: SparseMatrix, b: number[]): DenseMatrix
add(a: number[], b: SparseMatrix): DenseMatrix
add(a: DenseMatrix, b: SparseMatrix): DenseMatrix
add(a: SparseMatrix, b: DenseMatrix): DenseMatrix
add(a: unknown, b: unknown, ...rest: unknown[]): unknown
```

**See Also:** [`subtract`](../m-s/subtract.md)
<!-- END GENERATED -->

Polymorphic addition for numbers, exact types, matrices, and collections.

## Details

- `add(a, b)` returns `a + b` for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Unit`, and `Dual` operands.
- Mixed numeric types coerce through the active number configuration; two arrays or matrices add element-wise.
- More than two arguments fold pairwise through the binary `add`.
- Invalid scalar operands throw `TypeError: add: unexpected type …`.

## Examples

### Basic Examples

```ts
add(1, 2); // => 3
add(0.1, 0.2); // => 0.30000000000000004
```

### Scope

```ts
add([1, 2], [3, 4]); // => [4, 6]
```

### Properties and Relations

```ts
add(1, 2, 3, 4); // => 10
```

## See Also

[`subtract`](../m-s/subtract.md), [`sum`](../m-s/sum.md), [`multiply`](../m-s/multiply.md), and [`unaryPlus`](../t-v/unaryPlus.md).
