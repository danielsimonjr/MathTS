# imadjust

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/contrast.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/contrast.ts)

**Surfaces:** functions export

**Usage**

```ts
imadjust(image: Image2D, lowHighIn?: readonly [number, number], lowHighOut?: readonly [number, number], gamma?: number): Image2D
imadjust(image: Image3D, lowHighIn?: readonly [number, number] | readonly [readonly number[], readonly number[]], lowHighOut?: readonly [number, number] | readonly [readonly number[], readonly number[]], gamma?: number | readonly number[]): Image3D
imadjust(image: Image2D | Image3D, lowHighIn?: readonly [number, number] | readonly [readonly number[], readonly number[]], lowHighOut: readonly [number, number] | readonly [readonly number[], readonly number[]] = [0, 1], gamma: number | readonl...
```

**See Also:** [`decorrstretch`](../d-e/decorrstretch.md) · [`imadjustn`](imadjustn.md) · [`imflatfield`](../i-4/imflatfield.md) · [`imsharpen`](../i-5/imsharpen.md) · [`stretchlim`](../s-v/stretchlim.md)
<!-- END GENERATED -->

Contrast-adjusts intensities by linear remapping with a gamma curve (MATLAB `imadjust`).

## Details

- `imadjust(image, lowHighIn?, lowHighOut?, gamma?)` maps `v` to `lowOut + (highOut - lowOut) * clamp((v - lowIn)/(highIn - lowIn), 0, 1)^gamma`.
- `lowHighIn` defaults to [`stretchlim`](../s-v/stretchlim.md) on the image; `lowHighOut` defaults to `[0, 1]`; `gamma` defaults to `1` (identity slope) and must be positive.
- An `H x W x 3` RGB image takes per-channel ranges `[[lows], [highs]]` and a per-channel gamma array.
- `NaN` pixels pass through as `NaN`; `lowHighIn` with `low >= high` throws.

## Examples

### Basic Examples

Map the input range `[0.25, 0.75]` onto `[0, 1]`.

```ts
imadjust([[0, 0.25, 0.5, 0.75, 1]], [0.25, 0.75], [0, 1]); // => [[0,0,0.5,1,1]]
```

### Options

Gamma compresses midtones.

```ts
imadjust([[0, 0.25, 0.5, 0.75, 1]], [0.25, 0.75], [0, 1], 2); // => [[0,0,0.25,1,1]]
```

### Scope

The default input range comes from `stretchlim` (the 1% tails).

```ts
imadjust([[0.05, 0.05, 0.05, 0.05, 0.5, 0.05, 0.95, 0.95, 0.95, 0.95]]); // => [[0,0,0,0,0.5000000000000001,0,1,1,1,1]]
```

## See Also

[`imadjustn`](imadjustn.md) does the same on N-D volumes, and [`histeq`](../h/histeq.md) equalizes the histogram instead of rescaling a range.
