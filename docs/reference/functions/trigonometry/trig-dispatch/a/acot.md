# acot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acot(a: number): number
acot(a: Complex): Complex
acot(a: BigNumber): BigNumber
acot(a: number[]): number[]
acot(a: number[][]): number[][]
acot(a: readonly ElementwiseLeaf[]): unknown[]
acot(a: DenseMatrix): DenseMatrix
acot(a: SparseMatrix): SparseMatrix
acot(a: Fraction): number
acot(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse cotangent (arc cotangent) in radians.

## Details

- A real argument returns `Math.atan(1 / x)`; a `Complex` argument returns `z.inverse().atan()`.
- `BigNumber` returns `atan(1 / a)` at the configured precision.

## Examples

### Basic Examples

```ts
acot(1); // => 0.7853981633974483
acot(0); // => 1.5707963267948966
```

### Properties and Relations

```ts
atan(1 / 1) === acot(1); // => true
```

## See Also

[`cot`](../c-s/cot.md), [`acsc`](acsc.md), [`asec`](asec.md), and the degree-based variant [`acotd`](acotd.md).
