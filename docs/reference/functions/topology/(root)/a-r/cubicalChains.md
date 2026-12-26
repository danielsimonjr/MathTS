# cubicalChains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/cubical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/cubical.ts)

**Surfaces:** package root

**Usage**

```ts
cubicalChains(complex: CubicalComplex): FiniteChains
```

**See Also:** [`cubicalComplex`](cubicalComplex.md)
<!-- END GENERATED -->

Compute integral cellular boundaries of a cubical complex.

## Details

Cells are oriented using increasing coordinate axes. Rows index lower-dimensional faces. Each degree is limited to 128 cells.

## Examples

### Basic Examples

```ts
const grid = cubicalComplex([[0, 0]]);
cubicalChains(grid).map((d) => d.columns); // => [4,4,1]
```

### Properties and Relations

Closed pixels that touch at a corner lie in the same connected component.

```ts
const grid = cubicalComplex([
  [0, 0],
  [1, 1],
]);
chainHomology(cubicalChains(grid))[0].freeRank; // => 1
```
