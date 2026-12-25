# euclidfactors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/multirate/euclidfactors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/multirate/euclidfactors.ts)

**Surfaces:** functions export

**Usage**

```ts
euclidfactors(l: number, m: number): EuclidFactors
```

<!-- END GENERATED -->

Euclidean factors of a rate converter.

## Details

- `euclidfactors(l, m)` returns `{ l0, m0 }`: the smallest integers with `l0 · l - m0 · m = -1`, from the extended Euclidean algorithm (MATLAB `euclidfactors`).
- Delays of `l0` and `m0` samples let a polyphase rate converter run its branches at the lowest rate.

## Examples

### Basic Examples

```ts
euclidfactors(3, 5); // => { l0: 3, m0: 2 }
```

## See Also

[`upfirdn`](../u-v/upfirdn.md) is the converter whose phases these delays align.
