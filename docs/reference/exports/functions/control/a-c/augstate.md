# augstate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
augstate(sys: LtiModelInput): StateSpaceModel
```

**See Also:** [`canon`](canon.md) · [`compreal`](compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Append the state vector to the outputs of a model.

## Details

- The result has the outputs `[y; x]`, so `C` becomes `[C; I]` and `D` becomes `[D; 0]`.
- The added outputs take the state names.
- A record or model is converted to state space first.
- A first-order system with two outputs gains a third output equal to its state.

## Examples

### Basic Examples

```ts
const r = augstate(ss([[-1]], [[1]], [[2]], [[3]]));
r.C; // => [[2],[1]]
r.D; // => [[3],[0]]
```

## See Also

[`ss2ss`](../s-1/ss2ss.md), [`xperm`](../t-z/xperm.md), [`ss`](../s-1/ss.md).
