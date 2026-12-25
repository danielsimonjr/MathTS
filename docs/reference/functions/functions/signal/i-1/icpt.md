# icpt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
icpt(coeffs: unknown, originalLength?: number): number[]
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`ifsst`](ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Inverse local cosine packet transform.

## Details

- `icpt(coeffs, originalLength?)` inverts `cpt` block for block and trims the zero padding with `originalLength` (the length it fills with the last block, when given).
- The result is the real signal.

## Examples

### Basic Examples

```ts
const c = cpt([1, 2, 3, 4], { blockSize: 2 });
icpt(c, 4); // => [1, 2, 3, 4]
```

## See Also

[`cpt`](../c-2/cpt.md) is the forward transform.
