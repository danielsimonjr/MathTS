# ssdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
ssdata(sys: LtiModelInput): SsData
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Extract the state-space matrices from any proper LTI model.

## Details

- A transfer function or a zero-pole-gain model is converted to state space first.
- Returns `{ A, B, C, D, Ts }` as fresh arrays, so a caller may change them without touching the model.
- `Ts` is `0` for a continuous-time model.
- [`abcdNormalize`](../a-c/abcdNormalize.md) fills the omitted matrices of a raw tuple.

## Examples

### Basic Examples

```ts
const d = ssdata(tf([1], [1, 1]));
d.A; // => [[-1]]
d.Ts; // => 0
```

## See Also

[`tfdata`](../t-z/tfdata.md), [`zpkdata`](../t-z/zpkdata.md), [`ss`](ss.md).
