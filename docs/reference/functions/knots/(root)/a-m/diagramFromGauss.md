# diagramFromGauss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/codes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/codes.ts)

**Surfaces:** package root

**Usage**

```ts
diagramFromGauss(code: GaussCode): PlanarDiagram
```

**See Also:** [`diagramFromDowker`](diagramFromDowker.md) · [`dowkerCode`](dowkerCode.md) · [`gaussCode`](gaussCode.md)
<!-- END GENERATED -->

Recover an oriented diagram from a signed Gauss code.

## Details

For each crossing supply one positive over-visit and one negative under-visit. Specify its oriented sign separately to determine the clockwise ordering. The reconstruction checks planarity.

## Examples

### Basic Examples

```ts
diagramFromGauss({ components: [[1, -1]], signs: [1] }).crossings; // => [[-1, -2, 2, 1]]
```

### Properties and Relations

An empty path adds a separate circle.

```ts
diagramFromGauss({ components: [[1, -1], []], signs: [1] }).circles; // => 1
```
