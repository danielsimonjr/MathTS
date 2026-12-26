# smooth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
smooth(first: SplineVectorInput, second?: SplineVectorInput | number | SmoothMethod, third?: number | SmoothMethod, fourth?: SmoothMethod | number, fifth?: number): number[]
```

**See Also:** [`EstimatedBackground`](../e/EstimatedBackground.md) · [`datastats`](../d/datastats.md) · [`franke`](../f-2/franke.md)
<!-- END GENERATED -->

Smooth a data series against a penalty (Mathcad `smooth`).

## Details

- `smooth(vx, vy, opts?)` runs the smoothing spline of the module over the samples, returning the smoothed values at the same sites; the smoothing weight picks the residual-to-roughness trade.
- The penalty penalizes the second difference, so straight runs stay and sharp spikes shrink.

## Examples

### Basic Examples

One spike in a flat series shrinks:

```ts
smooth([1, 2, 3, 4], [1, 1, 5, 1]); // => [1, 2.3333333333333335, 2.3333333333333335, 1]
```

## See Also

[`pspline`](../p/pspline.md) builds the continuous spline, and [`EstimatedBackground`](../e/EstimatedBackground.md) strips peaks by design.
