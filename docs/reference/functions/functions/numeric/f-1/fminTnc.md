# fminTnc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/unconstrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/unconstrained.ts)

**Surfaces:** functions export

**Usage**

```ts
fminTnc(f: (x: number[]) => number, x0: readonly number[], opts: FminTncOptions = {}): OptimizeResult
```

**See Also:** [`fminCg`](fminCg.md) · [`fminLbfgsB`](fminLbfgsB.md) · [`fminNcg`](fminNcg.md) · [`fminPowell`](fminPowell.md) · [`fminunc`](../f-2/fminunc.md)
<!-- END GENERATED -->

Truncated-Newton minimization with box constraints (SciPy `fmin_tnc`).

## Details

- `fminTnc(f, x0, opts?)` minimizes under the box `opts.bounds` with the TNC method: each Newton direction comes from an inner conjugate-gradient solve truncated at `opts.maxCGit` (default `max(1, n)`) iterations and projected into the box.
- `opts.grad` supplies an analytic gradient, `opts.xtol` (default `1e-8`) and `opts.ftol` (default `1e-10`) the tolerances, and `opts.maxiter` the budget.
- The result is an `OptimizeResult` with `fminTnc` as the method tag.

## Examples

### Basic Examples

```ts
fminTnc((x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2, [-5, -5], {
  bounds: [
    [-10, 2],
    [-2, 5],
  ],
}).x;
// => [2, -1.0000000001279818]
```

## See Also

[`fminLbfgsB`](fminLbfgsB.md) is the quasi-Newton companion on the same boxes, and [`fminNcg`](fminNcg.md) runs the unconstrained version.
