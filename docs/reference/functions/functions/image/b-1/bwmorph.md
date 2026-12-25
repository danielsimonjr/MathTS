# bwmorph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/bwmorph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/bwmorph.ts)

**Surfaces:** functions export

**Usage**

```ts
bwmorph(bw: Image2D, operation: BwmorphOperation, n: number = 1): number[][]
```

<!-- END GENERATED -->

Runs one of 21 morphological operations on a 2-D binary image (MATLAB `bwmorph`).

## Details

- `bwmorph(bw, operation, n?)` applies the named operation `n` times (default `1`; `Infinity` for the stable state). The list: `'bothat'`, `'branchpoints'`, `'bridge'`, `'clean'`, `'close'`, `'diag'`, `'dilate'`, `'endpoints'`, `'erode'`, `'fill'`, `'hbreak'`, `'majority'`, `'open'`, `'remove'`, `'shrink'`, `'skel'`, `'spur'`, `'thicken'`, `'thin'`, `'tophat'`.
- `'shrink'`, `'skel'` and `'thicken'` use the pattern tables of Pratt, _Digital Image Processing_; `'thin'` uses the parallel Guo-Hall algorithm.
- The image is normalized to 0/1; `n = 0` returns the input unchanged.

## Examples

### Basic Examples

An isolated pixel is removed by `'clean'`.

```ts
bwmorph(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  'clean'
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

### Scope

Four `'skel'` steps of a full 3x3 block leave the corner frame and centre.

```ts
bwmorph(
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  'skel',
  4
); // => [[1,0,1],[0,1,0],[1,0,1]]
```

## See Also

[`bwmorph3`](../b-1/bwmorph3.md) is the 3-D variant, and [`thinning`](../s-v/thinning.md) covers the Wolfram skeleton surface.
