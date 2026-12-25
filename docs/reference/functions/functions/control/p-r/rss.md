# rss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
rss(n = 1, p = 1, m = 1, options: RandomModelOptions = {}): StateSpaceModel
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](prescale.md)
<!-- END GENERATED -->

Random stable continuous-time state-space model.

## Details

- The poles are a mix of real modes and complex pairs in the open left half-plane, mixed by a random orthogonal basis.
- `n`, `p` and `m` are the state, output and input counts, each defaulting to `1`.
- `options.seed` makes the draw repeatable, and `options.strictlyProper` zeroes the feedthrough.
- The random stream is our own, so the matrices do not reproduce MATLAB draws.

## Examples

### Basic Examples

```ts
rss(3, 2, 1, { seed: 7 }).states; // => 3
rss(3, 2, 1, { seed: 7 }).outputs; // => 2
```

## See Also

[`drss`](../d/drss.md), [`esort`](../e-h/esort.md), [`ss`](../s-1/ss.md).
