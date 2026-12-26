# inducedHomologyMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/induced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/induced.ts)

**Surfaces:** package root

**Usage**

```ts
inducedHomologyMap(source: SimplicialComplex, target: SimplicialComplex, map: (vertex: number) => number, degree: number): InducedMap
```

**See Also:** [`inducedCohomologyMap`](inducedCohomologyMap.md)
<!-- END GENERATED -->

Push integral homology forward along a simplicial map.

## Details

Supply source, target, a function on vertex labels and a degree. The matrix acts on column vectors in Smith coordinates. Zero orders denote free generators. Positive orders denote finite cyclic factors.

## Examples

### Basic Examples

```ts
const s = sphereComplex(1);
inducedHomologyMap(s, s, (x) => 2 - x, 1).matrix; // => [[-1n]]
```

### Properties and Relations

A constant map kills the first homology of the circle.

```ts
const s = sphereComplex(1);
inducedHomologyMap(s, s, () => 0, 1).matrix; // => [[0n]]
```
