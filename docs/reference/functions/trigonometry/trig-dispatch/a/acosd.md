# acosd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acosd(x: number): number | Complex
acosd(x: Complex): Complex
acosd(x: Fraction): number | Complex
acosd(x: NumberTypedArray): Float64Array
acosd(x: number[]): (number | Complex)[]
acosd(x: number[][]): (number | Complex)[][]
acosd(x: readonly ElementwiseLeaf[]): unknown[]
acosd(x: DenseMatrix): DenseMatrix | (number | Complex)[][]
acosd(x: SparseMatrix): SparseMatrix | (number | Complex)[][]
acosd(x: TrigMatrix): unknown
acosd(x: unknown): unknown
```

**See Also:** [`acotd`](acotd.md) · [`acscd`](acscd.md) · [`asecd`](asecd.md) · [`asind`](asind.md) · [`atan2d`](atan2d.md) · [`atand`](atand.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Inverse cosine in degrees (MATLAB `acosd`).

## Details

- Real inputs in `[-1, 1]` return values in `[0, 180]` with exact results at `0`, `±0.5`, and `±1`.
- Real inputs with `|x| > 1` promote to `Complex`.
- `Float64Array` inputs return `NaN` outside `[-1, 1]`.

## Examples

### Basic Examples

```ts
acosd(0.5); // => 60
acosd(-1); // => 180
```

### Properties and Relations

```ts
acosd(1) === 0; // => true
```

## See Also

[`asind`](asind.md), [`atand`](atand.md), and the radian-based [`acos`](acos.md).
