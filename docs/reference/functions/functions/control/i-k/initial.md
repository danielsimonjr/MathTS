# initial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
initial(system: LtiModelInput, x0: ControlVectorInput, optsOrT?: ControlVectorInput | Omit<TimeResponseOptions, 'x0' | 'input'>): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`impulse`](impulse.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Zero-input response from an initial state.

## Details

- `system` is a model or a `{ A, B, C, D }` record, and `x0` must match the state count.
- The third argument is a time vector or `{ t?, n? }` options.
- Returns `{ t, y, x }`; with two states the state trajectory is a two-column matrix.
- The output is driven by the decay of the initial state only, because the input stays zero.

## Examples

### Basic Examples

```ts
const r = initial(
  ss(
    [
      [-1, 0],
      [0, -2],
    ],
    [[1], [1]],
    [[1, 1]],
    [[0]]
  ),
  [1, 2],
  [0, 1, 2]
);
r.y.length; // => 3
```

## See Also

[`lsim`](../l-m/lsim.md), [`step`](../s-1/step.md), [`stateResponse`](../s-1/stateResponse.md).
