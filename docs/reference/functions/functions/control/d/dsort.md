# dsort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
dsort(poles: readonly ControlComplexInput[]): PoleSortResult
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](drss.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Sort discrete-time poles by decreasing magnitude.

## Details

- Unstable poles come first, because their magnitude exceeds one.
- Returns `{ s, ndx }`: the sorted poles and their zero-based positions in the input.
- A real or complex pole is accepted in either form.
- [`esort`](../e-h/esort.md) sorts continuous-time poles by real part.

## Examples

### Basic Examples

```ts
dsort([0.1, -2, 0.5]).ndx; // => [1,2,0]
```

## See Also

[`esort`](../e-h/esort.md), [`drss`](drss.md), [`pole`](../p-r/pole.md).
