# dlsim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
dlsim(system: LtiModelInput, u: ControlVectorInput | readonly (readonly number[])[], t?: ControlVectorInput, x0?: ControlVectorInput): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](dimpulse.md) · [`dstep`](dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Discrete-time response to an arbitrary input trajectory.

## Details

- `u` is a flat array for a single-input model, or an `N x inputs` matrix for a multi-input model.
- The time vector is optional and defaults to `0, dt, ..., (N-1) dt`.
- Returns `{ t, y, x }`.
- A continuous-time model throws `RangeError`.

## Examples

### Basic Examples

```ts
dlsim(dlti([0.5], [1, -0.5], { dt: 0.1 }), [1, 0, 0]).y.length; // => 3
```

## See Also

[`dstep`](dstep.md), [`lsim`](../l-m/lsim.md), [`dlti`](dlti.md).
