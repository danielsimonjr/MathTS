# statespace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/mathcad-ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/mathcad-ode.ts)

**Surfaces:** functions export

**Usage**

```ts
statespace(AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]> | ScientificVector, CInput: NativeMatrixInput<number[][]> | ScientificVector, DInput: NativeMatrixInput<number[][]> | number, uInput: StateSpaceInputForcing, tspanInput: ScientificVector, x0Input?: ScientificVector, options?: StateSpaceOptions): StateSpaceSolution
```

**See Also:** [`Stiffb`](../s-1/Stiffb.md) · [`Stiffr`](../s-1/Stiffr.md) · [`sbval`](../s-1/sbval.md)
<!-- END GENERATED -->

Exact linear state-space ODE solver.

## Details

- `statespace(A, B, C, D, u, tspan, x0?, options?)` integrates `x' = A x + B u(t)`, `y = C x + D u` exactly by the Van Loan block exponential — zero, constant or zero-order-hold inputs propagate through `exp([[A, B], [0, 0]] dt)`, sampled arrays take the piecewise-linear first-order hold matching `scipy.signal.lsim`, and a callable input rides a Legendre quadrature over `exp(A dt)`; stiff `A` stays stable.
- The result `{ t, x, y, u, A, B, C, D }` reports the trajectory; the span takes an explicit grid too.

## Examples

### Basic Examples

A unit input through a two-state system:

```ts
const r = statespace(
  [
    [0, 1],
    [1, 0],
  ],
  [[0], [1]],
  [1, 0],
  0,
  1,
  [0, 1],
  [0.5, 0]
);
r.y.at(-1)[0]; // => 1.3146209522228678
r.t.at(-1); // => 1
```

## See Also

[`matrixExpm`](../../typed/m-1/matrixExpm.md)-style kernels ride under this, and `stiffb` treats nonlinear stiff systems.
