# sqrtm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sqrtm(values: readonly (readonly ScalarValue[])[]): ScalarValue[][]
sqrtm(values: BridgeMatrix): BridgeMatrix
sqrtm(values: unknown): ScalarValue | ScalarValue[] | ScalarValue[][] | BridgeMatrix
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Matrix square root of a square matrix.

## Details

- `sqrtm(A)` returns a square root `X` with `X·X = A` (a principal root, when one exists), in the storage of the input.
- A non-square input throws the square check; a matrix without a real principal root returns or throws through the underlying decomposition, rather than returning a silent guess.

## Examples

### Basic Examples

```ts
sqrtm([
  [4, 0],
  [0, 9],
]); // => [[2,0],[0,3]]
```

## See Also

[`eigs`](../d-h/eigs.md) carries the diagonalization this computation reduces a symmetric input to, and [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) raises a matrix to other fractional powers.
