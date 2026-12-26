# simplicialChains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialChains(complex: SimplicialComplex, relative?: SimplicialComplex): FiniteChains
```

**See Also:** [`chainCohomology`](../a-r/chainCohomology.md) · [`chainHomology`](../a-r/chainHomology.md) · [`simplicialHomology`](simplicialHomology.md) · [`validateChains`](validateChains.md)
<!-- END GENERATED -->

Return oriented boundary maps in ascending degree. To compute relative chains, supply the subcomplex to quotient out.

## Details

A column in degree k is the signed boundary of a k-simplex in the row basis of degree k − 1. Relative chains omit the subcomplex in both bases. The explicit matrices retain the original basis and accept at most 128 generators per degree.

## Examples

### Basic Examples

```ts
simplicialChains(sphereComplex(1)).map((d) => d.columns); // => [3,3]
```
