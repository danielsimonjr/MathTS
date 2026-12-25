# imp2exp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
imp2exp(A: ControlMatrixInput, yidx: readonly number[], uidx: readonly number[]): number[][]
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Convert implicit linear relations into an explicit gain.

## Details

- For `A z = 0` the call returns the matrix `B` with `z(y) = B z(u)`.
- `yidx` and `uidx` are zero-based columns of `A`, the outputs and the inputs.
- When the relations outnumber the outputs, `B` is the least-squares solution.
- The result has one row per output column and one column per input column.

## Examples

### Basic Examples

```ts
imp2exp(
  [
    [1, -1, 7],
    [0, 1, 2],
  ],
  [0, 1],
  [2]
); // => [[-9],[-2]]
```

## See Also

[`ss2ss`](../s-1/ss2ss.md), [`prescale`](../p-r/prescale.md), [`connect`](../a-c/connect.md).
