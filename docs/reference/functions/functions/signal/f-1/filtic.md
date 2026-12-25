# filtic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
filtic(b: Vec, a: Vec, y: Vec, x?: Vec): number[]
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Initial state of `lfilter` from past samples.

## Details

- `filtic(b, a, y, x?)` computes the direct-form II transposed delay state from past outputs `y` and optional past inputs `x`, most-recent first, matching MATLAB `filtic` and `scipy.signal.lfiltic`.
- The denominator must be non-empty with `a[0] !== 0`; the state has the length `max(len(a), len(b)) - 1`.

## Examples

### Basic Examples

```ts
filtic([1], [1, -0.5], [3]); // => [1.5]
```

## See Also

[`lfilter`](../l/lfilter.md) takes the state as its fourth argument, and [`lfiltic`](../l/lfiltic.md) is the alias by the SciPy name.
