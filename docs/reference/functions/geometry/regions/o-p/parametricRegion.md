# parametricRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
parametricRegion(map: ((u: readonly number[]) => readonly number[]) | readonly ((u: readonly number[]) => number)[], domain: readonly (readonly [number, number])[]): ParametricRegionObject
```

**See Also:** [`octahedron`](octahedron.md) · [`parallelepiped`](parallelepiped.md) · [`parallelogram`](parallelogram.md) · [`prism`](prism.md) · [`pyramid`](pyramid.md) · [`rectangle`](../r-1/rectangle.md) · [`regionProduct`](../r-2/regionProduct.md)
<!-- END GENERATED -->

Image of a parameter box (Mathematica `ParametricRegion` parity).

## Details

- `parametricRegion(map, [[u, a, b], ...])` covers `map(U)`; lengths, areas and volumes integrate `sqrt(det(J^T J))` with Gauss–Legendre rules, refined until the value settles to `1e-11`.
- Membership means the pull-back point lies in the domain box (a doubly-reached point counts once).
- The result is a derived region specification with `map` and `domain` readable back.

## Examples

### Basic Examples

```ts
const pm = parametricRegion(
  (u) => [u[0], u[1], 0],
  [
    [0, 1],
    [0, 1],
  ]
);
pm.kind; // => "derived"
pm.measure(); // => 1
```

## See Also

[`regionProduct`](../r-2/regionProduct.md), [`tube`](../t-y/tube.md), and [`regionConvert`](../r-1/regionConvert.md).
