# bwmorph3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/thinning-3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/thinning-3d.ts)

**Surfaces:** functions export

**Usage**

```ts
bwmorph3(volume: Image3D, operation: Bwmorph3Operation): Image3D
```

**See Also:** [`bwskel`](../b-2/bwskel.md)
<!-- END GENERATED -->

Morphological operations on a binary volume (MATLAB `bwmorph3`).

## Details

- `bwmorph3(volume, operation)` applies one of six operations with voxels outside the volume read as 0: `'branchpoints'` (at least three set 26-neighbours), `'clean'` (clears isolated voxels), `'endpoints'` (exactly one set neighbour, for skeletons), `'fill'` (six face neighbours all set), `'majority'` (at least 14 set neighbours in the 3x3x3 box), `'remove'` (clears a voxel with all six face neighbours set).
- The input is normalized to 0/1; the first and third operations expect a skeleton such as [`bwskel`](../b-2/bwskel.md) leaves.

## Examples

### Basic Examples

A single voxel has no set neighbour and `'clean'` clears it.

```ts
bwmorph3(
  [
    [
      [1, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [0, 0],
    ],
  ],
  'clean'
); // => [[[0,0],[0,0]],[[0,0],[0,0]],[[0,0],[0,0]]]
```

## See Also

[`bwmorph`](../b-1/bwmorph.md) is the 2-D variant, and [`bwskel`](../b-2/bwskel.md) builds skeletons to prune.
