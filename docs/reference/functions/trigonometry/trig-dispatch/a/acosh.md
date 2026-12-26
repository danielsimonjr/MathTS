# acosh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acosh(a: number): number | Complex
acosh(a: Complex): Complex
acosh(a: BigNumber): BigNumber
acosh(a: NumberTypedArray): Float64Array
acosh(a: number[]): (number | Complex)[]
acosh(a: number[][]): (number | Complex)[][]
acosh(a: readonly ElementwiseLeaf[]): unknown[]
acosh(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
acosh(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
acosh(a: Fraction): number | Complex
acosh(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse hyperbolic cosine in radians.

## Details

- A real argument `x >= 1` returns `Math.acosh(x)`; a real argument `x < 1` promotes to `Complex`.
- For `x <= -1` the value is `acosh(|x|) + i*pi`, computed without the overflow of `x^2 - 1`.
- `BigNumber` arguments return the value at the configured precision.
- `Float64Array` inputs return `NaN` outside `[1, Infinity)`.

## Examples

### Basic Examples

```ts
acosh(1); // => 0
acosh(2); // => 1.3169578969248166
```

### Scope

```ts
acosh(0).im; // => 1.5707963267948966
```

### Properties and Relations

```ts
Math.acosh(2) === acosh(2); // => true
```

## See Also

[`asinh`](asinh.md), [`atanh`](atanh.md), and the [`gudermannian`](../c-s/gudermannian.md) family.
