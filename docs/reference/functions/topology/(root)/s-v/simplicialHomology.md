# simplicialHomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialHomology(complex: SimplicialComplex, coefficients?: Coefficients, relative?: SimplicialComplex): AbelianInvariants[]
```

**See Also:** [`chainCohomology`](../a-r/chainCohomology.md) · [`chainHomology`](../a-r/chainHomology.md) · [`simplicialChains`](simplicialChains.md) · [`validateChains`](validateChains.md)
<!-- END GENERATED -->

Compute unreduced homology from oriented faces. The Klein bottle has a torsion class of order two.

## Examples

### Basic Examples

```ts
simplicialHomology(squareSurface('klein'))[1].torsion; // => [2n]
```
