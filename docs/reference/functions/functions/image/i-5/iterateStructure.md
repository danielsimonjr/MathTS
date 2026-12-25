# iterateStructure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/grey-tophat.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/grey-tophat.ts)

**Surfaces:** functions export

**Usage**

```ts
iterateStructure(structure: NDImage, iterations: number): NDImage
iterateStructure(structure: NDImage, iterations: number, origin: number | readonly number[]): { structure: NDImage; origin: number[] }
iterateStructure(structure: NDImage, iterations: number, origin?: number | readonly number[]): NDImage | { structure: NDImage; origin: number[] }
```

**See Also:** [`blackTophat`](../b-1/blackTophat.md) · [`whiteTophat`](../w-y/whiteTophat.md)
<!-- END GENERATED -->

Dilates a binary structuring element with itself (scipy.ndimage.iterate_structure parity).

## Details

- `iterateStructure(structure, iterations)` dilates the element with itself `iterations - 1` times; below 2 the element returns unchanged.
- The three-argument form `iterateStructure(structure, iterations, origin)` returns `{ structure, origin }` with `origin = iterations * origin` in element coordinates.
- The output shape grows to `s + (iterations - 1) * (s - 1)` per axis.

## Examples

### Basic Examples

A 3-tap segment dilated once becomes a 5-tap segment.

```ts
iterateStructure([1, 1, 1], 2); // => [1,1,1,1,1]
```

A 3x2 cross grows to a 5x4 diamond-cornered element.

```ts
iterateStructure(
  [
    [0, 1, 0],
    [1, 1, 1],
  ],
  2
); // => [[0,0,1,0,0],[0,1,1,1,0],[1,1,1,1,1]]
```

### Scope

With an origin the result carries the shifted origin.

```ts
iterateStructure([1, 1, 1], 2, 0); // => {"structure":[1,1,1,1,1],"origin":[0]}
```

## See Also

[`strel`](../s-v/strel.md) and [`generateBinaryStructure`](../g/generateBinaryStructure.md) build the elements this iterates.
