# tanh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/hyperbolic.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tanh(a: number): number
tanh(a: Complex): Complex
tanh(a: BigNumber): BigNumber
tanh(a: NumberTypedArray): Float64Array
tanh(a: number[]): number[]
tanh(a: number[][]): number[][]
tanh(a: readonly ElementwiseLeaf[]): unknown[]
tanh(a: DenseMatrix): DenseMatrix
tanh(a: SparseMatrix): SparseMatrix
tanh(a: Fraction): number
tanh(a: unknown): unknown
```

**See Also:** [`cosh`](../a-l/cosh.md) · [`sinh`](../m-s/sinh.md)
<!-- END GENERATED -->

Hyperbolic tangent.

## Details

- `tanh(x)` returns `tanh(x)` for numbers, `Complex`, `BigNumber`, and `Fraction` inputs.
- Arrays and matrices map element-wise; large numeric arrays may use the WASM kernel.

## Examples

### Basic Examples

```ts
tanh(0.5); // => 0.46211715726000974
```

### Scope

```ts
tanh([0, 1]); // => [0, 0.7615941559557649]
```

### Properties and Relations

```ts
tanh(0); // => 0
```

## See Also

[`sinh`](../m-s/sinh.md), [`cosh`](../a-l/cosh.md), [`atanh`](../../../trigonometry/trig-dispatch/a/atanh.md), and [`exp`](../a-l/exp.md).
