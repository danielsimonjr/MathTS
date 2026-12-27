# logdet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logdet(AInput: NativeMatrixInput<readonly number[][]>): { sign: number; value: number; }
```

**See Also:** [`circulant`](../c-1/circulant.md) · [`companion`](../c-1/companion.md) · [`generalizedEig`](../g-h/generalizedEig.md) · [`qz`](../q/qz.md) · [`vander`](../t-w/vander.md)
<!-- END GENERATED -->

Sign and logarithm of a matrix determinant.

## Details

- `logdet(A)` returns `{ sign, value }`: the sign of `det(A)` and `log(|det(A)|)`, computed without forming the (overflow-prone) determinant itself.
- The product of pivots from the LU path gives the magnitude; a singular matrix reports `-Infinity` with sign `0`.

## Examples

### Basic Examples

A diagonal matrix with positive determinant:

```ts
logdet([
  [2, 0],
  [0, 3],
]); // => { sign: 1, value: 1.791759469228055 }
```

## See Also

[`det`](../../factories/d-h/det.md) of the matrix package gives the raw determinant, and this form overflows only where the raw one would.
