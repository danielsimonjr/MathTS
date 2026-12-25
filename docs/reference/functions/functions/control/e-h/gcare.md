# gcare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/riccati.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/riccati.ts)

**Surfaces:** functions export

**Usage**

```ts
gcare(H: ControlMatrixInput, J: ControlMatrixInput, n?: number): PencilRiccatiResult
```

**See Also:** [`gdare`](gdare.md) · [`icare`](../i-k/icare.md) · [`idare`](../i-k/idare.md)
<!-- END GENERATED -->

Generalized continuous-time Riccati solver for a Hamiltonian pencil.

## Details

- The pencil is `H - s J` with `H = [A F S1; G -A^T -S2; S2^T S1^T R]` and `J = [E 0 0; 0 E^T 0; 0 0 0]`.
- The stable deflating subspace `[x; lambda]` gives `lambda = X E x`.
- `n` is the state dimension and defaults to half the pencil size, which is the case `m = 0`.
- Returns `{ X, L }`.

## Examples

### Basic Examples

```ts
const r = gcare(
  [
    [-1, 0, 1],
    [-1, 1, 0],
    [0, 1, 1],
  ],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  1
);
Math.round(r.X[0][0] * 1e6) / 1e6; // => 0.414214
```

## See Also

[`gdare`](gdare.md), [`icare`](../i-k/icare.md), [`idare`](../i-k/idare.md).
