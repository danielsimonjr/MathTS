# matrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
matrix(data?: unknown, format?: string, datatype?: string): BridgeMatrix
```

**See Also:** [`bigint`](../a-c/bigint.md) · [`bignumber`](../a-c/bignumber.md) · [`boolean`](../a-c/boolean.md) · [`complex`](../a-c/complex.md) · [`fraction`](../d-h/fraction.md) · [`number`](number.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)
<!-- END GENERATED -->

Build a matrix from data, a format and a datatype.

## Details

- `matrix(data?, format?, datatype?)`: no argument builds an empty matrix; `matrix('sparse')` builds the empty matrix of that format; the datatype argument converts the stored entries to it.
- A matrix argument keeps its datatype when none is given, so `matrix(m)` is the container-preserving copy.
- The result is a matrix in both storages, so `.toArray()` and `.subset` are available on it.

## Examples

### Basic Examples

```ts
matrix([
  [1, 2],
  [3, 4],
]).toArray(); // => [[1,2],[3,4]]
matrix([1, 2], 'sparse').toArray(); // => [[1],[2]]
```

## See Also

[`sparse`](../s-t/sparse.md) is the sparse-specific builder, and [`subset`](../s-t/subset.md) reads and writes a part of the result.
