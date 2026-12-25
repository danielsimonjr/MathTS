# diric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
diric(x: number, n: number): number
diric(x: RealSeq, n: number): number[]
diric(x: number | RealSeq, n: number): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Dirichlet (periodic sinc) function.

## Details

- `diric(x, n)` computes `sin(n x / 2) / (n sin(x / 2))`, the periodic form of `sinc`, for a positive integer order `n`.
- The removable singularities at `x = 2πk` evaluate analytically as `(-1)^(k (n - 1))`.
- A scalar or a vector in, the same shape out; a non-finite value gives `NaN`.

## Examples

### Basic Examples

```ts
diric([0, Math.PI, 2 * Math.PI], 4); // => [1, 0, -1]
```

### Scope

```ts
diric(0, 4); // => 1
```

## See Also

[`pulstran`](../p-2/pulstran.md) can use it as a sampled prototype.
