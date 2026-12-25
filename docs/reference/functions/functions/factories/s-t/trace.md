# trace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trace(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
trace(...args: unknown[]): unknown
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md)
<!-- END GENERATED -->

Trace of a square matrix: the sum of its diagonal.

## Details

- A square matrix sums its main diagonal; the storage and the datatype of the entries carry over, so a `BigNumber` matrix sums exactly.

## Examples

### Basic Examples

```ts
trace([
  [1, 2],
  [3, 4],
]); // => 5
```

## See Also

[`det`](../d-h/det.md) and [`diag`](../d-h/diag.md) read the same diagonal as a product and as a vector.
