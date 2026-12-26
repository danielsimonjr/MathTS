# cot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cot(a: number): number
cot(a: Complex): Complex
cot(a: BigNumber): BigNumber
cot(a: UnitInstance): number | Complex | BigNumber
cot(a: NumberTypedArray): Float64Array
cot(a: number[]): number[]
cot(a: number[][]): number[][]
cot(a: readonly ElementwiseLeaf[]): unknown[]
cot(a: DenseMatrix): DenseMatrix
cot(a: SparseMatrix): SparseMatrix
cot(a: Fraction): number
cot(a: unknown): unknown
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Cotangent of an angle in radians, `1 / tan(x)`.

## Details

- Computed as `1 / Math.tan(x)` for a `number` and `tan(z).inverse()` for a `Complex` argument.
- `BigNumber` arguments use `new BigNumber(1).divide(a.tan())`; `Fraction` is read as its numeric value.
- A `Unit` argument is treated as an angle unit and converted to radians first.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `cot` element-wise.

## Examples

### Basic Examples

```ts
cot(Math.PI / 4); // => 1
cot(Math.PI / 2); // => 6.123233995736766e-17
```

### Properties and Relations

```ts
1 / tan(0.5) === cot(0.5); // => true
```

### Possible Issues

```ts
cot(0); // => Infinity
```

## See Also

[`tan`](../t/tan.md), [`csc`](csc.md), [`sec`](sec.md), and the degree-based variant [`cotd`](cotd.md).
