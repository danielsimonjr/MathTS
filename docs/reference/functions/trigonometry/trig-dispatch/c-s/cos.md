# cos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_cos_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
cos(a: number): number
cos(a: Complex): Complex
cos(a: BigNumber): BigNumber
cos(a: Dual): Dual
cos(a: UnitInstance): number | Complex | BigNumber
cos(a: NumberTypedArray): Float64Array
cos(a: number[]): number[]
cos(a: number[][]): number[][]
cos(a: readonly ElementwiseLeaf[]): unknown[]
cos(a: DenseMatrix): DenseMatrix
cos(a: SparseMatrix): SparseMatrix
cos(a: Fraction): number
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Cosine of an angle in radians.

## Details

- `cos(x)` delegates to `Math.cos` for a `number` and to the complex cosine for a `Complex` argument.
- `BigNumber` and `Fraction` arguments return the cosine at the configured precision.
- A `Unit` argument is treated as an angle unit and converted to radians first.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `cos` element-wise and return the same shape.
- The shared collection signature may dispatch to a WASM kernel for large inputs.

## Examples

### Basic Examples

```ts
cos(0); // => 1
cos(Math.PI); // => -1
```

### Scope

```ts
cos([0, 1, 2]); // => [1, 0.5403023058681398, -0.4161468365471424]
```

### Properties and Relations

```ts
Math.cos(0.5) === cos(0.5); // => true
cos(-0.5) === cos(0.5); // => true
```

### Possible Issues

```ts
cos(Math.PI / 2); // => 6.123233995736766e-17
```

## See Also

[`sin`](sin.md), [`tan`](../t/tan.md), [`acos`](../a/acos.md) for the inverse, and the degree- and pi-scaled variants [`cosd`](cosd.md) and [`cospi`](cospi.md).
