# acscd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/degree-trig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/degree-trig.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acscd(x: number): number | Complex
acscd(x: Complex): Complex
acscd(x: Fraction): number | Complex
acscd(x: NumberTypedArray): Float64Array
acscd(x: number[]): (number | Complex)[]
acscd(x: number[][]): (number | Complex)[][]
acscd(x: readonly ElementwiseLeaf[]): unknown[]
acscd(x: DenseMatrix): DenseMatrix | (number | Complex)[][]
acscd(x: SparseMatrix): SparseMatrix | (number | Complex)[][]
acscd(x: TrigMatrix): unknown
acscd(x: unknown): unknown
```

**See Also:** [`acosd`](acosd.md) · [`acotd`](acotd.md) · [`asecd`](asecd.md) · [`asind`](asind.md) · [`atan2d`](atan2d.md) · [`atand`](atand.md) · [`cosd`](../c-s/cosd.md) · [`cospi`](../c-s/cospi.md)
<!-- END GENERATED -->

Inverse cosecant in degrees (MATLAB `acscd`).

## Details

- Real inputs with `|x| >= 1` return values in `[-90, 90]` with exact results at `±1`, `±2`, and `±Infinity`.
- Real inputs with `|x| < 1` promote to `Complex`.
- `Float64Array` inputs return `NaN` for `|x| < 1`.

## Examples

### Basic Examples

```ts
acscd(2); // => 30
acscd(1); // => 90
```

### Possible Issues

```ts
acscd(Infinity); // => 0
```

## See Also

[`asecd`](asecd.md), [`acotd`](acotd.md), and the radian-based [`acsc`](acsc.md).
