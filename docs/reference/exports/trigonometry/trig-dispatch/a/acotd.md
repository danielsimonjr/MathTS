# acotd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acotd(x: number): number
acotd(x: Complex): Complex
acotd(x: Fraction): number
acotd(x: NumberTypedArray): Float64Array
acotd(x: number[]): number[]
acotd(x: number[][]): number[][]
acotd(x: readonly ElementwiseLeaf[]): unknown[]
acotd(x: DenseMatrix): DenseMatrix
acotd(x: SparseMatrix): SparseMatrix
acotd(x: TrigMatrix): TrigMatrix
acotd(x: unknown): unknown
```

**See Also:** [`acosd`](acosd.md) · [`acscd`](acscd.md) · [`asecd`](asecd.md) · [`asind`](asind.md) · [`atan2d`](atan2d.md) · [`atand`](atand.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Inverse cotangent in degrees (MATLAB `acotd`).

## Details

- Real inputs return values in `(-90, 90]` with `acotd(0) = 90`, `acotd(±1) = ±45`, and `acotd(±Infinity) = 0`.
- Accepts `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
acotd(1); // => 45
acotd(0); // => 90
```

### Possible Issues

```ts
acotd(Infinity); // => 0
```

## See Also

[`atand`](atand.md), [`acscd`](acscd.md), and the radian-based [`acot`](acot.md).
