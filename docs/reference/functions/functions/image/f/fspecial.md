# fspecial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/fspecial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/fspecial.ts)

**Surfaces:** functions export

**Usage**

```ts
fspecial(type: FspecialType, param1?: number | readonly [number, number], param2?: number): Image2D
```

**See Also:** [`fspecial3`](fspecial3.md)
<!-- END GENERATED -->

Builds a named 2-D filter kernel (MATLAB `fspecial`).

## Details

- `fspecial(type, param1?, param2?)` supports `'average'` (`hsize`, default `[3, 3]`), `'disk'` (radius), `'gaussian'` (`hsize`, sigma), `'laplacian'` (alpha `0..1`), `'log'` (Laplacian of Gaussian, `hsize`, sigma), `'motion'` (length, angle), `'prewitt'`, `'sobel'`, and `'unsharp'` (alpha).
- Gaussian/Log kernels sum to 1 to 1e-16; `'laplacian'` at alpha 0 is the 4-neighbour stencil; `'sobel'` and `'prewitt'` return the vertical gradient masks of MATLAB.

## Examples

### Basic Examples

```ts
fspecial('average', [1, 2]); // => [[0.5,0.5]]
fspecial('laplacian', 0); // => [[0,1,0],[1,-4,1],[0,1,0]]
fspecial('sobel'); // => [[1,2,1],[0,0,0],[-1,-2,-1]]
```

### Options

The motion blur at 0 degrees is one row of the length.

```ts
fspecial('motion', 3, 0); // => [[0.3333333333333333,0.3333333333333333,0.3333333333333333]]
```

Unsharp with alpha 0.5.

```ts
fspecial('unsharp', 0.5); // => [[-0.3333333333333333,-0.3333333333333333,-0.3333333333333333],[-0.3333333333333333,3.6666666666666665,-0.3333333333333333],[-0.3333333333333333,-0.3333333333333333,-0.3333333333333333]]
```

### Properties & Relations

The Gaussian kernel is normalized.

```ts
fspecial('gaussian', [3, 3], 1)
  .flat(Infinity)
  .reduce(function (a, b) {
    return a + b;
  }, 0); // => 1
```

## See Also

[`fspecial3`](fspecial3.md) is the volume counterpart, and [`imfilter`](../i-4/imfilter.md) applies any kernel.
