# xperm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
xperm(sys: LtiModelInput, order: readonly number[]): StateSpaceModel
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md)
<!-- END GENERATED -->

Reorder the states of a state-space model.

## Details

- `order` is a permutation of `0 .. n-1`, where new state `i` is old state `order[i]`.
- The state names follow their states.
- Swapping two states transposes the corresponding rows and columns of `A`.
- A record or model is converted to state space first.

## Examples

### Basic Examples

```ts
xperm(
  ss(
    [
      [1, 2],
      [3, 4],
    ],
    [[5], [6]],
    [[7, 8]],
    [[0]]
  ),
  [1, 0]
).A; // => [[4,3],[2,1]]
```

## See Also

[`ss2ss`](../s-1/ss2ss.md), [`canon`](../a-c/canon.md), [`augstate`](../a-c/augstate.md).
