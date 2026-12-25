# DiscreteChirpZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms/chirp-spiral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms/chirp-spiral.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteChirpZTransform(data: unknown, options: ChirpSpiralOptions = {}): { re: number[]; im: number[] }
```

<!-- END GENERATED -->

Discrete chirp z-transform.

## Details

- `DiscreteChirpZTransform(data, options?)` evaluates `X(z) = Σ x[k] z^-k` at the points `z_j = start · ratio^-j`, the convention of `scipy.signal.czt`; the defaults give the discrete Fourier transform.
- The result is `{ re, im }`.

## Examples

### Basic Examples

```ts
DiscreteChirpZTransform([1, 2, 3, 4]); // => { re: [10, -2, -2, -2], im: [0, 2, 0, -2] }
```

## See Also

[`czt`](../c-3/czt.md) is the same transform under the SciPy call form.
