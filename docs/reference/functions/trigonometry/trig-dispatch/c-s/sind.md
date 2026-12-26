# sind

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sind(x: number): number
sind(x: Complex): Complex
sind(x: Fraction): number
sind(x: NumberTypedArray): Float64Array
sind(x: number[]): number[]
sind(x: number[][]): number[][]
sind(x: readonly ElementwiseLeaf[]): unknown[]
sind(x: DenseMatrix): DenseMatrix
sind(x: SparseMatrix): SparseMatrix
sind(x: TrigMatrix): TrigMatrix
sind(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](cosd.md)
<!-- END GENERATED -->

Sine of an angle in degrees (MATLAB `sind`).

## Details

- Reduces the argument modulo 360 degrees in exact floating-point arithmetic before converting to radians.
- Returns exact values at all multiples of 30, 45, 90, 180, 270, and 360 degrees.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
sind(30); // => 0.5
sind(90); // => 1
```

### Properties and Relations

```ts
sind(-30) === -sind(30); // => true
sind(180); // => 0
```

### Possible Issues

```ts
sind(Infinity); // => NaN
```

## See Also

[`cosd`](cosd.md), [`tand`](../t/tand.md), and the radian-based [`sin`](sin.md).
