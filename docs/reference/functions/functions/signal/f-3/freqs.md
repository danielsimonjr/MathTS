# freqs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
freqs(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix, worN: number | RealVec = 200): SystemFreqResponse & { H: Complex[] }
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqz_sos`](freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md) · [`islinphase`](../i-3/islinphase.md)
<!-- END GENERATED -->

Analog frequency response of a transfer function.

## Details

- `freqs(b, a, worN?)` evaluates `H(jw) = B(jw) / A(jw)` on a logarithmic frequency grid (200 points by default, or the given frequencies), matching `scipy.signal.freqs` and MATLAB `freqs`.
- The result is `{ h, w }`.

## Examples

### Basic Examples

```ts
freqs([1], [1, 1]).w.length; // => 200
```

## See Also

[`freqsZpk`](freqsZpk.md) takes the zero-pole-gain form.
