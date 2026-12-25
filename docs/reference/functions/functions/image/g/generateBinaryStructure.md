# generateBinaryStructure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/structuring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/structuring.ts)

**Surfaces:** functions export

**Usage**

```ts
generateBinaryStructure(rank: number, connectivity: number): NDImage
```

**See Also:** [`conndef`](../c/conndef.md) · [`offsetstrel`](../n-q/offsetstrel.md) · [`strel`](../s-v/strel.md)
<!-- END GENERATED -->

Binary connectivity element over a rank-rank 3^rank neighborhood (SciPy `generate_binary_structure` parity).

## Details

- `generateBinaryStructure(rank, connectivity)` writes a 3^rank `0`/`1` element whose entries are 1 where `sum |index - 1| <= connectivity` (connectivity clamped at >= 1); rank at most 8.
- `generateBinaryStructure(2, 1)` is the 4-connected cross, `(2, 2)` the full 3x3 block — the same elements [`conndef`](../c/conndef.md) returns.

## Examples

### Basic Examples

```ts
generateBinaryStructure(2, 1); // => [[0,1,0],[1,1,1],[0,1,0]]
generateBinaryStructure(2, 2); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`conndef`](../c/conndef.md) is the MATLAB-side shortcut, and [`strel`](../s-v/strel.md) gives named shapes.
