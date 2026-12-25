# residue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export

**Usage**

```ts
residue(numerator: ScientificVector, denominator: ScientificVector): { residues: number[]; poles: number[] }
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`linprog`](../l-3/linprog.md) · [`nullspace`](../n-2/nullspace.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`quadprog`](../q/quadprog.md) · [`rank`](rank.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Partial-fraction residues and poles of a rational function given by coefficient arrays.

## Details

- `numerator`, `denominator` — Coefficient arrays.
- Returns `{ residues, poles }`.

## Examples

### Basic Examples

```ts
residue([2], [1, -1]); // => { residues: [-2], poles: [1] }
```

## See Also

[[`apart`](../a-1/apart.md)](../a-1/apart.md) (symbolic form).
