# funmap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
funmap(image: NDImage, fn: (value: number) => number): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](funcdeconv.md) · [`funconv`](funconv.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Applies a function to every pixel value (Mathcad `funmap`).

## Details

- `funmap(image, fn)` maps every pixel through `fn`; the function must return a number for every input, and a non-function or non-number return throws.
- Arrays of any rank work; the input is never mutated.

## Examples

### Basic Examples

```ts
funmap(
  [
    [1, 2],
    [3, 4],
  ],
  function (v) {
    return v * v;
  }
); // => [[1,4],[9,16]]
```

## See Also

[`levelmap`](../k-l/levelmap.md) applies a lookup table instead of a function, for speed on integer gray levels.
