# cospi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cospi(x: number): number
cospi(x: Complex): Complex
cospi(x: Fraction): number
cospi(x: NumberTypedArray): Float64Array
cospi(x: number[]): number[]
cospi(x: number[][]): number[][]
cospi(x: readonly ElementwiseLeaf[]): unknown[]
cospi(x: DenseMatrix): DenseMatrix
cospi(x: SparseMatrix): SparseMatrix
cospi(x: TrigMatrix): TrigMatrix
cospi(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](cosd.md)
<!-- END GENERATED -->

`cos(pi * x)` computed accurately near half-integers (MATLAB `cospi`).

## Details

- Uses an exact reduction kernel, giving exact `0` at every half-integer and exact `±1` at every integer.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
cospi(0); // => 1
cospi(1); // => -1
```

### Properties and Relations

```ts
cospi(0.5); // => 0
cospi(2); // => 1
```

## See Also

[`sinpi`](sinpi.md), [`cosd`](cosd.md), and the radian-based [`cos`](cos.md).
