# ss2ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
ss2ss(sys: LtiModelInput, T: ControlMatrixInput): StateSpaceModel
```

**See Also:** [`augstate`](../a-c/augstate.md) · [`canon`](../a-c/canon.md) · [`compreal`](../a-c/compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md)
<!-- END GENERATED -->

State-coordinate transformation `x_new = T x`.

## Details

- Returns the model `(T A T^-1, T B, C T^-1, D)`.
- `T` must be a nonsingular square matrix of the state order.
- A record or model is converted to state space first.
- Scaling by two doubles `B`, because the new state is twice the old one.

## Examples

### Basic Examples

```ts
ss2ss(ss([[-1]], [[1]], [[1]], [[0]]), [[2]]).B; // => [[2]]
```

## See Also

[`xperm`](../t-z/xperm.md), [`canon`](../a-c/canon.md), [`prescale`](../p-r/prescale.md).
