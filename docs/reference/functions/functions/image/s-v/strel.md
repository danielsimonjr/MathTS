# strel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/structuring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/structuring.ts)

**Surfaces:** functions export

**Usage**

```ts
strel(neighborhood: NDImage): StructuringElement
strel(shape: 'arbitrary', neighborhood: NDImage): StructuringElement
strel(shape: 'line', length: number, degrees: number): StructuringElement
strel(shape: 'disk', radius: number, n?: 0 | 4 | 6 | 8): StructuringElement
strel(shape: 'rectangle' | 'cuboid', size: readonly number[]): StructuringElement
strel(shape: 'diamond' | 'octagon' | 'square' | 'cube' | 'sphere', size: number): StructuringElement
strel(shape: 'arbitrary' | StrelShape | NDImage, param?: number | readonly number[] | NDImage, extra?: number): StructuringElement
```

**See Also:** [`conndef`](../c/conndef.md) · [`generateBinaryStructure`](../g/generateBinaryStructure.md) · [`offsetstrel`](../n-q/offsetstrel.md)
<!-- END GENERATED -->

Builds a structuring element (`0`/`1` neighborhood object) with MATLAB shape names.

## Details

- `strel(neighborhood)` or `strel('arbitrary', neighborhood)` wraps a raw array as `{ neighborhood }` with entries normalized to 0/1.
- Named shapes follow MATLAB: `'square'`/`'cube'`/`'rectangle'`/`'cuboid'` (sizes), `'disk'`/`'ball'`-like `'sphere'`, `'diamond'`, `'octagon'`, and `'line'` (length, angle in degrees).
- `strel('disk', 1)` returns the plus-shaped `decompose` element MATLAB prints for radius 1; the result object always carries `neighborhood` ready for `imdilate`/`imerode`.

## Examples

### Basic Examples

```ts
strel('square', 3); // => {"neighborhood":[[1,1,1],[1,1,1],[1,1,1]]}
strel('line', 5, 0); // => {"neighborhood":[[1,1,1,1,1]]}
```

### Scope

Arbitrary arrays pass through (normalized).

```ts
strel([
  [0, 1],
  [1, 0],
]); // => {"neighborhood":[[0,1],[1,0]]}
```

## See Also

[`offsetstrel`](../n-q/offsetstrel.md) adds heights, and [`imdilate`](../i-3/imdilate.md)/[`imerode`](../i-3/imerode.md) consume the element.
