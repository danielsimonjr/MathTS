# cceps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
cceps(x: unknown, n?: number): CcepsResult
```

**See Also:** [`ccepstrum`](ccepstrum.md) · [`cepstrogramArray`](cepstrogramArray.md) · [`cepstrum`](cepstrum.md) · [`cepstrumArray`](cepstrumArray.md) · [`icceps`](../i-1/icceps.md) · [`rceps`](../r-1/rceps.md)
<!-- END GENERATED -->

Complex cepstrum of a real signal.

## Details

- `cceps(x, n?)` takes the complex logarithm of the transform of the real signal `x` after it removes the integer circular sample delay `nd` estimated from the unwrapped phase, so the phase stays continuous and odd-symmetric (MATLAB `cceps`).
- The optional `n` zero-pads the transform.
- The result is `{ xhat, nd }`; `icceps` reads it back.

## Examples

### Basic Examples

```ts
const c = cceps([1, 2, 3, 4]);
c.nd; // => -1
```

### Properties & Relations

```ts
const c = cceps([1, 2, 3, 4]);
icceps(c.xhat, c.nd); // => [1, 2, 3, 4]
```

## See Also

[`icceps`](../i-1/icceps.md) inverts it, and [`rceps`](../r-1/rceps.md) is the real cepstrum.
