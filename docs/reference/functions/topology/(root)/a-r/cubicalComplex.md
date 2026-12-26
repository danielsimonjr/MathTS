# cubicalComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/cubical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/cubical.ts)

**Surfaces:** package root

**Usage**

```ts
cubicalComplex(occupied: readonly (readonly number[])[]): CubicalComplex
```

**See Also:** [`cubicalChains`](cubicalChains.md)
<!-- END GENERATED -->

Form a cubical complex from unit pixels or voxels.

## Details

Each input pair or triple gives the lower corner of a closed grid cell. Shared faces occur only once. The input and the resulting closure are each bounded by 16,384 cells.

## Examples

### Basic Examples

```ts
const grid = cubicalComplex([
  [0, 0],
  [1, 0],
]);
grid.levels.map((x) => x.length); // => [6,7,2]
```

### Properties and Relations

Two voxels sharing a square have eleven distinct two-dimensional faces.

```ts
cubicalComplex([
  [0, 0, 0],
  [1, 0, 0],
]).levels[2].length; // => 11
```
