# createAtan2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/atan2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/atan2.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAtan2(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `atan2` typed function.

## Details

- `createAtan2(scope)` builds the four-quadrant inverse tangent `atan2(y, x)`.
- Its dependencies are `typed`, `matrix`, `BigNumber`, and `DenseMatrix`.
- Number, `BigNumber`, array, and matrix inputs are supported; matrices map element-wise.

## Examples

### Basic Examples

```ts
const atan2 = createAtan2({ typed, matrix, BigNumber, DenseMatrix });
atan2(2, 2) / Math.PI; // => 0.25
```

### Scope

```ts
const atan2 = createAtan2({ typed, matrix, BigNumber, DenseMatrix });
atan2(1, -1) / Math.PI; // => 0.75
atan2(-1, -1) / Math.PI; // => -0.75
```

### Properties and Relations

```ts
const atan2 = createAtan2({ typed, matrix, BigNumber, DenseMatrix });
atan2(1, 0); // => 1.5707963267948966
```

## See Also

[`atan2`](../../trig-dispatch/a/atan2.md), [`createAtan`](createAtan.md), [`createTan`](createTan.md), and [`createAcos`](createAcos.md).
