# vectorAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
vectorAngle(uInput: unknown, vInput: unknown): number
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Angle between two real or complex vectors.

## Details

- `vectorAngle(u, v)` returns the angle in `[0, pi]` radians.
- Real vectors use Kahan's stable `2 * atan2` formula; complex vectors use the Hermitian inner product.
- Zero-length vectors and `NaN` components return `NaN`; mismatched lengths throw `RangeError`.

## Examples

### Basic Examples

```ts
vectorAngle([1, 0], [0, 1]); // => 1.5707963267948966
vectorAngle([1, 0], [-1, 0]); // => 3.141592653589793
```

### Scope

```ts
vectorAngle([1, 0, 0], [1, 1e-10, 0]); // => 1e-10
```

### Properties and Relations

```ts
vectorAngle([1, 0], [1, 0]); // => 0
```

## See Also

[`planarAngle`](../p-s/planarAngle.md), [`angle`](../a-e/angle.md), and [`dot`](../../arith-dispatch/a-l/dot.md).
