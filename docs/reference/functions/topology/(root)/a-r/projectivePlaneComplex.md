# projectivePlaneComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
projectivePlaneComplex(): SimplicialComplex
```

**See Also:** [`classifySurface`](classifySurface.md) · [`fundamentalPresentation`](fundamentalPresentation.md) · [`squareSurface`](../s-v/squareSurface.md)
<!-- END GENERATED -->

Construct a six-vertex triangulation of the real projective plane.

## Details

The ten triangles use labels 1 through 6. Each edge meets two triangles. The resulting closed surface has Euler characteristic one, and its first integral homology is cyclic of order two.

## Examples

### Basic Examples

```ts
projectivePlaneComplex().levels.map((level) => level.length); // => [6,15,10]
```

### Applications

Enumerate cosets of the trivial subgroup with [`toddCoxeter`](../../../algebra/%28root%29/q-t/toddCoxeter.md). The index is
the order of the fundamental group, which counts the sheets in the universal
cover of the projective plane.

```ts
const group = fundamentalPresentation(projectivePlaneComplex());
toddCoxeter(group).index; // => 2
```
