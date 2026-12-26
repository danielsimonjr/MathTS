# cscd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cscd(x: number): number
cscd(x: Complex): Complex
cscd(x: Fraction): number
cscd(x: NumberTypedArray): Float64Array
cscd(x: number[]): number[]
cscd(x: number[][]): number[][]
cscd(x: readonly ElementwiseLeaf[]): unknown[]
cscd(x: DenseMatrix): DenseMatrix
cscd(x: SparseMatrix): SparseMatrix
cscd(x: TrigMatrix): TrigMatrix
cscd(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](cosd.md)
<!-- END GENERATED -->

Cosecant of an angle in degrees (MATLAB `cscd`).

## Details

- Computed as `1 / sind(x)`, returning exact `2` at 30 degrees, `1` at 90 degrees, `Infinity` at 0 and 180 degrees, and `-1` at 270 degrees.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
cscd(30); // => 2
cscd(90); // => 1
```

### Possible Issues

```ts
cscd(0); // => Infinity
```

## See Also

[`sind`](sind.md), [`secd`](secd.md), and the radian-based [`csc`](csc.md).
