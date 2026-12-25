# chebyshevApprox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chebyshevApprox(f: (x: f64) => f64, a: f64, b: f64, n: i32 = 10): (x: f64) => f64
```

**See Also:** [`linprog`](../l-3/linprog.md) · [`nullspace`](../n-2/nullspace.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`quadprog`](../q/quadprog.md) · [`rank`](../r-1/rank.md) · [`residue`](../r-1/residue.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Chebyshev interpolant of a function on an interval, returned as an evaluator.

## Details

- `f` — Function to approximate.
- `a`, `b` — Interval.
- `n` — Degree (default 10).

## Examples

### Basic Examples

```ts
chebyshevApprox((x) => x * x, 0, 1, 5)(0.5); // => 0.25
```

## See Also

[`chebyshevFit`](chebyshevFit.md) fits data instead of a function.
