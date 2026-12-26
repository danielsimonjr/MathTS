# simplicialHomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
simplicialHomology(complex: SimplicialComplex, coefficients?: Coefficients, relative?: SimplicialComplex): AbelianInvariants[]
```

**See Also:** [`chainCohomology`](../a-r/chainCohomology.md) · [`chainHomology`](../a-r/chainHomology.md) · [`simplicialChains`](simplicialChains.md) · [`validateChains`](validateChains.md)
<!-- END GENERATED -->

Compute unreduced homology from oriented faces. The Klein bottle has a torsion class of order two.

## Details

The default coefficients are integers. Supply `'Q'` for rational coefficients or a prime for a finite field. The optional third argument must be a subcomplex. The result includes a degree-zero entry for a nonempty complex.

## Examples

### Basic Examples

```ts
simplicialHomology(squareSurface('klein'))[1].torsion; // => [2n]
```

### Applications

A filled triangle is a disk. Taking homology relative to its boundary gives a generator in degree two.

```ts
const disk = simplicialComplex([[0, 1, 2]]);
const rim = skeleton(disk, 1);
simplicialHomology(disk)[2].freeRank; // => 0
simplicialHomology(disk, 'Z', rim)[2].freeRank; // => 1
```
