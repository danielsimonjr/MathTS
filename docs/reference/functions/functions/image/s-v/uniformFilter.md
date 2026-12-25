# uniformFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/box-uniform.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/box-uniform.ts)

**Surfaces:** functions export

**Usage**

```ts
uniformFilter(input: NDImage, size: number | readonly number[] = 3, options: UniformFilterOptions = {}): NDImage
```

**See Also:** [`imboxfilt`](../i-3/imboxfilt.md) · [`imboxfilt3`](../i-3/imboxfilt3.md)
<!-- END GENERATED -->

Multidimensional moving-average filter with per-axis sizes (`scipy.ndimage.uniform_filter` parity).

## Details

- `uniformFilter(input, size?, options?)` averages windows along the given axes with O(1) runs per element; `size` is a positive integer or per-axis array (default `3`).
- Options follow `scipy.ndimage`: `mode` (default `'reflect'`), `cval`, `origin` (shifts the window centre, within the window), and `axes` (filter a subset of axes).
- A single-axis size of 1 leaves that axis unchanged.

## Examples

### Basic Examples

The SciPy `'reflect'` default weights the corner delta over 9 windows.

```ts
uniformFilter(
  [
    [0, 0],
    [0, 4],
  ],
  3
); // => [[0.4444444444444444,0.8888888888888888],[0.8888888888888888,1.7777777777777777]]
```

### Options

`'constant'` padding changes the edge values.

```ts
uniformFilter(
  [
    [0, 0],
    [0, 4],
  ],
  3,
  { mode: 'constant', cval: 0 }
); // => [[0.4444444444444444,0.4444444444444444],[0.4444444444444444,0.4444444444444444]]
```

## See Also

[`imboxfilt`](../i-3/imboxfilt.md) is the MATLAB surface, and [`imfilter`](../i-4/imfilter.md) takes arbitrary kernels.
