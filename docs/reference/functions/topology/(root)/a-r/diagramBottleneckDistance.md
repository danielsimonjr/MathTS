# diagramBottleneckDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/distances.ts)

**Surfaces:** package root

**Usage**

```ts
diagramBottleneckDistance(a: Diagram, b: Diagram): number
```

**See Also:** [`diagramWassersteinDistance`](diagramWassersteinDistance.md)
<!-- END GENERATED -->

Find the minimum possible largest matching cost between two persistence diagrams.

## Details

The maximum norm measures distances between bars of the same degree. A finite bar can match the diagonal at half its lifetime. Supply at most 128 bars combined.

## Examples

### Basic Examples

```ts
const a = [{ dimension: 0, birth: 1, death: 5 }];
diagramBottleneckDistance(a, []); // => 2
```

### Properties and Relations

A class with infinite death must match another essential class in the same degree.

```ts
const a = [{ dimension: 0, birth: 1, death: Infinity }];
diagramBottleneckDistance(a, []); // => Infinity
```
