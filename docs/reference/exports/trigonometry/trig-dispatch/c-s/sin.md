# sin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_sin_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
sin(a: number): number
sin(a: Complex): Complex
sin(a: BigNumber): BigNumber
sin(a: Dual): Dual
sin(a: UnitInstance): number | Complex | BigNumber
sin(a: NumberTypedArray): Float64Array
sin(a: number[]): number[]
sin(a: number[][]): number[][]
sin(a: readonly ElementwiseLeaf[]): unknown[]
sin(a: DenseMatrix): DenseMatrix
sin(a: SparseMatrix): SparseMatrix
sin(a: Fraction): number
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Sine of an angle in radians.

## Details

- `sin(x)` delegates to `Math.sin` for a `number` and to the complex sine for a `Complex` argument.
- `BigNumber` and `Fraction` arguments return the sine at the configured precision.
- A `Unit` argument is treated as an angle unit and converted to radians first.
- `Float64Array`, nested `Array`, and `Matrix` arguments apply `sin` element-wise and return the same shape.
- The shared collection signature may dispatch to a WASM kernel for large inputs.

## Examples

### Basic Examples

```ts
sin(0); // => 0
sin(Math.PI / 2); // => 1
```

### Scope

```ts
sin([0, 1, 2]); // => [0, 0.8414709848078965, 0.9092974268256817]
```

### Properties and Relations

```ts
Math.sin(0.5) === sin(0.5); // => true
sin(-0.5) === -sin(0.5); // => true
```

### Possible Issues

```ts
sin(Math.PI); // => 1.2246467991473532e-16
```

## See Also

[`cos`](cos.md), [`tan`](../t/tan.md), [`asin`](../a/asin.md) for the inverse, and the degree- and pi-scaled variants [`sind`](sind.md) and [`sinpi`](sinpi.md).
