# identity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
identity(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
identity(...args: unknown[]): unknown
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`kron`](kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md) · [`ones`](../m-r/ones.md)
<!-- END GENERATED -->

Identity matrix of a size or shape.

## Details

- `identity(n)` builds the `n × n` matrix of ones on the diagonal; an array argument names a rectangular shape, so `identity([2, 3])` is the `2 × 3` array with ones on the main diagonal.
- An array argument returns a plain array, a number argument returns a matrix.
- A `format` argument builds the matrix in a named datatype (for example `'sparse'`); an unknown one throws.

## Examples

### Basic Examples

```ts
identity(2).toArray(); // => [[1,0],[0,1]]
identity([2, 3]); // => [[1,0,0],[0,1,0]]
```

## See Also

[`zeros`](../u-z/zeros.md) and [`ones`](../m-r/ones.md) fill the same shapes with `0` and `1`, and [`diag`](../d-h/diag.md) reads the diagonal out again.
