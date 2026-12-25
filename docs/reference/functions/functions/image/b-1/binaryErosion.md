# binaryErosion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryErosion(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage
```

**See Also:** [`binaryClosing`](binaryClosing.md) · [`binaryDilation`](binaryDilation.md) · [`binaryFillHoles`](binaryFillHoles.md) · [`binaryHitOrMiss`](binaryHitOrMiss.md) · [`binaryOpening`](binaryOpening.md) · [`binaryPropagation`](binaryPropagation.md)
<!-- END GENERATED -->

Erodes a binary array (`scipy.ndimage.binary_erosion` parity).

## Details

- `binaryErosion(input, options?)` sets a pixel true when every active cell of the structure is true; `iterations < 1` runs to the stable state, and a `mask` limits where pixels may change.
- Options: `structure` (default: the connectivity cross over the selected axes), `iterations`, `mask`, `borderValue` (`0`/`1`, default `0`), `origin`, and `axes`.

## Examples

### Basic Examples

A plus erodes to its centre under a plus structure.

```ts
binaryErosion(
  [
    [0, 1, 0],
    [1, 1, 1],
    [0, 1, 0],
  ],
  {
    structure: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
  }
); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`binaryDilation`](binaryDilation.md) is the paired dilation, and [`imerode`](../i-3/imerode.md) is the grey MATLAB surface.
