# RandomPoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/random-point.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/random-point.ts)

**Surfaces:** functions export

**Usage**

```ts
RandomPoint(regionInput: RegionObject | Polyshape, count?: undefined, options?: RandomPointOptions): number[]
RandomPoint(regionInput: RegionObject | Polyshape, count: number, options?: RandomPointOptions): number[][]
```

**See Also:** [`RandomPointConfiguration`](RandomPointConfiguration.md)
<!-- END GENERATED -->

Uniformly sampled points in a region, from a strictly deterministic seed.

## Details

- `RandomPoint(region)` draws one point; with `count` it draws `count` independent uniform points. All randomness flows from `createSeededRng` (seed default `0`), never `Math.random()`, so the sequence is reproducible.
- Accepts a `RegionObject` or `Polyshape`; sampling uses each region's exact `sample` kernel (for example measure-weighted for a `MeshRegion`, Dirichlet for a `Simplex`, rejection over the bounding box for an `ImplicitRegion`).
- `options.seed` accepts a number, string seed, or an existing seeded RNG instance.

## Examples

### Basic Examples

```ts
RandomPoint(Disk(), 3, { seed: 7 }).length; // => 3
RandomPoint(Disk(), 1, { seed: 7 })[0].length; // => 2
```

### Scope

```ts
const rp = RandomPoint(Disk([0, 0], 2), 1, { seed: 3 });
Disk([0, 0], 2).contains(rp[0]); // => true
```

## See Also

[`RandomPointConfiguration`](RandomPointConfiguration.md), [`Simplex`](../s/Simplex.md), and [`ImplicitRegion`](../i-l/ImplicitRegion.md).
