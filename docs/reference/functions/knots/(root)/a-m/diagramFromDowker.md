# diagramFromDowker

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/codes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/codes.ts)

**Surfaces:** package root

**Usage**

```ts
diagramFromDowker(code: DowkerCode): PlanarDiagram
```

**See Also:** [`diagramFromGauss`](diagramFromGauss.md) · [`dowkerCode`](dowkerCode.md) · [`gaussCode`](gaussCode.md)
<!-- END GENERATED -->

Reconstruct a knot from an extended Dowker–Thistlethwaite code.

## Details

Supply each even visit exactly once, positive when over and negative when under. Supply crossing signs separately in odd-visit order. Reconstruction checks the embedding on the sphere.

## Examples

### Basic Examples

```ts
diagramFromDowker({ even: [-4, -6, -2], signs: [1, 1, 1] }).crossings.length; // => 3
```

### Properties and Relations

An empty code represents one unknot.

```ts
diagramFromDowker({ even: [], signs: [] }).circles; // => 1
```
