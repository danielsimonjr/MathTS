# blend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
blend(a: NDImage, b: NDImage, options: BlendOptions = {}): NDImage
```

**See Also:** [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Blends two images of the same shape (Mathcad `blend`).

## Details

- `blend(a, b, options?)` in `'normal'` mode returns `(1 - alpha) a + alpha b`; `'screen'` returns `a + b - a b / maxValue`; `'multiply'` returns `a b / maxValue`.
- `options.alpha` is the weight of the second image in `[0, 1]` (default `0.5`) and only affects `'normal'`; `options.maxValue` is the full-scale value (default `255`).
- Both images must have the same shape; `alpha` outside `[0, 1]` throws.

## Examples

### Basic Examples

```ts
blend([[0, 100]], [[100, 200]]); // => [[50,150]]
```

### Options

```ts
blend([[0, 100]], [[100, 200]], { alpha: 0.25 }); // => [[25,125]]
blend([[100, 50]], [[100, 50]], { mode: 'multiply' }); // => [[39.21568627450981,9.803921568627452]]
blend([[100, 50]], [[100, 50]], { mode: 'screen' }); // => [[160.7843137254902,90.19607843137254]]
```

## See Also

[`imlincomb`](../i-4/imlincomb.md) mixes any number of images with weights.
