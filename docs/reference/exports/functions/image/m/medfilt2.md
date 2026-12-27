# medfilt2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-rank/median-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-rank/median-order.ts)

**Surfaces:** functions export

**Usage**

```ts
medfilt2(image: Image2D, windowSize?: number | readonly [number, number], padding?: MatlabPadOption): Image2D
```

**See Also:** [`medfilt3`](medfilt3.md) · [`medianFilter`](medianFilter.md) · [`modefilt`](modefilt.md) · [`ordfilt2`](../n-q/ordfilt2.md)
<!-- END GENERATED -->

2-D median filter with MATLAB padding keywords (MATLAB `medfilt2`).

## Details

- `medfilt2(image, windowSize?, padding?)` applies an `mh x nw` median window (default `[3, 3]`) with the MATLAB centre `floor((m - 1) / 2)` per axis.
- `padding` is `'zeros'` (default), `'symmetric'`, and the canonical modes (`'replicate'`, `'symmetric'`, ...).
- The output keeps the image size; odd window sizes are expected from `normalizeAxisParam`.

## Examples

### Basic Examples

A `[3, 1]` window median-filters each column.

```ts
medfilt2(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  [3, 1]
); // => [[1,2,3],[4,5,6],[4,5,6]]
```

### Options

`'symmetric'` padding without zeros.

```ts
medfilt2(
  [
    [1, 5],
    [9, 2],
  ],
  [3, 3],
  'symmetric'
); // => [[2,5],[5,2]]
```

## See Also

[`medianFilter`](medianFilter.md) is the SciPy surface with [`mode`](../../../statistics/api-bindings/b-s/mode.md)/`origin`, and [`medfilt3`](medfilt3.md) is the volume form.
