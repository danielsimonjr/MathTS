# csc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csc(a: number): number
csc(a: Complex): Complex
csc(a: BigNumber): BigNumber
csc(a: UnitInstance): number | Complex | BigNumber
csc(a: NumberTypedArray): Float64Array
csc(a: number[]): number[]
csc(a: number[][]): number[][]
csc(a: readonly ElementwiseLeaf[]): unknown[]
csc(a: DenseMatrix): DenseMatrix
csc(a: SparseMatrix): SparseMatrix
csc(a: Fraction): number
csc(a: unknown): unknown
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Cosecant of an angle in radians, `1 / sin(x)`.

## Details

- Computed as `1 / Math.sin(x)` for a `number` and `sin(z).inverse()` for a `Complex` argument.
- `BigNumber` arguments use `new BigNumber(1).divide(a.sin())`; `Fraction` is read as its numeric value.
- A `Unit` argument is treated as an angle unit and converted to radians first.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `csc` element-wise.

## Examples

### Basic Examples

```ts
csc(Math.PI / 2); // => 1
csc(Math.PI / 6); // => 2
```

### Properties and Relations

```ts
1 / sin(0.5) === csc(0.5); // => true
```

### Possible Issues

```ts
csc(0); // => Infinity
```

## See Also

[`sin`](sin.md), [`sec`](sec.md), [`cot`](cot.md), and the degree-based variant [`cscd`](cscd.md).
