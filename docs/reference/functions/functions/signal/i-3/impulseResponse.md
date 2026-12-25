# impulseResponse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
impulseResponse(a: number[], b: number[], n: number): number[]
impulseResponse(a: VectorMatrix, b: VectorMatrix | Vec, n: number): OutputMatrix
impulseResponse(a: Vec, b: VectorMatrix, n: number): OutputMatrix
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

Impulse response of a fixed length.

## Details

- `impulseResponse(b, a, n)` returns the first `n` samples of the impulse response of the transfer function, with the length fixed by the caller.

## Examples

### Basic Examples

```ts
impulseResponse([1], [1, -0.5], 3); // => [1, 0.5, 0.25]
```

## See Also

[`impz`](impz.md) chooses the length itself.
