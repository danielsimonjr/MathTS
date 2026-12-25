# gdare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/riccati.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/riccati.ts)

**Surfaces:** functions export

**Usage**

```ts
gdare(H: ControlMatrixInput, J: ControlMatrixInput, n?: number): PencilRiccatiResult
```

**See Also:** [`gcare`](gcare.md) · [`icare`](../i-k/icare.md) · [`idare`](../i-k/idare.md)
<!-- END GENERATED -->

Generalized discrete-time Riccati solver for a symplectic pencil.

## Details

- The pencil is `H - z J` with `H = [A F B; -Q E^T -S; S^T 0 R]` and `J = [E 0 0; 0 A^T 0; 0 -B^T 0]`.
- The stable deflating subspace gives `lambda = X E x`.
- `n` is the state dimension and defaults to half the pencil size.
- Returns `{ X, L }`.

## Examples

### Basic Examples

```ts
const r = gdare(
  [
    [1, 0, 1],
    [-1, 1, 0],
    [0, 0, 1],
  ],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
  ],
  1
);
Math.round(r.X[0][0] * 1e6) / 1e6; // => 1.618034
```

## See Also

[`gcare`](gcare.md), [`idare`](../i-k/idare.md), [`icare`](../i-k/icare.md).
