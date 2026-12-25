# stateResponse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
stateResponse(system: LtiModelInput, u: ControlVectorInput | readonly (readonly number[])[] | InputSignalFunction, t?: ControlVectorInput, x0?: ControlVectorInput, opts?: LsimOptions): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`step`](step.md)
<!-- END GENERATED -->

Full state trajectory of a model for a given input.

## Details

- `u` is a sampled array, or a callback `(t) => u(t)` that the simulation samples.
- A callback needs the time vector for a continuous model.
- Returns `{ t, x, y }`, with the state trajectory as an `N x states` matrix.
- `opts.interp` selects the continuous-time interpolation.

## Examples

### Basic Examples

```ts
const r = stateResponse(ss([[-1]], [[1]], [[1]], [[0]]), (t) => 1, [0, 0.5, 1]);
r.t; // => [0,0.5,1]
r.x.length; // => 3
```

## See Also

[`lsim`](../l-m/lsim.md), [`initial`](../i-k/initial.md), [`step`](step.md).
