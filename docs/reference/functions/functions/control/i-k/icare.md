# icare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/riccati.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/riccati.ts)

**Surfaces:** functions export

**Usage**

```ts
icare(A: ControlMatrixInput, B: ControlMatrixInput, Q: WeightMatrixInput, R?: WeightMatrixInput | null, S?: ControlMatrixInput | null, E?: ControlMatrixInput | null, G?: ControlMatrixInput | null): RiccatiResult
```

**See Also:** [`gcare`](../e-h/gcare.md) · [`gdare`](../e-h/gdare.md) · [`idare`](idare.md)
<!-- END GENERATED -->

Continuous-time algebraic Riccati equation, with the gain and the closed-loop eigenvalues.

## Details

- Solves `A^T X E + E^T X A + E^T X G X E - (E^T X B + S) R^-1 (B^T X E + S^T) + Q = 0` for the stabilizing `X`.
- Returns `{ X, K, L }`, where `K = R^-1 (B^T X E + S^T)` and `L` holds the eigenvalues of the pencil `(A + G X E - B K, E)`.
- `R` defaults to the identity, `S` and `G` to zero, and `E` to the identity; pass `null` to keep a default.
- The method is the ordered Schur form of the Hamiltonian with Newton refinement.

## Examples

### Basic Examples

```ts
const r = icare(
  [
    [0, 1],
    [0, 0],
  ],
  [[0], [1]],
  [
    [1, 0],
    [0, 1],
  ],
  [[1]]
);
Math.round(r.K[0][0] * 1e6) / 1e6; // => 1
Math.round(r.K[0][1] * 1e6) / 1e6; // => 1.732051
```

## See Also

[`idare`](idare.md), [`lqr`](../l-m/lqr.md), [`gcare`](../e-h/gcare.md).
