# binaryClosing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryClosing(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage
```

**See Also:** [`binaryDilation`](binaryDilation.md) · [`binaryErosion`](binaryErosion.md) · [`binaryFillHoles`](binaryFillHoles.md) · [`binaryHitOrMiss`](binaryHitOrMiss.md) · [`binaryOpening`](binaryOpening.md) · [`binaryPropagation`](binaryPropagation.md)
<!-- END GENERATED -->

Binary closing: dilation then erosion (`scipy.ndimage.binary_closing` parity).

## Details

- `binaryClosing(input, options?)` removes background features thinner than the structure; with the default `borderValue: 0` the final erosion clears pixels next to the border, as in SciPy.
- Options follow [`binaryDilation`](binaryDilation.md)/[`binaryErosion`](binaryErosion.md): `structure`, `iterations`, `mask`, `borderValue`, `origin`, and `axes`.

## Examples

### Basic Examples

A one-pixel pit stays with the zero border clearing it back.

```ts
binaryClosing(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  {
    structure: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    mode: 'constant',
    cval: 0,
  }
); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`binaryOpening`](binaryOpening.md) is the dual.
