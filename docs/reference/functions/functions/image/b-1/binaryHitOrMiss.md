# binaryHitOrMiss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/nd-binary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/nd-binary.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryHitOrMiss(input: NDImage, structure1?: NDImage, structure2?: NDImage, options: NDHitOrMissOptions = {}): NDImage
```

**See Also:** [`binaryClosing`](binaryClosing.md) · [`binaryDilation`](binaryDilation.md) · [`binaryErosion`](binaryErosion.md) · [`binaryFillHoles`](binaryFillHoles.md) · [`binaryOpening`](binaryOpening.md) · [`binaryPropagation`](binaryPropagation.md)
<!-- END GENERATED -->

Hit-or-miss over two structure elements (`scipy.ndimage.binary_hit_or_miss` parity).

## Details

- `binaryHitOrMiss(input, structure1?, structure2?, options?)` keeps pixels whose neighborhood is true everywhere `structure1` is active on the input AND everywhere `structure2` is active on the input's complement; a missing second element means an all-zero background pattern.
- Options: `origin1`/`origin2`, and `axes` (the structures span the selected axes); border cells read `borderValue` (default `0`).

## Examples

### Basic Examples

Every pixel matches the single-cell hit.

```ts
binaryHitOrMiss(
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  [[1]]
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

A background pattern with an active cell removes every pixel.

```ts
binaryHitOrMiss(
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  [[1]],
  [[0, 1, 0]]
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

## See Also

[`bwhitmiss`](bwhitmiss.md) takes the `-1`/`0`/`1` interval form, and [`hitMissTransform`](../h/hitMissTransform.md) is the Wolfram surface.
