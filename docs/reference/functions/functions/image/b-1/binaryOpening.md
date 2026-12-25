# binaryOpening

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryOpening(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage
```

**See Also:** [`binaryClosing`](binaryClosing.md) · [`binaryDilation`](binaryDilation.md) · [`binaryErosion`](binaryErosion.md) · [`binaryFillHoles`](binaryFillHoles.md) · [`binaryHitOrMiss`](binaryHitOrMiss.md) · [`binaryPropagation`](binaryPropagation.md)
<!-- END GENERATED -->

Binary opening: erosion then dilation (`scipy.ndimage.binary_opening` parity).

## Details

- `binaryOpening(input, options?)` removes foreground features thinner than the structure; the opening never adds pixels.
- Options follow [`binaryErosion`](binaryErosion.md) and [`binaryDilation`](binaryDilation.md): `structure`, `iterations`, `mask`, `borderValue`, `origin`, and `axes`.

## Examples

### Basic Examples

A single isolated pixel is removed.

```ts
binaryOpening(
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
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

## See Also

[`binaryClosing`](binaryClosing.md) is the dual.
