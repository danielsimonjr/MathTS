# dowkerCode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/codes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/codes.ts)

**Surfaces:** package root

**Usage**

```ts
dowkerCode(diagram: PlanarDiagram): DowkerCode
```

**See Also:** [`diagramFromDowker`](diagramFromDowker.md) · [`diagramFromGauss`](diagramFromGauss.md) · [`gaussCode`](gaussCode.md)
<!-- END GENERATED -->

Pair odd and even visits in a knot traversal.

## Details

Record the signed even partner of each odd visit. The even visit is positive when passing over. The extended code retains the oriented crossing signs in odd-visit order.

## Examples

### Basic Examples

```ts
dowkerCode({ crossings: [[-1, -2, 2, 1]] }).even; // => [-2]
```

### Properties and Relations

The crossing-free unknot has no pairs.

```ts
dowkerCode({ crossings: [], circles: 1 }); // => { even: [], signs: [] }
```
