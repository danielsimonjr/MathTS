# chainHomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
chainHomology(chains: FiniteChains, coefficients?: Coefficients): AbelianInvariants[]
```

**See Also:** [`chainCohomology`](chainCohomology.md) · [`simplicialChains`](../s-v/simplicialChains.md) · [`simplicialHomology`](../s-v/simplicialHomology.md) · [`validateChains`](../s-v/validateChains.md)
<!-- END GENERATED -->

Compute the free rank and integral torsion in each degree. A prime argument selects field coefficients.

## Details

Entry k describes the kernel of boundary k modulo the image of boundary k + 1. The default coefficients are integers. Over a prime field a Smith factor divisible by the characteristic drops the rank of the corresponding boundary by one.

## Examples

### Basic Examples

```ts
chainHomology(simplicialChains(squareSurface('torus'))).map((h) => h.freeRank); // => [1,2,1]
```
