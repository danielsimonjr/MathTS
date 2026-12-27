# abcdNormalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
abcdNormalize(A?: AbcdMatrixInput, B?: AbcdMatrixInput, C?: AbcdMatrixInput, D?: AbcdMatrixInput): NormalizedStateSpace
```

**See Also:** [`abcd_normalize`](abcd_normalize.md) · [`ss2zpk`](../s-1/ss2zpk.md) · [`zpk2ss`](../t-z/zpk2ss.md)
<!-- END GENERATED -->

Normalize and validate the state-space matrices `(A, B, C, D)`, as `scipy.signal.abcd_normalize` does.

## Details

- An omitted or empty matrix is filled with zeros of the compatible shape: `n x n`, `n x p`, `q x n`, `q x p`.
- Returns `{ A, B, C, D }` as two-dimensional numeric arrays.
- An under-determined dimension, or shapes that do not fit together, throws `RangeError`.
- A one-state one-input one-output system with an omitted `D` gets the zero feedthrough.

## Examples

### Basic Examples

```ts
const r = abcdNormalize([[-1]], [[1]], [[1]], null);
r.A; // => [[-1]]
r.D; // => [[0]]
```

## See Also

[`abcd_normalize`](abcd_normalize.md), [`ss`](../s-1/ss.md), [`ssdata`](../s-1/ssdata.md).
