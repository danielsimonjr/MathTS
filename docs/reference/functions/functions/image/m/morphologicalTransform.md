# morphologicalTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalTransform(image: Image2D, rule: MorphologicalRule, n: number = 1): Image2D
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Runs a 3x3 rule over every pixel (Wolfram `MorphologicalTransform`).

## Details

- `morphologicalTransform(image, rule, n?)` applies a rule `n` times (default `1`): the named rules `'bridge'`, `'clean'`, `'diagonal'`, `'endPoints'`, `'fill'`, `'majority'` and `'remove'`, or a callback `(neighborhood) => number | boolean`, or an explicit table (an array or `bigint` bit pattern).
- Pixels outside the image read 0; the image is normalized to 0/1.

## Examples

### Basic Examples

`'clean'` removes an isolated pixel.

```ts
morphologicalTransform(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  'clean'
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

`'fill'` sets a pixel whose four neighbours are all set.

```ts
morphologicalTransform(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  'fill',
  1
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`bwmorph`](../b-1/bwmorph.md) runs the MATLAB rule set, and [`binaryHitOrMiss`](../b-1/binaryHitOrMiss.md) is the two-pattern form.
