# inducedCohomologyMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/induced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/induced.ts)

**Surfaces:** package root

**Usage**

```ts
inducedCohomologyMap(source: SimplicialComplex, target: SimplicialComplex, map: (vertex: number) => number, degree: number): InducedMap
```

**See Also:** [`inducedHomologyMap`](inducedHomologyMap.md)
<!-- END GENERATED -->

Pull integral cohomology back along a simplicial map.

## Details

The vertex map goes from source to target. The returned homomorphism goes from the cohomology of the target to that of the source. Its matrix acts on column vectors in Smith coordinates.

## Examples

### Basic Examples

```ts
const p = projectivePlaneComplex();
const h = inducedCohomologyMap(p, p, (x) => x, 2);
h.sourceOrders; // => [2n]
h.matrix; // => [[1n]]
```

### Properties and Relations

Reflection of a circle reverses the first cohomology generator.

```ts
const s = sphereComplex(1);
inducedCohomologyMap(s, s, (x) => 2 - x, 1).matrix; // => [[-1n]]
```
