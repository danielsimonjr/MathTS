# acos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acos(a: number): number | Complex
acos(a: Complex): Complex
acos(a: BigNumber): BigNumber
acos(a: NumberTypedArray): Float64Array
acos(a: number[]): (number | Complex)[]
acos(a: number[][]): (number | Complex)[][]
acos(a: readonly ElementwiseLeaf[]): unknown[]
acos(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
acos(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
acos(a: Fraction): number | Complex
acos(a: unknown): unknown
```

**See Also:** [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse cosine (arc cosine) in radians.

## Details

- A real argument in `[-1, 1]` returns `Math.acos(x)`; a real argument with `|x| > 1` promotes to `Complex`.
- A `Complex` argument returns the complex arc cosine; `BigNumber` returns the arc cosine at the configured precision.
- `Float64Array` inputs return `NaN` outside `[-1, 1]`, as `Math.acos` does.

## Examples

### Basic Examples

```ts
acos(1); // => 0
acos(0.5); // => 1.0471975511965979
```

### Scope

```ts
acos(2).im; // => 1.3169578969248166
```

### Properties and Relations

```ts
Math.acos(0.5) === acos(0.5); // => true
```

## See Also

[`cos`](../c-s/cos.md), [`asin`](asin.md), [`atan`](atan.md), and the degree-based variant [`acosd`](acosd.md).
