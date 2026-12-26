# lensSpacesHomeomorphic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/manifolds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/manifolds.ts)

**Surfaces:** package root

**Usage**

```ts
lensSpacesHomeomorphic(p: number, q: number, qPrime: number, oriented?: boolean): boolean
```

**See Also:** [`lensSpaceHomology`](lensSpaceHomology.md) · [`lensSpaceTriangulation`](lensSpaceTriangulation.md) · [`pairedTriangulation`](pairedTriangulation.md) · [`poincareSphere`](poincareSphere.md)
<!-- END GENERATED -->

Decide whether two lens spaces with the same first parameter are homeomorphic.

## Details

The oriented test allows q and its modular inverse. The default unoriented test also allows their negatives. All parameters must be safe integers with p nonnegative and each pair coprime.

## Examples

### Basic Examples

```ts
lensSpacesHomeomorphic(7, 2, 3); // => true
lensSpacesHomeomorphic(7, 2, 3, true); // => false
```

### Properties and Relations

Equal first homology alone does not classify lens spaces.

```ts
lensSpacesHomeomorphic(7, 1, 2); // => false
```
