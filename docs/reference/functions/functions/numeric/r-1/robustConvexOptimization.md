# robustConvexOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/convex-optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/convex-optimization.ts)

**Surfaces:** functions export

**Usage**

```ts
robustConvexOptimization(f: RobustFunction, opts: RobustConvexOptions): RobustConvexResult
```

**Aliases:** `RobustConvexOptimization`

**See Also:** [`convexOptimization`](../c-1/convexOptimization.md) · [`parametricConvexOptimization`](../p/parametricConvexOptimization.md)
<!-- END GENERATED -->

Robust convex optimization over an uncertainty set (Wolfram `RobustConvexOptimization`).

## Details

- `robustConvexOptimization(f, opts)` minimizes the worst case of the objective `f(x, p)` over the uncertainty set of `p`, with every constraint `g(x, p) <= 0` holding for all `p`; the exchange method solves sample members, adds each function's worst parameter at the solution, and repeats until nothing is violated.
- The worst case is exact when each function is convex in `p` over a box, polytope or finite set, or concave in `p` over any set; linear in `p` always suffices.
- `opts.uncertainty` names the set (`{ kind: 'box' | 'polytope' | 'finite', ... }`), and the constraints, start and tolerances ride on `opts` as in `convexOptimization`.

## Examples

### Basic Examples

Maximize `x` under `p * x <= 1` for all `p` in `[1, 2]`, which lands at the worst-case edge:

```ts
const r = robustConvexOptimization((x) => -x[0], {
  constraints: [(x, p) => p[0] * x[0] - 1],
  uncertainty: { kind: 'box', lb: [1], ub: [2] },
  x0: [0],
});
r.x; // => [0.5]
```

## See Also

[`convexOptimization`](../c-1/convexOptimization.md) solves the certain problem, and [`parametricConvexOptimization`](../p/parametricConvexOptimization.md) maps parameters instead of hedging them.
