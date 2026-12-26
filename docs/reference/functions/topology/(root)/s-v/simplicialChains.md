# simplicialChains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialChains(complex: SimplicialComplex, relative?: SimplicialComplex): FiniteChains
```

**See Also:** [`chainCohomology`](../a-r/chainCohomology.md) · [`chainHomology`](../a-r/chainHomology.md) · [`simplicialHomology`](simplicialHomology.md) · [`validateChains`](validateChains.md)
<!-- END GENERATED -->

Return oriented boundary maps in ascending degree. To compute relative chains, supply the subcomplex to quotient out.

## Examples

### Basic Examples

```ts
simplicialChains(sphereComplex(1)).map((d) => d.columns); // => [3,3]
```
