# rceps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
rceps(x: unknown): RcepsResult
```

**See Also:** [`cceps`](../c-1/cceps.md) · [`ccepstrum`](../c-1/ccepstrum.md) · [`cepstrogramArray`](../c-1/cepstrogramArray.md) · [`cepstrum`](../c-1/cepstrum.md) · [`cepstrumArray`](../c-1/cepstrumArray.md) · [`icceps`](../i-1/icceps.md)
<!-- END GENERATED -->

Real cepstrum and minimum-phase reconstruction.

## Details

- `rceps(x)` returns `{ y, ym }` for the real signal `x`.
- `y = Re(IFFT(log(|FFT(x)|)))` is the real cepstrum; `ym = Re(IFFT(exp(FFT(y · w))))` with the causal minimum-phase lifter window `w` is the reconstruction, matching MATLAB `rceps`.

## Examples

### Basic Examples

```ts
rceps([1, 2, 3, 4]).y; // => [1.2687934538084569, 0.4023594781085251, 0.22907268296853878, 0.4023594781085251]
```

## See Also

[`cepstrum`](../c-1/cepstrum.md) is the plain form, and [`cceps`](../c-1/cceps.md) the complex one.
