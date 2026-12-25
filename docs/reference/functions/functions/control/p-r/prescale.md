# prescale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
prescale(sys: LtiModelInput): PrescaleResult
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`rss`](rss.md)
<!-- END GENERATED -->

Scale the states of a model to improve numerical accuracy.

## Details

- Powers of two equalize the row and column norms of `[A B; C 0]` for every state, which is the balancing of SLICOT `TB01ID`.
- The transfer function does not change, and the scaling itself causes no rounding.
- Returns `{ sys, SL, SR }` with `A_scaled = diag(SL) A diag(SR)`.
- A record or model is converted to state space first.

## Examples

### Basic Examples

```ts
const r = prescale(
  ss(
    [
      [-1, 1e6],
      [1e-6, -2],
    ],
    [[1e3], [1e-3]],
    [[1, 0]],
    [[0]]
  )
);
r.SL.length; // => 2
```

## See Also

[`ss2ss`](../s-1/ss2ss.md), [`canon`](../a-c/canon.md), [`modalreal`](../l-m/modalreal.md).
