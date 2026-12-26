# sinpi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sinpi(x: number): number
sinpi(x: Complex): Complex
sinpi(x: Fraction): number
sinpi(x: NumberTypedArray): Float64Array
sinpi(x: number[]): number[]
sinpi(x: number[][]): number[][]
sinpi(x: readonly ElementwiseLeaf[]): unknown[]
sinpi(x: DenseMatrix): DenseMatrix
sinpi(x: SparseMatrix): SparseMatrix
sinpi(x: TrigMatrix): TrigMatrix
sinpi(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](cosd.md)
<!-- END GENERATED -->

`sin(pi * x)` computed accurately near integers (MATLAB `sinpi`).

## Details

- Uses an exact reduction kernel, giving exact `0` at every integer (and `-0` at `-0`) and exact `±1` at every half-integer.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
sinpi(1); // => 0
sinpi(0.5); // => 1
```

### Properties and Relations

```ts
sinpi(0.5) === Math.sin(Math.PI * 0.5); // => true
```

### Possible Issues

```ts
sinpi(0.25); // => 0.7071067811865475
```

## See Also

[`cospi`](cospi.md), [`sind`](sind.md), and the radian-based [`sin`](sin.md).
