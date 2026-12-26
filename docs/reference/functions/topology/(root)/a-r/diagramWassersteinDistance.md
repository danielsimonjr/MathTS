# diagramWassersteinDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/distances.ts)

**Surfaces:** package root

**Usage**

```ts
diagramWassersteinDistance(a: Diagram, b: Diagram, order?: number): number
```

**See Also:** [`diagramBottleneckDistance`](diagramBottleneckDistance.md)
<!-- END GENERATED -->

Compute the Wasserstein distance between persistence diagrams with maximum-norm pair costs.

## Details

The order ranges from one through sixteen and defaults to two. A Hungarian assignment minimizes the sum of powered costs over same-degree pairs and diagonal matches. Supply at most 128 bars combined.

## Examples

### Basic Examples

```ts
const a = [{ dimension: 1, birth: 0, death: 6 }];
diagramWassersteinDistance(a, []); // => 3
```

### Properties and Relations

At order one, the distance to the empty diagram is half the sum of all finite lifetimes when there are no essential bars.

```ts
const a = [
  { dimension: 0, birth: 0, death: 2 },
  { dimension: 1, birth: 1, death: 5 },
];
diagramWassersteinDistance(a, [], 1); // => 3
```
