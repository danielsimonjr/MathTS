# lfiltic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
lfiltic(b: Vec, a: Vec, y: Vec, x?: Vec): number[]
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfilter`](lfilter.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Initial state of `lfilter` from past samples (SciPy name).

## Details

- `lfiltic(b, a, y, x?)` is `filtic` under the `scipy.signal.lfiltic` name: the same arguments (most-recent first) and the same state of length `max(len(a), len(b)) - 1`.

## Examples

### Basic Examples

```ts
lfiltic([1], [1, -0.5], [3]); // => [1.5]
```

## See Also

[`filtic`](../f-1/filtic.md) is the same function under the MATLAB name.
