# drss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
drss(n = 1, p = 1, m = 1, options: RandomModelOptions = {}): StateSpaceModel
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`dsort`](dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Random stable discrete-time state-space model.

## Details

- Every pole lies inside the disk of radius `0.99`, and the sample time is `1`.
- `n`, `p` and `m` are the state, output and input counts, each defaulting to `1`.
- `options.seed` makes the draw repeatable, and `options.strictlyProper` zeroes the feedthrough.
- The random stream is our own, so the matrices do not reproduce MATLAB draws.

## Examples

### Basic Examples

```ts
drss(3, 2, 1, { seed: 7 }).dt; // => 1
drss(3, 2, 1, { seed: 7 }).states; // => 3
```

## See Also

[`rss`](../p-r/rss.md), [`dsort`](dsort.md), [`ss`](../s-1/ss.md).
