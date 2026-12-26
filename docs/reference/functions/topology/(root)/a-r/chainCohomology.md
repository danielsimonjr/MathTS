# chainCohomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
chainCohomology(chains: FiniteChains, coefficients?: Coefficients): AbelianInvariants[]
```

**See Also:** [`chainHomology`](chainHomology.md) · [`simplicialChains`](../s-v/simplicialChains.md) · [`simplicialHomology`](../s-v/simplicialHomology.md) · [`validateChains`](../s-v/validateChains.md)
<!-- END GENERATED -->

Dualize the boundary maps before computing homology. Integral torsion can move up by one degree.

## Details

The map in degree k is the transpose of the original boundary from degree k + 1. Results return in increasing degree order. With field coefficients only the vector-space dimensions remain.

## Examples

### Basic Examples

```ts
chainCohomology(simplicialChains(projectivePlaneComplex()))[2].torsion; // => [2n]
```
