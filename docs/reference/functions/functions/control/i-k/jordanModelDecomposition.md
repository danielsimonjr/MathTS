# jordanModelDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
jordanModelDecomposition(sys: LtiModelInput): ModelDecomposition
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`internallyBalancedDecomposition`](internallyBalancedDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](../n-o/observableDecomposition.md) · [`observableModelQ`](../n-o/observableModelQ.md) · [`outputControllabilityMatrix`](../n-o/outputControllabilityMatrix.md) · [`outputControllableModelQ`](../n-o/outputControllableModelQ.md)
<!-- END GENERATED -->

Jordan (modal) form of a state-space model.

## Details

- A real eigenvalue gives a Jordan block, and a simple complex pair `sigma +/- j omega` gives the real block `[sigma omega; -omega sigma]`, so the model stays real.
- Returns `{ P, sys }` with `sys.A = P^-1 A P`.
- A repeated and defective complex pair throws `RangeError`.
- The model with poles `-2` and `-1` diagonalizes to `diag(-2, -1)`.

## Examples

### Basic Examples

```ts
jordanModelDecomposition(
  ss(
    [
      [0, 1],
      [-2, -3],
    ],
    [[0], [1]],
    [[1, 0]],
    [[0]]
  )
).sys.A; // => [[-2,0],[0,-1]]
```

## See Also

[`modalreal`](../l-m/modalreal.md), [`internallyBalancedDecomposition`](internallyBalancedDecomposition.md), [`canon`](../a-c/canon.md).
