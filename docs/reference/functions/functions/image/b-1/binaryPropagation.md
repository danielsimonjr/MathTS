# binaryPropagation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryPropagation(input: NDImage, options: NDPropagationOptions = {}): NDImage
```

**See Also:** [`binaryClosing`](binaryClosing.md) · [`binaryDilation`](binaryDilation.md) · [`binaryErosion`](binaryErosion.md) · [`binaryFillHoles`](binaryFillHoles.md) · [`binaryHitOrMiss`](binaryHitOrMiss.md) · [`binaryOpening`](binaryOpening.md)
<!-- END GENERATED -->

Floods from seeds under a mask: dilates until the mask is stable (`scipy.ndimage.binary_propagation`).

## Details

- `binaryPropagation(input, options?)` dilates `input` repeatedly inside `mask` until nothing changes; the result is the mask region connected to the seeds.
- Options follow [`binaryDilation`](binaryDilation.md) with `iterations` forced to run to the stable state: `structure`, `mask` (required to bound the growth), `borderValue`, `origin`, and `axes`.

## Examples

### Basic Examples

One seed in a fully-true mask floods to the whole block.

```ts
binaryPropagation(
  [
    [0, 1, 0],
    [0, 0, 0],
    [0, 0, 0],
  ],
  {
    mask: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    borderValue: 0,
  }
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`binaryFillHoles`](binaryFillHoles.md) floods the background instead, and [`imreconstruct`](../i-4/imreconstruct.md) is the grey reconstruction.
