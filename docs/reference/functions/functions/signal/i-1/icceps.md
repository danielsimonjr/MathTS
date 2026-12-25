# icceps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
icceps(xhat: unknown, nd: number = 0): number[]
```

**See Also:** [`cceps`](../c-1/cceps.md) · [`ccepstrum`](../c-1/ccepstrum.md) · [`cepstrogramArray`](../c-1/cepstrogramArray.md) · [`cepstrum`](../c-1/cepstrum.md) · [`cepstrumArray`](../c-1/cepstrumArray.md) · [`rceps`](../r-1/rceps.md)
<!-- END GENERATED -->

Inverse complex cepstrum.

## Details

- `icceps(xhat, nd?)` rebuilds the signal from the complex cepstrum `xhat` and the circular delay `nd` that `cceps` returned (default 0).

## Examples

### Basic Examples

```ts
const c = cceps([1, 2, 3, 4]);
icceps(c.xhat, c.nd); // => [1, 2, 3, 4]
```

## See Also

[`cceps`](../c-1/cceps.md) is the forward transform.
