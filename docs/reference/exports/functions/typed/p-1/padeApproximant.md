# padeApproximant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export

**Usage**

```ts
padeApproximant(coeffs: ScientificVector, m: i32, n: i32): { num: number[]; den: number[] }
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`linprog`](../l-3/linprog.md) · [`nullspace`](../n-2/nullspace.md) · [`quadprog`](../q/quadprog.md) · [`rank`](../r-1/rank.md) · [`residue`](../r-1/residue.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Pade approximant `[m/n]` of a power series.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Series coefficients (ascending).
- `m`, `n` — Numerator and denominator degrees.
- Returns `{ num, den }`.

## Examples

### Basic Examples

```ts
padeApproximant([1, 1, 0.5], 1, 1); // => { num: [1, 0.5], den: [1, -0.5] }
```

## See Also

[`chebyshevApprox`](../c-2/chebyshevApprox.md).
