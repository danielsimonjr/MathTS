# asin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
asin(a: number): number | Complex
asin(a: Complex): Complex
asin(a: BigNumber): BigNumber
asin(a: NumberTypedArray): Float64Array
asin(a: number[]): (number | Complex)[]
asin(a: number[][]): (number | Complex)[][]
asin(a: readonly ElementwiseLeaf[]): unknown[]
asin(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
asin(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
asin(a: Fraction): number | Complex
asin(a: unknown): unknown
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asinh`](asinh.md) · [`atan`](atan.md) · [`atan2`](atan2.md)
<!-- END GENERATED -->

Inverse sine (arc sine) in radians.

## Details

- A real argument in `[-1, 1]` returns `Math.asin(x)`; a real argument with `|x| > 1` promotes to `Complex`.
- A `Complex` argument returns the complex arc sine; `BigNumber` returns the arc sine at the configured precision.
- `Float64Array` inputs return `NaN` outside `[-1, 1]`, as `Math.asin` does.

## Examples

### Basic Examples

```ts
asin(0); // => 0
asin(0.5); // => 0.5235987755982989
```

### Scope

```ts
asin(2).im; // => -1.3169578969248166
```

### Properties and Relations

```ts
Math.asin(0.5) === asin(0.5); // => true
```

### Possible Issues

```ts
asin(2).re; // => 1.5707963267948966
```

## See Also

[`sin`](../c-s/sin.md), [`acos`](acos.md), [`atan`](atan.md), and the degree-based variant [`asind`](asind.md).
