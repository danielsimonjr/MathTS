# stabsep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/separation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/separation.ts)

**Surfaces:** functions export

**Usage**

```ts
stabsep(sys: LtiModelInput, options: StabsepOptions = {}): StabsepResult
```

**See Also:** [`freqsep`](../e-h/freqsep.md) · [`modalsep`](../l-m/modalsep.md) · [`modsep`](../l-m/modsep.md)
<!-- END GENERATED -->

Stable and unstable additive decomposition of a model.

## Details

- The static gain `D` goes to the first part, so `{ stable, unstable }` adds back to the model.
- `options.offset` moves the stability boundary and defaults to `1e-8`, and `options.mode` selects how a pole near the boundary is treated.
- A pole at `+2` ends up alone in the unstable part.
- [`freqsep`](../e-h/freqsep.md) splits by frequency instead.

## Examples

### Basic Examples

```ts
stabsep(
  ss(
    [
      [-1, 0],
      [0, 2],
    ],
    [[1], [1]],
    [[1, 1]],
    [[0]]
  )
).unstable.A; // => [[2]]
```

## See Also

[`freqsep`](../e-h/freqsep.md), [`modalsep`](../l-m/modalsep.md), [`isStableSystem`](../i-k/isStableSystem.md).
