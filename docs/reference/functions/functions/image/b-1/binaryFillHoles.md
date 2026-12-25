# binaryFillHoles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryFillHoles(input: NDImage, options: NDBinaryOptions = {}): NDImage
```

**See Also:** [`binaryClosing`](binaryClosing.md) · [`binaryDilation`](binaryDilation.md) · [`binaryErosion`](binaryErosion.md) · [`binaryHitOrMiss`](binaryHitOrMiss.md) · [`binaryOpening`](binaryOpening.md) · [`binaryPropagation`](binaryPropagation.md)
<!-- END GENERATED -->

Fills the holes of a binary array (`scipy.ndimage.binary_fill_holes` parity).

## Details

- `binaryFillHoles(input, options?)` sets every zero element true when it is not connected to the array border through zero cells; the `structure` option selects the connectivity of that background walk.
- Options: `structure` (default the plus cross), `origin`, `axes`, and `borderValue`.

## Examples

### Basic Examples

The single interior pixel of a filled square is a hole and fills.

```ts
binaryFillHoles(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  {}
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`binaryPropagation`](binaryPropagation.md) is the flood from seeds, and [`imfill`](../i-4/imfill.md) is the MATLAB surface.
