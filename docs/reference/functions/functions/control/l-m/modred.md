# modred

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
modred(sys: LtiModelInput, elim: readonly number[], method: StateEliminationMethod = 'matchdc'): StateSpaceModel
```

**See Also:** [`balreal`](../a-c/balreal.md) · [`balred`](../a-c/balred.md) · [`ctrbf`](../a-c/ctrbf.md) · [`minreal`](minreal.md) · [`obsvf`](../n-o/obsvf.md) · [`sminreal`](../s-1/sminreal.md)
<!-- END GENERATED -->

Eliminate chosen states from a state-space model.

## Details

- `'matchdc'` (default) holds the eliminated states at steady state, which keeps the DC gain; `'truncate'` drops them.
- `elim` lists the zero-based indices of the states to remove.
- The remaining states and the transfer function follow from the chosen method.
- Eliminating a fast state of `1/(s+1) + 1/(s+10)` keeps a feedthrough of `1`.

## Examples

### Basic Examples

```ts
modred(
  ss(
    [
      [-1, 0],
      [0, -10],
    ],
    [[1], [10]],
    [[1, 1]],
    [[0]]
  ),
  [1]
).D; // => [[1]]
```

## See Also

[`balred`](../a-c/balred.md), [`minreal`](minreal.md), [`sminreal`](../s-1/sminreal.md).
