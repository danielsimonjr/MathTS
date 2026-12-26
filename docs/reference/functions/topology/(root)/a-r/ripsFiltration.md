# ripsFiltration

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/persistence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/persistence.ts)

**Surfaces:** package root

**Usage**

```ts
ripsFiltration(points: readonly (readonly number[])[], dimension: number, diameter?: number): FilteredFace[]
```

**See Also:** [`persistenceBarcode`](persistenceBarcode.md)
<!-- END GENERATED -->

Assign Euclidean diameters to simplices on a finite point cloud. An optional cutoff excludes larger simplices.

## Details

The dimension argument caps simplex dimension. To observe deaths of classes in degree k, include simplices through degree k + 1. Points must share a finite coordinate dimension, and the output is limited to 2,048 simplices.

## Examples

### Basic Examples

```ts
ripsFiltration([[0], [1], [2]], 1, 1).length; // => 5
```
