# cosh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/hyperbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/hyperbolic.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cosh(a: number): number
cosh(a: Complex): Complex
cosh(a: BigNumber): BigNumber
cosh(a: NumberTypedArray): Float64Array
cosh(a: number[]): number[]
cosh(a: number[][]): number[][]
cosh(a: readonly ElementwiseLeaf[]): unknown[]
cosh(a: DenseMatrix): DenseMatrix
cosh(a: SparseMatrix): SparseMatrix
cosh(a: Fraction): number
cosh(a: unknown): unknown
```

**See Also:** [`sinh`](../m-s/sinh.md) · [`tanh`](../t-v/tanh.md)
<!-- END GENERATED -->

Hyperbolic cosine.

## Details

- `cosh(x)` returns `cosh(x)` for numbers, `Complex`, `BigNumber`, and `Fraction` inputs.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
cosh(0.5); // => 1.1276259652063807
```

### Scope

```ts
cosh([0, 1]); // => [1, 1.5430806348152437]
```

### Properties and Relations

```ts
cosh(0); // => 1
```

## See Also

[`sinh`](../m-s/sinh.md), [`tanh`](../t-v/tanh.md), [`acosh`](../../../trigonometry/trig-dispatch/a/acosh.md), and [`exp`](exp.md).
