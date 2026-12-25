# ndConvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/nd-convolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/nd-convolve.ts)

**Surfaces:** functions export

**Usage**

```ts
ndConvolve(input: NDImage, weights: NDImage, options: NDFilterOptions = {}): NDImage
```

**See Also:** [`convolveND`](../c/convolveND.md) · [`correlateND`](../c/correlateND.md) · [`imfilter`](../i-4/imfilter.md) · [`ndCorrelate`](ndCorrelate.md)
<!-- END GENERATED -->

Multidimensional convolution with SciPy boundary modes (`scipy.ndimage.convolve` parity).

## Details

- `ndConvolve(input, weights, options?)` reverses the kernel along every axis and correlates, matching `scipy.ndimage.convolve` including its `origin` convention (the origin shifts by `-o` for odd kernel sizes and `-o - 1` for even).
- Options: `mode` (default `'reflect'`), `cval`, and per-axis `origin`; kernel and input must share rank and the weights must be non-empty.
- The output has the input's shape.

## Examples

### Basic Examples

A symmetric impulse row returns the kernel itself.

```ts
ndConvolve([0, 0, 9, 0, 0], [1, 2, 1], { mode: 'constant', cval: 0 }); // => [0,9,18,9,0]
```

### Scope

A 2x2 kernel on a delta, anchored at the top-left corner.

```ts
ndConvolve(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  [
    [1, 2],
    [3, 4],
  ],
  { mode: 'constant', cval: 0 }
); // => [[1,2,0],[3,4,0],[0,0,0]]
```

## See Also

[`ndCorrelate`](../n-q/ndCorrelate.md) is the unflipped counterpart, and [`imfilter`](../i-4/imfilter.md) is the MATLAB surface.
