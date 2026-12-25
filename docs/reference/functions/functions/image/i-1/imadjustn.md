# imadjustn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/contrast.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/contrast.ts)

**Surfaces:** functions export

**Usage**

```ts
imadjustn(volume: NDImage, lowHighIn?: readonly [number, number], lowHighOut: readonly [number, number] = [0, 1], gamma: number = 1): NDImage
```

**See Also:** [`decorrstretch`](../d-e/decorrstretch.md) · [`imadjust`](imadjust.md) · [`imflatfield`](../i-4/imflatfield.md) · [`imsharpen`](../i-5/imsharpen.md) · [`stretchlim`](../s-v/stretchlim.md)
<!-- END GENERATED -->

Contrast-adjusts intensities of an N-D (volumetric) grayscale image (MATLAB `imadjustn`).

## Details

- `imadjustn(volume, lowHighIn?, lowHighOut?, gamma?)` applies the same clamp-and-gamma remapping as [`imadjust`](imadjust.md) to every element of an N-D array, keeping the input's shape.
- `lowHighIn` defaults to the 1%/99% limits of the volume's own 256-bin histogram; `lowHighOut` defaults to `[0, 1]`; `gamma` must be positive.
- No per-channel form exists here: volumetric input is treated as one stack of scalars. `lowIn >= highIn` and an empty volume throw.

## Examples

### Basic Examples

```ts
imadjustn(
  [
    [
      [0, 0.5],
      [1, 0.25],
    ],
  ],
  [0.25, 0.75],
  [0, 1]
); // => [[[0,0.5],[1,0]]]
```

### Properties & Relations

Without explicit ranges the 1% tails of the volume itself set the limits.

```ts
imadjustn([
  [
    [0.05, 0.05],
    [0.5, 0.95],
  ],
]); // => [[[0,0],[0.5000000000000001,1]]]
```

## See Also

[`imadjust`](imadjust.md) handles 2-D and RGB, and [`stretchlim`](../s-v/stretchlim.md) returns the limits this function uses by default.
