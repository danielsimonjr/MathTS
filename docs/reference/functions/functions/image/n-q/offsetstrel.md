# offsetstrel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/structuring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/structuring.ts)

**Surfaces:** functions export

**Usage**

```ts
offsetstrel(neighborhood: NDImage, height: NDImage): StructuringElement
offsetstrel(shape: 'ball', radius: number, ballHeight: number): StructuringElement
offsetstrel(neighborhood: NDImage | 'ball', height: NDImage | number, ballHeight?: number): StructuringElement
```

**See Also:** [`conndef`](../c/conndef.md) · [`generateBinaryStructure`](../g/generateBinaryStructure.md) · [`strel`](../s-v/strel.md)
<!-- END GENERATED -->

Non-flat structuring element with per-cell heights (MATLAB `offsetstrel`).

## Details

- `offsetstrel(neighborhood, height)` pairs a binary neighborhood with a height matrix of the same shape; `offsetstrel('ball', radius, ballHeight)` builds the MATLAB hemisphere element with height `ballHeight` at the centre.
- The returned object carries `{ neighborhood, height }`; grey [`imdilate`](../i-3/imdilate.md)/[`imerode`](../i-3/imerode.md) subtract or add the height at each cell.

## Examples

### Basic Examples

```ts
offsetstrel([[1, 1]], [[2, 3]]); // => {"neighborhood":[[1,1]],"height":[[2,3]]}
```

### Scope

The ball element is the disk with a height cone.

```ts
offsetstrel('ball', 1, 2); // => {"neighborhood":[[0,1,0],[1,1,1],[0,1,0]],"height":[[0,0,0],[0,2,0],[0,0,0]]}
```

## See Also

[`strel`](../s-v/strel.md) is the flat binary element, and [`greyDilation`](../g/greyDilation.md) applies heights via its `structure` option.
