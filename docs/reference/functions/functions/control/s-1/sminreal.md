# sminreal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
sminreal(sys: LtiModelInput): StateSpaceModel
```

**See Also:** [`balreal`](../a-c/balreal.md) · [`balred`](../a-c/balred.md) · [`ctrbf`](../a-c/ctrbf.md) · [`minreal`](../l-m/minreal.md) · [`modred`](../l-m/modred.md) · [`obsvf`](../n-o/obsvf.md)
<!-- END GENERATED -->

Structurally minimal realization.

## Details

- Removes the states that no input can reach, or that reach no output, through the non-zero pattern of `A`, `B` and `C`.
- The remaining matrix entries do not change, because no numeric cancellation happens.
- A model with one disconnected state keeps one state.
- [`minreal`](../l-m/minreal.md) also removes numerically cancelled states.

## Examples

### Basic Examples

```ts
sminreal(
  ss(
    [
      [-1, 0],
      [0, -2],
    ],
    [[1], [0]],
    [[1, 1]],
    [[0]]
  )
).states; // => 1
```

## See Also

[`minreal`](../l-m/minreal.md), [`ctrbf`](../a-c/ctrbf.md), [`obsvf`](../n-o/obsvf.md).
