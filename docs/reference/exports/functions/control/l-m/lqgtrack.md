# lqgtrack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/estimation-regulation/regulators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/estimation-regulation/regulators.ts)

**Surfaces:** functions export

**Usage**

```ts
lqgtrack(kest: LtiModelInput, K: ControlMatrixInput, structure: ServoStructure = '2dof'): StateSpaceModel
```

**See Also:** [`estim`](../e-h/estim.md) · [`kalman`](../i-k/kalman.md) · [`kalmd`](../i-k/kalmd.md) · [`lqg`](lqg.md) · [`lqgreg`](lqgreg.md) · [`lqi`](lqi.md) · [`lqrd`](lqrd.md) · [`lqry`](lqry.md)
<!-- END GENERATED -->

LQG servo controller with integral action.

## Details

- Combines an estimator with the gain `K = [Kx, Ki]` of [`lqi`](lqi.md), so `u = -Kx xhat - Ki xi` and `xi` integrates `r - y`.
- `structure` is `'2dof'` (default), which takes the inputs `[r; y]`, or `'1dof'`, which takes `e = r - y`.
- Close the loop with positive feedback on `y`.
- `K` must hold one column per state and per measured output, or the call throws.

## Examples

### Basic Examples

```ts
const p1 = ss([[-1]], [[1]], [[1]], [[0]]);
const p2 = ss([[-1]], [[1, 1]], [[1]], [[0, 0]]);
const kest = kalman(p2, [[1]], [[1]]).kest;
lqgtrack(
  kest,
  lqi(
    p1,
    [
      [1, 0],
      [0, 1],
    ],
    1
  ).K
).inputs; // => 2
```

## See Also

[`lqi`](lqi.md), [`lqgreg`](lqgreg.md), [`lqg`](lqg.md).
