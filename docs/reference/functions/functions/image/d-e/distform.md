# distform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
distform(M: Image2D, foreground: number = 1): number[][]
```

**See Also:** [`concomp`](../c/concomp.md) · [`momentInvariant`](../m/momentInvariant.md) · [`regGrow`](../r/regGrow.md) · [`shapeFeatures`](../s-v/shapeFeatures.md)
<!-- END GENERATED -->

Euclidean distance to the nearest foreground pixel (Mathcad `distform`).

## Details

- `distform(M, foreground?)` computes, at every pixel NOT equal to `foreground`, the exact Euclidean distance to the closest pixel equal to it; foreground pixels read 0.
- If the image holds no `foreground` pixel the result is `-Infinity` everywhere.

## Examples

### Basic Examples

Distance up to the `1` pixel.

```ts
distform([[0, 0, 1, 0, 0]], 1); // => [[2,1,0,1,2]]
```

## See Also

[`distanceTransformEdt`](../d-e/distanceTransformEdt.md) is the SciPy surface.
