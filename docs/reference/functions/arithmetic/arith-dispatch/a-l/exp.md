# exp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/exp-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/exp-log.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
exp(a: number): number
exp(a: Complex): Complex
exp(a: BigNumber): BigNumber
exp(a: Dual): Dual
exp(a: NumberTypedArray): Float64Array
exp(a: number[]): number[]
exp(a: number[][]): number[][]
exp(a: readonly ElementwiseLeaf[]): unknown[]
exp(a: DenseMatrix): DenseMatrix
exp(a: SparseMatrix): SparseMatrix
exp(a: Fraction): number
```

**See Also:** [`expm1`](expm1.md) · [`log10`](log10.md) · [`log1p`](log1p.md) · [`log2`](log2.md)
<!-- END GENERATED -->

Natural exponential `e^x`.

## Details

- `exp(x)` returns `e^x` for numbers, `Complex`, `BigNumber`, `Fraction`, and `Dual` inputs.
- `Float64Array`, arrays, and matrices map element-wise; large numeric arrays may use the WASM kernel.

## Examples

### Basic Examples

```ts
exp(2); // => 7.38905609893065
```

### Scope

```ts
exp([0, 1]); // => [1, 2.718281828459045]
```

### Properties and Relations

```ts
exp(0); // => 1
```

## See Also

[`expm1`](expm1.md), [`log`](<../../../matrix/(root)/d-l/log.md>), [`pow`](../m-s/pow.md), and [`exp2`](../../ufuncs/a-e/exp2.md).
