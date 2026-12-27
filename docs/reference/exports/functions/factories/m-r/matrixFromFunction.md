# matrixFromFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
matrixFromFunction(Array, function, string, string)
matrixFromFunction(Matrix, function, string, string)
matrixFromFunction(Array, function, string)
matrixFromFunction(Matrix, function, string)
matrixFromFunction(Matrix, function)
matrixFromFunction(Array, function)
matrixFromFunction(Array, string, function)
matrixFromFunction(Matrix, string, function)
matrixFromFunction(Array, string, string, function)
matrixFromFunction(Matrix, string, string, function)
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](matrixFromColumns.md) · [`matrixFromRows`](matrixFromRows.md) · [`ones`](ones.md)
<!-- END GENERATED -->

Build a matrix by evaluating a generating function at every index.

## Details

- `matrixFromFunction(size, fn)` with `size` an array builds a nested array; passing `size` as a matrix, or naming a `format`, keeps the result a matrix.
- `fn` receives the **index array** of each entry (0-based), so a `2×2` builder reads `idx = [i, j]`, and the simplest antisymmetric builder is `matrixFromFunction([3, 3], (idx) => idx[0] - idx[1])`.
- Overloads name a `format` (`'dense'` or `'sparse'`) and a `datatype` in either order after `fn`, and the caller must keep the entries consistent with that datatype.

## Examples

### Basic Examples

```ts
matrixFromFunction([2, 2], (idx) => idx[0] * 10 + idx[1]); // => [[0,1],[10,11]]
```

## See Also

[`zeros`](../u-z/zeros.md) fills the same shapes with `0`, and [`diag`](../d-h/diag.md) is the diagonal special case of the same generator.
