# gaussCode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/codes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/codes.ts)

**Surfaces:** package root

**Usage**

```ts
gaussCode(diagram: PlanarDiagram): GaussCode
```

**See Also:** [`diagramFromDowker`](diagramFromDowker.md) · [`diagramFromGauss`](diagramFromGauss.md) · [`dowkerCode`](dowkerCode.md)
<!-- END GENERATED -->

Traverse oriented components and record their signed crossing visits.

## Details

Indices start at one. A positive visit goes over and a negative visit goes under. A separate array records the crossing signs. Starting points and component order follow the diagram traversal.

## Examples

### Basic Examples

```ts
gaussCode({ crossings: [[-1, -2, 2, 1]] }).components; // => [[1, -1]]
```

### Properties and Relations

Each isolated circle has an empty list of visits.

```ts
gaussCode({ crossings: [], circles: 2 }).components; // => [[], []]
```
