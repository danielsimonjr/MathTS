# riceDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/rice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/rice.ts)

**Surfaces:** functions export

**Usage**

```ts
riceDist(nu: f64, sigma?: f64): Distribution
```

<!-- END GENERATED -->

Rice (Rician) distribution: the length of a 2-D normal vector.

## Details

- The noncentrality `nu` must be a finite non-negative number and the scale `sigma` positive.
- Each axis is normal with standard deviation `sigma`; the mean is at distance `nu` from the origin.
- `riceDist(0, sigma)` is the Rayleigh law.

## Examples

### Basic Examples

```ts
riceDist(0, 1).mean; // => 1.2533141373155001
riceDist(0, 1).variance; // => 0.4292036732051034
```

## See Also

[`rayleighDist`](../r/rayleighDist.md), [`nakagamiDist`](../n-o/nakagamiDist.md), [`hoytDist`](../h-j/hoytDist.md), and [`beckmannDist`](../a-b/beckmannDist.md).
