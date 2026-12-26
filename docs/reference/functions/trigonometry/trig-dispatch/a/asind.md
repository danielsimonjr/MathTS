# asind

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
asind(x: number): number | Complex
asind(x: Complex): Complex
asind(x: Fraction): number | Complex
asind(x: NumberTypedArray): Float64Array
asind(x: number[]): (number | Complex)[]
asind(x: number[][]): (number | Complex)[][]
asind(x: readonly ElementwiseLeaf[]): unknown[]
asind(x: DenseMatrix): DenseMatrix | (number | Complex)[][]
asind(x: SparseMatrix): SparseMatrix | (number | Complex)[][]
asind(x: TrigMatrix): unknown
asind(x: unknown): unknown
```

**See Also:** [`acosd`](acosd.md) · [`acotd`](acotd.md) · [`acscd`](acscd.md) · [`asecd`](asecd.md) · [`atan2d`](atan2d.md) · [`atand`](atand.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Inverse sine in degrees (MATLAB `asind`).

## Details

- Real inputs in `[-1, 1]` return values in `[-90, 90]` with exact results at `0`, `±0.5`, and `±1`.
- Real inputs with `|x| > 1` promote to `Complex`.
- `Float64Array` inputs return `NaN` outside `[-1, 1]`.

## Examples

### Basic Examples

```ts
asind(0.5); // => 30
asind(1); // => 90
```

### Properties and Relations

```ts
asind(-0.5) === -asind(0.5); // => true
```

## See Also

[`acosd`](acosd.md), [`atand`](atand.md), and the radian-based [`asin`](asin.md).
