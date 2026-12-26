# sec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_sec_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
sec(a: number): number
sec(a: Complex): Complex
sec(a: BigNumber): BigNumber
sec(a: UnitInstance): number | Complex | BigNumber
sec(a: NumberTypedArray): Float64Array
sec(a: number[]): number[]
sec(a: number[][]): number[][]
sec(a: readonly ElementwiseLeaf[]): unknown[]
sec(a: DenseMatrix): DenseMatrix
sec(a: SparseMatrix): SparseMatrix
sec(a: Fraction): number
sec(a: unknown): unknown
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Secant of an angle in radians, `1 / cos(x)`.

## Details

- Computed as `1 / Math.cos(x)` for a `number` and `cos(z).inverse()` for a `Complex` argument.
- `BigNumber` arguments use `new BigNumber(1).divide(a.cos())`; `Fraction` is read as its numeric value.
- A `Unit` argument is treated as an angle unit and converted to radians first.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `sec` element-wise.

## Examples

### Basic Examples

```ts
sec(0); // => 1
sec(Math.PI / 3); // => 2
```

### Properties and Relations

```ts
1 / cos(0.5) === sec(0.5); // => true
```

### Possible Issues

```ts
sec(Math.PI / 2); // => 16331239353195370
```

## See Also

[`cos`](cos.md), [`csc`](csc.md), [`cot`](cot.md), and the degree-based variant [`secd`](secd.md).
