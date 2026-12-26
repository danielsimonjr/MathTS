# asecd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
asecd(x: number): number | Complex
asecd(x: Complex): Complex
asecd(x: Fraction): number | Complex
asecd(x: NumberTypedArray): Float64Array
asecd(x: number[]): (number | Complex)[]
asecd(x: number[][]): (number | Complex)[][]
asecd(x: readonly ElementwiseLeaf[]): unknown[]
asecd(x: DenseMatrix): DenseMatrix | (number | Complex)[][]
asecd(x: SparseMatrix): SparseMatrix | (number | Complex)[][]
asecd(x: TrigMatrix): unknown
asecd(x: unknown): unknown
```

**See Also:** [`acosd`](acosd.md) · [`acotd`](acotd.md) · [`acscd`](acscd.md) · [`asind`](asind.md) · [`atan2d`](atan2d.md) · [`atand`](atand.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Inverse secant in degrees (MATLAB `asecd`).

## Details

- Real inputs with `|x| >= 1` return values in `[0, 180]` with exact results at `±1`, `±2`, and `±Infinity`.
- Real inputs with `|x| < 1` promote to `Complex`.
- `Float64Array` inputs return `NaN` for `|x| < 1`.

## Examples

### Basic Examples

```ts
asecd(2); // => 60
asecd(1); // => 0
```

### Possible Issues

```ts
asecd(Infinity); // => 90
```

## See Also

[`acscd`](acscd.md), [`acotd`](acotd.md), and the radian-based [`asec`](asec.md).
