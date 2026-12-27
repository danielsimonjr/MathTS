# acsc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acsc(a: number): number | Complex
acsc(a: Complex): Complex
acsc(a: BigNumber): BigNumber
acsc(a: number[]): (number | Complex)[]
acsc(a: number[][]): (number | Complex)[][]
acsc(a: readonly ElementwiseLeaf[]): unknown[]
acsc(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
acsc(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
acsc(a: Fraction): number | Complex
acsc(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse cosecant (arc cosecant) in radians.

## Details

- A real argument with `|x| >= 1` returns `Math.asin(1 / x)`; a real argument with `|x| < 1` promotes to `Complex`.
- At `0` the result is `asin(1 / 0)`; elsewhere the value stays finite where `1 / a` overflows.
- `BigNumber` returns `asin(1 / a)` at the configured precision.

## Examples

### Basic Examples

```ts
acsc(2); // => 0.5235987755982989
acsc(1); // => 1.5707963267948966
```

### Properties and Relations

```ts
asin(1 / 2) === acsc(2); // => true
```

## See Also

[`csc`](../c-s/csc.md), [`asec`](asec.md), [`acot`](acot.md), and the degree-based variant [`acscd`](acscd.md).
