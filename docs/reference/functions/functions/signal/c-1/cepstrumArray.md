# cepstrumArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
cepstrumArray(x: unknown, kind: CepstrumKind = 'power'): number[]
```

**See Also:** [`cceps`](cceps.md) · [`ccepstrum`](ccepstrum.md) · [`cepstrogramArray`](cepstrogramArray.md) · [`cepstrum`](cepstrum.md) · [`icceps`](../i-1/icceps.md) · [`rceps`](../r-1/rceps.md)
<!-- END GENERATED -->

Cepstrum array of the Wolfram Language.

## Details

- `cepstrumArray(x, kind?)` computes one cepstrum sample for the data.
- `kind` is `'power'` (default, `|IFFT(log(|FFT(x)|²))|²`), `'real'` (the real cepstrum of `rceps`) or `'complex'` (the `xhat` of `cceps`).

## Examples

### Basic Examples

```ts
cepstrumArray([1, 2, 3, 4]).length; // => 4
```

## See Also

[`cepstrogramArray`](cepstrogramArray.md) frames the same computation.
