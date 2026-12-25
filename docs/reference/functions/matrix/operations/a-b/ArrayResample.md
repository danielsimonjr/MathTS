# ArrayResample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArrayResample(array: PageArrayInput, targetDims: number | readonly number[], options?: ArrayResampleOptions): unknown
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayExpand`](ArrayExpand.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySimplify`](ArraySimplify.md) · [`ArraySymbol`](ArraySymbol.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Resize an N-D array along each axis with separable 1-D interpolation.

## Details

- `ArrayResample(array, targetDims, options?)` resamples `array` to `targetDims`, applying the chosen 1-D method along each axis in turn and keeping the remaining axes.
- `targetDims` is one number or one number per axis; it must match the array rank. Method `'linear'`, `'nearest'`, or `'cubic'` interpolates; `'nearest'` picks the closest input position.
- Inputs are real; allocation sizes are bounded checks.

## Options

- `options.method` — `'linear'` (default), `'nearest'`, or `'cubic'`.

## Examples

### Basic Examples

```ts
ArrayResample([1, 2, 3], 6); // => [1, 1.4, 1.8, 2.2, 2.6, 3]
```

### Scope

```ts
ArrayResample([1, 2, 3], 6, { method: 'nearest' }); // => [1, 1, 2, 2, 3, 3]
```

## See Also

[`ArrayFilter`](ArrayFilter.md) filters neighborhoods and `ArrayResize` in `functions` reshapes arrays.
