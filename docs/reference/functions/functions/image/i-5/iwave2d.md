# iwave2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/wavelet-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/wavelet-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
iwave2d(coefficients: Image2D, n: number, options: Wave2dOptions = {}): number[][]
```

**See Also:** [`wave2d`](../w-y/wave2d.md) · [`wavescale`](../w-y/wavescale.md)
<!-- END GENERATED -->

Inverse 2-D wavelet transform (Mathcad `iwave2d`).

## Details

- `iwave2d(coefficients, n, options?)` synthesises `n` levels with the same `options.wavelet` bank that [`wave2d`](../w-y/wave2d.md) used, returning the rebuilt image.

## Examples

### Basic Examples

The round trip is exact to float rounding.

```ts
iwave2d(
  wave2d(
    [
      [1, 2],
      [3, 4],
    ],
    1
  ),
  1
); // => [[1,2],[3,4]]
```

## See Also

[`wave2d`](../w-y/wave2d.md) is the forward transform.
