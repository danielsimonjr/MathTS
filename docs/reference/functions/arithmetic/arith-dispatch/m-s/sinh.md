# sinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/hyperbolic.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sinh(a: number): number
sinh(a: Complex): Complex
sinh(a: BigNumber): BigNumber
sinh(a: NumberTypedArray): Float64Array
sinh(a: number[]): number[]
sinh(a: number[][]): number[][]
sinh(a: readonly ElementwiseLeaf[]): unknown[]
sinh(a: DenseMatrix): DenseMatrix
sinh(a: SparseMatrix): SparseMatrix
sinh(a: Fraction): number
sinh(a: unknown): unknown
```

**See Also:** [`cosh`](../a-l/cosh.md) · [`tanh`](../t-v/tanh.md)
<!-- END GENERATED -->

Hyperbolic sine.

## Details

- `sinh(x)` returns `sinh(x)` for numbers, `Complex`, `BigNumber`, and `Fraction` inputs.
- Arrays and matrices map element-wise; large numeric arrays may use the WASM kernel.

## Examples

### Basic Examples

```ts
sinh(0.5); // => 0.5210953054937474
```

### Scope

```ts
sinh([0, 1]); // => [0, 1.1752011936438014]
```

### Properties and Relations

```ts
sinh(0); // => 0
```

## See Also

[`cosh`](../a-l/cosh.md), [`tanh`](../t-v/tanh.md), [`asinh`](../../../trigonometry/trig-dispatch/a/asinh.md), and [`exp`](../a-l/exp.md).
