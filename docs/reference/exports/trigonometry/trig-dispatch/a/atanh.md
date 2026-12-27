# atanh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_atanh_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
atanh(a: number): number | Complex
atanh(a: Complex): Complex
atanh(a: BigNumber): BigNumber
atanh(a: NumberTypedArray): Float64Array
atanh(a: number[]): (number | Complex)[]
atanh(a: number[][]): (number | Complex)[][]
atanh(a: readonly ElementwiseLeaf[]): unknown[]
atanh(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
atanh(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
atanh(a: Fraction): number | Complex
atanh(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md)
<!-- END GENERATED -->

Inverse hyperbolic tangent in radians.

## Details

- A real argument in `(-1, 1)` returns `Math.atanh(x)`; a real argument with `|x| >= 1` promotes to `Complex`.
- A `Complex` argument returns the complex inverse hyperbolic tangent.
- `BigNumber` arguments return the value at the configured precision.
- `Float64Array` inputs return `NaN` outside `(-1, 1)`.

## Examples

### Basic Examples

```ts
atanh(0); // => 0
atanh(0.5); // => 0.5493061443340548
```

### Properties and Relations

```ts
Math.atanh(0.5) === atanh(0.5); // => true
```

## See Also

[`asinh`](asinh.md), [`acosh`](acosh.md), and [`tan`](../t/tan.md) for the forward tangent.
