# chainCohomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
chainCohomology(chains: FiniteChains, coefficients?: Coefficients): AbelianInvariants[]
```

**See Also:** [`chainHomology`](chainHomology.md) · [`simplicialChains`](../s-v/simplicialChains.md) · [`simplicialHomology`](../s-v/simplicialHomology.md) · [`validateChains`](../s-v/validateChains.md)
<!-- END GENERATED -->

Dualize the boundary maps before computing homology. Integral torsion can move up by one degree.

## Examples

### Basic Examples

```ts
chainCohomology(simplicialChains(projectivePlaneComplex()))[2].torsion; // => [2n]
```
