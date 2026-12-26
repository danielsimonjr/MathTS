# alphaFiltration

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/alpha.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/alpha.ts)

**Surfaces:** package root

**Usage**

```ts
alphaFiltration(points: readonly (readonly number[])[]): FilteredFace[]
```

<!-- END GENERATED -->

Build a planar alpha filtration with squared radius values.

## Details

Supply up to 256 distinct finite coordinate pairs. The Delaunay triangles enter at their squared circumradii. An edge with a point inside its open diameter disk enters with the earliest incident triangle. Binary64 geometry can be sensitive to near-degeneracy.

## Examples

### Basic Examples

```ts
alphaFiltration([
  [0, 0],
  [2, 0],
]).map((x) => x.value); // => [0,0,1]
```

### Properties and Relations

The square has a one-dimensional class between the squared side and diagonal half-lengths.

```ts
const f = alphaFiltration([
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]);
const hole = persistenceBarcode(f, 3).find((x) => x.dimension === 1);
hole.birth; // => 0.25
hole.death; // => 0.5
```

## See Also

[`ripsFiltration`](ripsFiltration.md) · [`persistenceBarcode`](persistenceBarcode.md)
