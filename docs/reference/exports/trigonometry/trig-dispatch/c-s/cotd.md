# cotd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cotd(x: number): number
cotd(x: Complex): Complex
cotd(x: Fraction): number
cotd(x: NumberTypedArray): Float64Array
cotd(x: number[]): number[]
cotd(x: number[][]): number[][]
cotd(x: readonly ElementwiseLeaf[]): unknown[]
cotd(x: DenseMatrix): DenseMatrix
cotd(x: SparseMatrix): SparseMatrix
cotd(x: TrigMatrix): TrigMatrix
cotd(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](cosd.md)
<!-- END GENERATED -->

Cotangent of an angle in degrees (MATLAB `cotd`).

## Details

- Returns exact `0` at odd multiples of 90 degrees and exact `±1` at odd multiples of 45 degrees.
- Returns `Infinity` at `0 + 360k` and `-Infinity` at `180 + 360k`.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
cotd(45); // => 1
cotd(90); // => 0
```

### Possible Issues

```ts
cotd(0); // => Infinity
cotd(180); // => -Infinity
```

## See Also

[`tand`](../t/tand.md), [`cscd`](cscd.md), and the radian-based [`cot`](cot.md).
