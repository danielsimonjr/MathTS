# padarray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/boundary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/boundary.ts)

**Surfaces:** functions export

**Usage**

```ts
padarray(input: NDImage, padsize: number | readonly number[], padval: PadValue = 0, direction: PadDirection = 'both'): NDImage
```

<!-- END GENERATED -->

Pads an N-D numeric array by a per-axis width, with constant fill or a boundary mode (MATLAB `padarray`).

## Details

- `padarray(input, padsize, padval?, direction?)` grows every axis by `padsize`, a non-negative integer or a per-axis array; a shorter array pads the leading axes and leaves the remaining axes unpadded.
- `padval` is a constant fill number (default `0`) or a boundary mode: `'replicate'` (`'nearest'`), `'symmetric'` (`'reflect'`), `'mirror'`, or `'circular'` (`'wrap'`).
- `direction` is `'both'` (default), `'pre'` (growth in front of the first element), or `'post'` (growth after the last element).
- Padding an empty array with a boundary mode (as opposed to constant fill) throws, because a boundary mode cannot be read from no data.
- The output is always a nested numeric array with a copy of the values; the input is never mutated.

## Examples

### Basic Examples

```ts
padarray(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[0,0,0,0],[0,1,2,0],[0,3,4,0],[0,0,0,0]]
padarray(
  [
    [1, 2],
    [3, 4],
  ],
  1,
  'replicate'
); // => [[1,1,2,2],[1,1,2,2],[3,3,4,4],[3,3,4,4]]
```

### Scope

```ts
padarray(
  [
    [1, 2],
    [3, 4],
  ],
  1,
  7,
  'pre'
); // => [[7,7,7],[7,1,2],[7,3,4]]
```

### Properties & Relations

- `'symmetric'` aliases `'reflect'`: the first and last edge pixels repeat, so `a b c` pads as `c b a | a b c | c b a`.
- `'mirror'` does not repeat the edge pixel: `a b c` pads as `b a | a b c | c b`.

## See Also

[`imagePad`](../i-2/imagePad.md) pads an image, and [`borderDimensions`](../b-1/borderDimensions.md) reports the size a border operation produces.
