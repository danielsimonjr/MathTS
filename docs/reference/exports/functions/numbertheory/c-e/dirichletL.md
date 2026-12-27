# dirichletL

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/dirichlet.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/dirichlet.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletL(k: number, j: number, s: number | Complex): Complex
```

**See Also:** [`dirichletCharacter`](dirichletCharacter.md)
<!-- END GENERATED -->

Evaluate a Dirichlet L-function L(s, chi) at a real or complex point.

## Details

- `dirichletL(k, j, s)` returns `L(s, chi_{k,j}) = Σ chi(n)/n^s` with analytic continuation beyond the convergence half-plane.
- For `s ≠ 1` it uses the exact Hurwitz zeta decomposition; at `s = 1` a non-principal character uses a digamma identity.
- The modulus is at most 10,000 and `j` ranges from 1 to `eulerPhi(k)`; the principal character at `s = 1` returns `Complex(Infinity, 0)`.

## Examples

### Basic Examples

```ts
dirichletL(4, 2, 1).re; // => 0.7853981633974486
dirichletL(4, 2, 2).re; // => 0.9159655941772191
```

### Scope

```ts
dirichletL(1, 1, 2).re; // => 1.6449340668482262
dirichletL(1, 1, 1).re; // => Infinity
```

## See Also

[`dirichletCharacter`](dirichletCharacter.md) for the character values and [`eulerPhi`](../../typed/e-1/eulerPhi.md) for the character index range.
