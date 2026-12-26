# ripsFiltration

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/persistence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/persistence.ts)

**Surfaces:** package root

**Usage**

```ts
ripsFiltration(points: readonly (readonly number[])[], dimension: number, diameter?: number): FilteredFace[]
```

**See Also:** [`persistenceBarcode`](persistenceBarcode.md)
<!-- END GENERATED -->

Assign Euclidean diameters to simplices on a finite point cloud. An optional cutoff excludes larger simplices.

## Examples

### Basic Examples

```ts
ripsFiltration([[0], [1], [2]], 1, 1).length; // => 5
```
