# ArrayFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArrayFilter(f: (patch: unknown) => number, array: PageArrayInput, radius: number | readonly number[], options?: ArrayFilterOptions | ArrayFilterPadding): unknown
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayExpand`](ArrayExpand.md) · [`ArrayResample`](ArrayResample.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySimplify`](ArraySimplify.md) · [`ArraySymbol`](ArraySymbol.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Apply a function to every centered neighborhood (patch) of an N-D array.

## Details

- `ArrayFilter(f, array, radius, options?)` builds the patch of size `2r+1` around each position of `array`, hands it to `f` as a nested array, and stores the returned number at that position. Works in 1-D, 2-D, or N-D.
- `radius` is one number or one number per axis. `f` receives a nested array of the same rank as `array`.
- Out-of-range patch positions map through the padding mode (see Options); the output keeps the shape of `array`.
- A rank-0 input applies `f` to the single value and returns the result.

## Options

- `options.padding` — `'fixed'` clamps to the edge index (default), `'periodic'` wraps by modulo, `'reversed'` reflects with period `2·len`, and a number is the constant fill value. `options` may also be the padding value itself.

## Examples

### Basic Examples

```ts
ArrayFilter((p) => p[0] + p[2], [1, 2, 3], 1); // => [3, 4, 5]
```

### Scope

```ts
ArrayFilter((p) => p.reduce((a, b) => a + b, 0), [1, 2, 3], 1); // => [4, 6, 8]
```

```ts
ArrayFilter(
  (p) => p[1][1],
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[1, 2], [3, 4]]
```

### Scope

```ts
ArrayFilter((p) => p[0] + p[2], [1, 2, 3], 1, 0); // => [2, 4, 2]
```

## See Also

[`ArrayResample`](ArrayResample.md) resizes arrays, and [`BoxMatrix`](BoxMatrix.md), [`GaussianMatrix`](../f-h/GaussianMatrix.md), and [`DiamondMatrix`](../d/DiamondMatrix.md) build filter kernels.
