# esort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
esort(poles: readonly ControlComplexInput[]): PoleSortResult
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Sort continuous-time poles by decreasing real part.

## Details

- Unstable poles, with a positive real part, come first.
- Returns `{ s, ndx }`: the sorted poles and their zero-based positions in the input.
- [`dsort`](../d/dsort.md) sorts discrete-time poles by magnitude instead.

## Examples

### Basic Examples

```ts
esort([-10, 1, -2]).ndx; // => [1,2,0]
```

## See Also

[`dsort`](../d/dsort.md), [`pole`](../p-r/pole.md), [`rss`](../p-r/rss.md).
