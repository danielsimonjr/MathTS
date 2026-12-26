# chainHomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
chainHomology(chains: FiniteChains, coefficients?: Coefficients): AbelianInvariants[]
```

**See Also:** [`chainCohomology`](chainCohomology.md) · [`simplicialChains`](../s-v/simplicialChains.md) · [`simplicialHomology`](../s-v/simplicialHomology.md) · [`validateChains`](../s-v/validateChains.md)
<!-- END GENERATED -->

Compute the free rank and integral torsion in each degree. A prime argument selects field coefficients.

## Examples

### Basic Examples

```ts
chainHomology(simplicialChains(squareSurface('torus'))).map((h) => h.freeRank); // => [1,2,1]
```
