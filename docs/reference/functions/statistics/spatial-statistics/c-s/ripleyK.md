# ripleyK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-statistics/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-statistics/point-processes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ripleyK(points: readonly (readonly f64[])[], radii: readonly f64[], bounds: SpatialBounds, opts?: RipleyKOptions): RipleyKResult
```

**See Also:** [`pointDensity`](pointDensity.md) · [`spatialRandomnessTest`](spatialRandomnessTest.md)
<!-- END GENERATED -->

Estimates Ripley's K function and the centered Besag L function of a point pattern.

## Details

- `ripleyK(points, radii, bounds, options)` returns `{ radii, k, l, csr, volume, intensity }`; `csr` is the theoretical Complete Spatial Randomness value `K_CSR(r)`.
- `correction` is 'translation' (default), 'isotropic', 'border' or 'none'; 'isotropic' is 2-D only. At least 2 points are needed and every radius must be non-negative and finite.

## Examples

### Basic Examples

```ts
const r = ripleyK(
  [
    [0, 0],
    [1, 0],
    [2, 2],
  ],
  [0.5, 2],
  [
    [0, 2],
    [0, 2],
  ]
);
r.k; // => [0, 2.6666666666666665]
r.l; // => [-0.5, -1.0786822680764387]
r.csr; // => [0.7853981633974483, 12.566370614359172]
r.intensity; // => 0.75
```

## See Also

[`PointStatisticFunction`](PointStatisticFunction.md) evaluates the same statistics through one callable; [`spatialRandomnessTest`](spatialRandomnessTest.md) tests the pattern against the randomness null.
