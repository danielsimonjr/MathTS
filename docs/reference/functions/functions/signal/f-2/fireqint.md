# fireqint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/nyquist-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/nyquist-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
fireqint(n: FirOrder, l: number, alpha: number, opts?: FireqintOptions): EquirippleFir
```

**See Also:** [`firhalfband`](firhalfband.md) · [`firnyquist`](firnyquist.md) · [`firpr2chfb`](firpr2chfb.md)
<!-- END GENERATED -->

Equiripple interpolator FIR.

## Details

- `fireqint(n, l, alpha, opts?)` designs the equiripple filter with the passband gain `l`; it stops only the images of the input spectrum and leaves the bands between them free (MATLAB `fireqint`).
- The result is `{ h, order, ripples }`.

## Examples

### Basic Examples

```ts
fireqint(12, 3, 0.9).h.length; // => 13
```

## See Also

[`firnyquist`](../f-2/firnyquist.md) designs the Nyquist interpolator instead.
