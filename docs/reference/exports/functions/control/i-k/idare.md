# idare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/riccati.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/riccati.ts)

**Surfaces:** functions export

**Usage**

```ts
idare(A: ControlMatrixInput, B: ControlMatrixInput, Q: WeightMatrixInput, R?: WeightMatrixInput | null, S?: ControlMatrixInput | null, E?: ControlMatrixInput | null): RiccatiResult
```

**See Also:** [`gcare`](../e-h/gcare.md) · [`gdare`](../e-h/gdare.md) · [`icare`](icare.md)
<!-- END GENERATED -->

Discrete-time algebraic Riccati equation, with the gain and the closed-loop eigenvalues.

## Details

- Solves `A^T X A - E^T X E - (A^T X B + S)(B^T X B + R)^-1 (B^T X A + S^T) + Q = 0` for the stabilizing `X`.
- Returns `{ X, K, L }`, where `K = (B^T X B + R)^-1 (B^T X A + S^T)` and `L` holds the eigenvalues of `(A - B K, E)`.
- A singular `A` is allowed; `R` defaults to the identity and `S` to zero, and `null` keeps a default.
- For scalar `A = B = Q = R = 1` the solution is the golden ratio.

## Examples

### Basic Examples

```ts
const r = idare([[1]], [[1]], [[1]], [[1]]);
Math.round(r.X[0][0] * 1e6) / 1e6; // => 1.618034
```

## See Also

[`icare`](icare.md), [`dlqr`](../d/dlqr.md), [`gdare`](../e-h/gdare.md).
