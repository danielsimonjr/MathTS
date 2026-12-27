# tand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tand(x: number): number
tand(x: Complex): Complex
tand(x: Fraction): number
tand(x: NumberTypedArray): Float64Array
tand(x: number[]): number[]
tand(x: number[][]): number[][]
tand(x: readonly ElementwiseLeaf[]): unknown[]
tand(x: DenseMatrix): DenseMatrix
tand(x: SparseMatrix): SparseMatrix
tand(x: TrigMatrix): TrigMatrix
tand(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](../c-s/cosd.md)
<!-- END GENERATED -->

Tangent of an angle in degrees (MATLAB `tand`).

## Details

- Returns exact `0` at multiples of 180 degrees and exact `±1` at odd multiples of 45 degrees.
- Returns `Infinity` at `90 + 360k` and `-Infinity` at `-90 + 360k`.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
tand(45); // => 1
tand(0); // => 0
```

### Possible Issues

```ts
tand(90); // => Infinity
tand(-90); // => -Infinity
```

## See Also

[`sind`](../c-s/sind.md), [`cosd`](../c-s/cosd.md), and the radian-based [`tan`](tan.md).
