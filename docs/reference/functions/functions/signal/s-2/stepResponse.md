# stepResponse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
stepResponse(a: number[], b: number[], n: number): number[]
stepResponse(a: VectorMatrix, b: VectorMatrix | Vec, n: number): OutputMatrix
stepResponse(a: Vec, b: VectorMatrix, n: number): OutputMatrix
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](../i-1/iirNotch.md) · [`iirPeak`](../i-1/iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](ss2tf.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

Step response of a fixed length.

## Details

- `stepResponse(b, a, n)` returns the first `n` samples of the response to the unit step.

## Examples

### Basic Examples

```ts
stepResponse([1], [1, -0.5], 3); // => [1, 1.5, 1.75]
```

## See Also

[`stepz`](stepz.md) chooses the length itself.
