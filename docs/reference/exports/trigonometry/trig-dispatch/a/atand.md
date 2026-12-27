# atand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
atand(x: number): number
atand(x: Complex): Complex
atand(x: Fraction): number
atand(x: NumberTypedArray): Float64Array
atand(x: number[]): number[]
atand(x: number[][]): number[][]
atand(x: readonly ElementwiseLeaf[]): unknown[]
atand(x: DenseMatrix): DenseMatrix
atand(x: SparseMatrix): SparseMatrix
atand(x: TrigMatrix): TrigMatrix
atand(x: unknown): unknown
```

**See Also:** [`acosd`](acosd.md) · [`acotd`](acotd.md) · [`acscd`](acscd.md) · [`asecd`](asecd.md) · [`asind`](asind.md) · [`atan2d`](atan2d.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Inverse tangent in degrees (MATLAB `atand`).

## Details

- Real inputs return values in `[-90, 90]` with exact results at `0`, `±1`, and `±Infinity`.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
atand(1); // => 45
atand(0); // => 0
```

### Possible Issues

```ts
atand(Infinity); // => 90
atand(-Infinity); // => -90
```

## See Also

[`asind`](asind.md), [`atan2d`](atan2d.md), and the radian-based [`atan`](atan.md).
