# polyvalm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/evaluation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/evaluation.ts)

**Surfaces:** functions export

**Usage**

```ts
polyvalm(p: RealVectorInput, A: readonly number[][], options?: PolyValmOptions): number[][]
polyvalm(p: RealVectorInput, A: NativeMatrixInput<readonly number[][]>, options?: PolyValmOptions): number[][] | OutputMatrix
polyvalm(p: RealVectorInput, A: NativeMatrixInput<readonly number[][]>, options?: PolyValmOptions): number[][] | OutputMatrix
```

**See Also:** [`polygrid2d`](../p-2/polygrid2d.md) · [`polygrid3d`](../p-2/polygrid3d.md) · [`polyval2d`](polyval2d.md) · [`polyval3d`](polyval3d.md) · [`polyvalfromroots`](polyvalfromroots.md) · [`polyvalnd`](polyvalnd.md) · [`polyvander`](polyvander.md) · [`polyvander2d`](polyvander2d.md)
<!-- END GENERATED -->

Evaluate a polynomial at a matrix argument (matrix polynomial).

## Details

- `c` — Ascending coefficient array.
- `A` — Square coordinate matrix.

## Examples

### Basic Examples

```ts
polyvalm(
  [2],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[2, 0], [0, 2]]
```

## See Also

[`matrixPower`](../m-1/matrixPower.md) and [`matrixExpm`](../m-1/matrixExpm.md).
