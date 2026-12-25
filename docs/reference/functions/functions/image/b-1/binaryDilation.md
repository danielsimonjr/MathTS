# binaryDilation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryDilation(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage
```

**See Also:** [`binaryClosing`](binaryClosing.md) · [`binaryErosion`](binaryErosion.md) · [`binaryFillHoles`](binaryFillHoles.md) · [`binaryHitOrMiss`](binaryHitOrMiss.md) · [`binaryOpening`](binaryOpening.md) · [`binaryPropagation`](binaryPropagation.md)
<!-- END GENERATED -->

Dilates a binary array (`scipy.ndimage.binary_dilation` parity).

## Details

- `binaryDilation(input, options?)` sets a pixel true when any active cell of the structure is true; dilation grows regions by `iterations` steps or to the stable state when `iterations < 1`.
- Options: `structure`, `iterations`, `mask`, `borderValue` (`0`/`1`, default `0`), `origin`, and `axes`; dilation does not shrink regardless of the border value.

## Examples

### Basic Examples

A single pixel grows to the plus of the structure.

```ts
binaryDilation(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  {
    structure: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
  }
); // => [[0,1,0],[1,1,1],[0,1,0]]
```

## See Also

[`binaryErosion`](binaryErosion.md) is the paired erosion, and [`imdilate`](../i-3/imdilate.md) is the grey MATLAB surface.
