# inv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inv(value: number): number
inv(value: readonly (readonly number[])[]): number[][]
inv(value: DenseMatrix): DenseMatrix
inv(value: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix
inv(value: unknown): ScalarValue | ScalarValue[] | ScalarValue[][] | BridgeMatrix
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`isInteger`](isInteger.md) · [`lsolve`](lsolve.md) · [`lsolveAll`](lsolveAll.md)
<!-- END GENERATED -->

Inverse of a square matrix (or reciprocal of a scalar).

## Details

- A scalar input gives its reciprocal. For a square matrix, the inverse has the same storage format as the input.
- A singular matrix throws `NumericError`. An almost singular matrix can amplify small rounding errors even when the calculation succeeds.
- `BigNumber` entries use the configured precision, so a reciprocal with a nonterminating decimal expansion still requires rounding.

## Examples

### Basic Examples

```ts
inv([
  [1, 2],
  [3, 4],
]); // => [[-2,1],[1.5,-0.5]]
inv(4); // => 0.25
```

### Properties and Relations

Multiply by the inverse to recover the identity matrix.

```ts
const A = [
  [2, 1],
  [1, 1],
];
multiply(A, inv(A)); // => [[1, 0], [0, 1]]
```

## See Also

[`det`](../d-h/det.md) is the factor that decides invertibility, and [`lup`](lup.md) exposes the pivots behind the accelerated path.
