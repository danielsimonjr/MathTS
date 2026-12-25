# cont2discrete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cont2discrete(sys: { [Key in keyof StateSpace]: NativeMatrixInput<StateSpace[Key]> }, dt: number, method: DiscretizeMethod = 'zoh'): StateSpace
```

**See Also:** [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

Discretize a continuous state-space system.

## Details

- `cont2discrete(sys, dt, method?)` converts `{ A, B, C, D }` to discrete time at the sample period `dt`.
- `method` is `'zoh'` (default, the exact zero-order hold), `'foh'` or `'bilinear'`.

## Examples

### Basic Examples

```ts
const d = cont2discrete({ A: [[1]], B: [[1]], C: [[1]], D: [[0]] }, 0.5);
d.A; // => [[1.648721270700129]]
```

## See Also

[`bilinearZpk`](../b-1/bilinearZpk.md) is the transfer-function form of the `'bilinear'` method.
