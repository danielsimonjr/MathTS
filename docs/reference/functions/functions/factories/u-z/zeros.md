# zeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
zeros(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
zeros(...args: unknown[]): unknown
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md)
<!-- END GENERATED -->

Array or matrix filled with zeros.

## Details

- `zeros(n)` and `zeros(n, m)` build the matrix; a vector `size` argument builds a plain nested array instead, as `zeros([1, 2])`.
- A `format` argument (`'dense'` or `'sparse'`) selects the storage of the matrix form, and a `datatype` argument builds the entries of that datatype.

## Examples

### Basic Examples

```ts
zeros(2).toJSON().data; // => [0,0]
zeros([1, 2]); // => [[0,0]]
```

## See Also

[`ones`](../m-r/ones.md) fills the same shapes with `1`, and [`identity`](../i-l/identity.md) is the diagonal special case.
