# freqsep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/separation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/separation.ts)

**Surfaces:** functions export

**Usage**

```ts
freqsep(sys: LtiModelInput, fcut: number): FreqsepResult
```

**See Also:** [`modalsep`](../l-m/modalsep.md) · [`modsep`](../l-m/modsep.md) · [`stabsep`](../s-1/stabsep.md)
<!-- END GENERATED -->

Slow and fast additive decomposition of a model.

## Details

- Modes with a natural frequency below `fcut` rad/s go to the slow part, which also carries the static gain.
- Returns `{ slow, fast }`.
- `fcut` must be positive, or the call throws.
- A fast state at `-100` separates from a slow state at `-1` at a cutoff of `10` rad/s.

## Examples

### Basic Examples

```ts
freqsep(
  ss(
    [
      [-1, 0],
      [0, -100],
    ],
    [[1], [1]],
    [[1, 1]],
    [[0]]
  ),
  10
).slow.A; // => [[-1]]
```

## See Also

[`stabsep`](../s-1/stabsep.md), [`modalsep`](../l-m/modalsep.md), [`balred`](../a-c/balred.md).
