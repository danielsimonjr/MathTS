# lsim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
lsim(system: LtiModelInput, u: ControlVectorInput | readonly (readonly number[])[], t?: ControlVectorInput, x0?: ControlVectorInput, opts?: LsimOptions): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsiminfo`](lsiminfo.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Time-domain response to an arbitrary input trajectory.

## Details

- `u` is a flat array for a single-input model, or an `N x inputs` matrix for a multi-input model.
- The time vector is required for a continuous model and optional for a discrete one.
- A continuous simulation uses an exact first-order hold by default, and `opts.interp: false` selects an exact zero-order hold.
- Transport delays are exact, and the input is zero before `t[0]` with the state held at `x0`.
- Returns `{ t, y, x }`.

## Examples

### Basic Examples

```ts
const r = lsim(tf([1], [1, 1]), [0, 0.5, 1], [0, 0.5, 1]);
r.y.length; // => 3
Math.round(r.y[1] * 1e6) / 1e6; // => 0.106531
```

## See Also

[`step`](../s-1/step.md), [`lsiminfo`](lsiminfo.md), [`stateResponse`](../s-1/stateResponse.md), [`dlsim`](../d/dlsim.md).
