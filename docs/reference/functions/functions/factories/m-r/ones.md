# ones

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ones(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
ones(...args: unknown[]): unknown
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](matrixFromColumns.md) · [`matrixFromFunction`](matrixFromFunction.md) · [`matrixFromRows`](matrixFromRows.md)
<!-- END GENERATED -->

Array or matrix filled with ones.

## Details

- `ones(n)` and `ones(n, m)` build the matrix; the array sizes in a vector argument build a plain nested array instead.
- A `format` argument (`'dense'` or `'sparse'`) selects the storage of the matrix form, and a `datatype` argument builds the entries of that datatype.

## Examples

### Basic Examples

```ts
ones([2, 3]); // => [[1,1,1],[1,1,1]]
```

## See Also

[`zeros`](../u-z/zeros.md) fills the same shapes with `0`, and [`identity`](../i-l/identity.md) is the diagonal special case.
