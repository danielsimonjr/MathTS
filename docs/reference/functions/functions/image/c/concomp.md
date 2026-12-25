# concomp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
concomp(M: Image2D, connectivity: 4 | 8 = 8, foreground: number = 1): number[][]
```

**See Also:** [`distform`](../d-e/distform.md) · [`momentInvariant`](../m/momentInvariant.md) · [`regGrow`](../r/regGrow.md) · [`shapeFeatures`](../s-v/shapeFeatures.md)
<!-- END GENERATED -->

Labels the connected components equal to a value (Mathcad `concomp`).

## Details

- `concomp(M, connectivity?, foreground?)` numbers the components of pixels equal to `foreground` (default `1`) with `'minimal'` (4) or `'maximal'` (8, default) connectivity.

## Examples

### Basic Examples

Three separate `1` pixels label in discovery order.

```ts
concomp(
  [
    [1, 0, 1],
    [0, 1, 0],
  ],
  4
); // => [[1,0,2],[0,3,0]]
```

## See Also

[`morphologicalComponents`](../m/morphologicalComponents.md) thresholds before labelling, and [`ndLabel`](../n-q/ndLabel.md) is the SciPy form.
