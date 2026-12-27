# tf2zpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tf2zpk(b: Vec | VectorMatrix, a: Vec | VectorMatrix): { z: ComplexNumber[]; p: ComplexNumber[]; k: number; }
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2ss`](tf2ss.md)
<!-- END GENERATED -->

Transfer function to zeros, poles and gain.

## Details

- `tf2zpk(b, a)` factors the polynomial pair and returns `{ z, p, k }`, with the zeros and poles sorted by real, then imaginary part (SciPy `tf2zpk`).

## Examples

### Basic Examples

Factor `(2z − 2) / (z − 0.5)`. The zero at 1 suppresses a constant input.

```ts
const f = tf2zpk([2, -2], [1, -0.5]);
f.z; // => [{ re: 1, im: 0 }]
f.p; // => [{ re: 0.5, im: 0 }]
f.k; // => 2
```

## See Also

[`sos2zp`](../s-2/sos2zp.md) factors the sections without the expansion.
