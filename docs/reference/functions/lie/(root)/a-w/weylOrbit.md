# weylOrbit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/roots.ts)

**Surfaces:** package root

**Usage**

```ts
weylOrbit(type: string, weight: Weight): number[][]
```

**See Also:** [`cartanData`](cartanData.md) · [`weylElement`](weylElement.md)
<!-- END GENERATED -->

List all distinct weights obtained under simple reflections.

## Details

Coordinates are integral Dynkin labels and may be negative. The first weight is the input. The search stops with an error if more than 50,000 weights occur.

## Examples

### Basic Examples

```ts
weylOrbit('A2', [1, 0]); // => [[1, 0], [-1, 1], [0, -1]]
```

### Properties and Relations

Each reflection fixes the zero weight.

```ts
weylOrbit('G2', [0, 0]); // => [[0, 0]]
```
