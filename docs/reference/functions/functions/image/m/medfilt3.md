# medfilt3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/median-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/median-order.ts)

**Surfaces:** functions export

**Usage**

```ts
medfilt3(volume: Image3D, windowSize: number | readonly [number, number, number] = [3, 3, 3], padding: MatlabPadOption = 'replicate'): Image3D
```

**See Also:** [`medfilt2`](medfilt2.md) · [`medianFilter`](medianFilter.md) · [`modefilt`](modefilt.md) · [`ordfilt2`](../n-q/ordfilt2.md)
<!-- END GENERATED -->

3-D median filter with MATLAB padding keywords (MATLAB `medfilt3`).

## Details

- `medfilt3(volume, windowSize?, padding?)` applies an `fd x fh x fw` median window (default `[3, 3, 3]`) with the MATLAB centre `floor((size - 1) / 2)` per axis; `'replicate'` padding is the default (unlike `medfilt2`'s `'zeros'`).
- `padding` accepts `'zeros'`, `'replicate'`, `'symmetric'`, and the canonical mode names.

## Examples

### Basic Examples

A `[3, 1, 1]` window median-filters along depth over a 3-slice volume.

```ts
medfilt3(
  [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
    [
      [9, 1],
      [2, 3],
    ],
  ],
  [3, 1, 1],
  'replicate'
); // => [[[1,2],[3,4]],[[5,2],[3,4]],[[9,1],[2,3]]]
```

## See Also

[`medfilt2`](medfilt2.md) is the 2-D form, and [`medianFilter`](medianFilter.md) is the SciPy surface.
