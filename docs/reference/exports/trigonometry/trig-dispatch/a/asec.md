# asec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
asec(a: number): number | Complex
asec(a: Complex): Complex
asec(a: BigNumber): BigNumber
asec(a: number[]): (number | Complex)[]
asec(a: number[][]): (number | Complex)[][]
asec(a: readonly ElementwiseLeaf[]): unknown[]
asec(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
asec(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
asec(a: Fraction): number | Complex
asec(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse secant (arc secant) in radians.

## Details

- A real argument with `|x| >= 1` returns `Math.acos(1 / x)`; a real argument with `|x| < 1` promotes to `Complex`.
- `BigNumber` returns `acos(1 / a)` at the configured precision.

## Examples

### Basic Examples

```ts
asec(2); // => 1.0471975511965979
asec(1); // => 0
```

### Properties and Relations

```ts
acos(1 / 2) === asec(2); // => true
```

## See Also

[`sec`](../c-s/sec.md), [`acsc`](acsc.md), [`acot`](acot.md), and the degree-based variant [`asecd`](asecd.md).
