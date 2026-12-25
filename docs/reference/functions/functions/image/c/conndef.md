# conndef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/structuring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/structuring.ts)

**Surfaces:** functions export

**Usage**

```ts
conndef(numDims: number, type?: 'minimal' | 'maximal'): NDImage
```

**See Also:** [`generateBinaryStructure`](../g/generateBinaryStructure.md) · [`offsetstrel`](../n-q/offsetstrel.md) · [`strel`](../s-v/strel.md)
<!-- END GENERATED -->

Connectivity structuring element for a given dimensionality (MATLAB `conndef`).

## Details

- `conndef(numDims, type?)` returns the `3 x 3 x ...` element for `'minimal'`/`'maximal'`: a 2-D minimal element is the `+` cross, a 2-D maximal one the full 3x3 block.
- Without `type`, a single `conn` number (`4`, `8`, `6`, `18`, `26`) picks the equivalent canonical element.
- `numDims` must be a positive integer; rank matches `numDims`.

## Examples

### Basic Examples

```ts
conndef(2, 'minimal'); // => [[0,1,0],[1,1,1],[0,1,0]]
conndef(2, 'maximal'); // => [[1,1,1],[1,1,1],[1,1,1]]
```

### Scope

The bare connectivity numbers work too, and the 3-D 6-connectivity element is a rank-3 cube.

```ts
conndef(4); // => [[0,1,0],[1,1,1],[0,1,0]]
```

## See Also

[`generateBinaryStructure`](../g/generateBinaryStructure.md) generalizes the construction, and [`strel`](../s-v/strel.md) wraps elements for the MATLAB surface.
