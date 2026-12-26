# secd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
secd(x: number): number
secd(x: Complex): Complex
secd(x: Fraction): number
secd(x: NumberTypedArray): Float64Array
secd(x: number[]): number[]
secd(x: number[][]): number[][]
secd(x: readonly ElementwiseLeaf[]): unknown[]
secd(x: DenseMatrix): DenseMatrix
secd(x: SparseMatrix): SparseMatrix
secd(x: TrigMatrix): TrigMatrix
secd(x: unknown): unknown
```

**See Also:** [`acosd`](../a/acosd.md) · [`acotd`](../a/acotd.md) · [`acscd`](../a/acscd.md) · [`asecd`](../a/asecd.md) · [`asind`](../a/asind.md) · [`atan2d`](../a/atan2d.md) · [`atand`](../a/atand.md) · [`cosd`](cosd.md)
<!-- END GENERATED -->

Secant of an angle in degrees (MATLAB `secd`).

## Details

- Computed as `1 / cosd(x)`, returning exact `2` at 60 degrees, `Infinity` at 90 and 270 degrees, and `-1` at 180 degrees.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
secd(0); // => 1
secd(60); // => 2
```

### Possible Issues

```ts
secd(90); // => Infinity
```

## See Also

[`cosd`](cosd.md), [`cscd`](cscd.md), and the radian-based [`sec`](sec.md).
