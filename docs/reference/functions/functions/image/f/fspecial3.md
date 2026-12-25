# fspecial3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/fspecial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/fspecial.ts)

**Surfaces:** functions export

**Usage**

```ts
fspecial3(type: Fspecial3Type, hsize?: number | readonly [number, number, number], param?: number | readonly [number, number, number]): Image3D
```

**See Also:** [`fspecial`](fspecial.md)
<!-- END GENERATED -->

Builds a named 3-D filter kernel (MATLAB `fspecial3`).

## Details

- `fspecial3(type, hsize?, param?)` supports `'average'` (default `hsize` `[5, 5, 5]`), `'ellipsoid'`, `'gaussian'`, `'laplacian'`, `'log'`, `'prewitt'`, and `'sobel'` (an oriented 3-D mask via `param`).
- Kernels are normalized the same way as the 2-D [`fspecial`](fspecial.md) shapes.

## Examples

### Basic Examples

A 1x1x2 average box.

```ts
fspecial3('average', [1, 1, 2]); // => [[[0.5,0.5]]]
```

The oriented Sobel kernel sums to 0.

```ts
fspecial3('sobel', [3, 3, 3], [0, 0, 1])
  .flat(Infinity)
  .reduce(function (a, b) {
    return a + b;
  }, 0); // => 0
```

## See Also

[`fspecial`](fspecial.md) is the 2-D surface.
