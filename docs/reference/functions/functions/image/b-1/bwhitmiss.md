# bwhitmiss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/strel-morph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/strel-morph.ts)

**Surfaces:** functions export

**Usage**

```ts
bwhitmiss(bw: NDImage, hit: StrelInput, miss?: StrelInput): NDImage
```

**See Also:** [`imbothat`](../i-3/imbothat.md) · [`imclose`](../i-3/imclose.md) · [`imdilate`](../i-3/imdilate.md) · [`imerode`](../i-3/imerode.md) · [`imopen`](../i-4/imopen.md) · [`imtophat`](../i-5/imtophat.md)
<!-- END GENERATED -->

Binary hit-and-miss transform (MATLAB `bwhitmiss`).

## Details

- `bwhitmiss(bw, hit, miss?)` keeps the pixels whose neighborhood matches `hit` on the foreground and `miss` on the background (`imerode(bw, hit) & imerode(~bw, miss)`); pattern cells outside the image are ignored.
- The two-element shorthand `bwhitmiss(bw, interval)` takes one array of `-1`/`0`/`1` cells: `1` belongs to `hit`, `-1` to `miss`, `0` to neither.
- The two elements must not share a foreground cell.

## Examples

### Basic Examples

A bottom-edge corner point matches the interval `-1 -1 -1 / 0 0 0 / 1 1 1` at exactly one pixel.

```ts
bwhitmiss(
  [
    [0, 1, 1],
    [0, 1, 1],
    [0, 1, 1],
  ],
  [
    [-1, -1, -1],
    [0, 0, 0],
    [1, 1, 1],
  ]
); // => [[0,0,1],[0,0,0],[0,0,0]]
```

## See Also

[`hitMissTransform`](../h/hitMissTransform.md) is the Wolfram-namesake sibling.
