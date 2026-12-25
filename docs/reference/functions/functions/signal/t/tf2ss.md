# tf2ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tf2ss(b: Vec | VectorMatrix, a: Vec | VectorMatrix): StateSpace
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2zpk`](tf2zpk.md)
<!-- END GENERATED -->

Transfer function to a controllable state space.

## Details

- `tf2ss(b, a)` builds the controllable-canonical realization `{ A, B, C, D }` (SciPy `tf2ss`).

## Examples

### Basic Examples

```ts
tf2ss([1], [1, 3, 2]).A; // => [[-3, -2], [1, 0]]
```

## See Also

[`ss2tf`](../s-2/ss2tf.md) is the inverse direction.
