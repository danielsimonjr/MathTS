# abcd_normalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
abcd_normalize(A?: AbcdMatrixInput, B?: AbcdMatrixInput, C?: AbcdMatrixInput, D?: AbcdMatrixInput): NormalizedStateSpace
```

**See Also:** [`abcdNormalize`](abcdNormalize.md) · [`ss2zpk`](../s-1/ss2zpk.md) · [`zpk2ss`](../t-z/zpk2ss.md)
<!-- END GENERATED -->

The SciPy-named alias of [`abcdNormalize`](abcdNormalize.md).

## Details

- Accepts the same arguments and returns the same `{ A, B, C, D }` arrays, because it is the same function.
- An omitted matrix is filled with zeros of the compatible shape, and incompatible shapes throw `RangeError`.

## Examples

### Basic Examples

```ts
abcd_normalize([[-1]], [[1]], [[1]], null).D; // => [[0]]
```

## See Also

[`abcdNormalize`](abcdNormalize.md), [`ss`](../s-1/ss.md).
