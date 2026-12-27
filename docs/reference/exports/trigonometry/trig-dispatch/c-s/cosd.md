# cosd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cosd(x: number): number
cosd(x: Complex): Complex
cosd(x: Fraction): number
cosd(x: NumberTypedArray): Float64Array
cosd(x: number[]): number[]
cosd(x: number[][]): number[][]
cosd(x: readonly ElementwiseLeaf[]): unknown[]
cosd(x: DenseMatrix): DenseMatrix
cosd(x: SparseMatrix): SparseMatrix
cosd(x: TrigMatrix): TrigMatrix
cosd(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cospi`](cospi.md)
<!-- END GENERATED -->

Cosine of an angle in degrees (MATLAB `cosd`).

## Details

- Reduces the argument modulo 360 degrees in exact floating-point arithmetic.
- Returns exact `0` at odd multiples of 90 degrees and exact `±1` at multiples of 180 degrees.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
cosd(0); // => 1
cosd(60); // => 0.5
```

### Properties and Relations

```ts
cosd(90); // => 0
cosd(-60) === cosd(60); // => true
```

## See Also

[`sind`](sind.md), [`tand`](../t/tand.md), and the radian-based [`cos`](cos.md).
