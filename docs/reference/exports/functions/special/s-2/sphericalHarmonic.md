# sphericalHarmonic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/angular-momentum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/angular-momentum.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericalHarmonic(l: number, m: number, theta: number, phi: number): Complex
```

**See Also:** [`clebschGordan`](../c/clebschGordan.md) · [`wigner3j`](../w/wigner3j.md) · [`wigner6j`](../w/wigner6j.md)
<!-- END GENERATED -->

Normalised spherical harmonic `Y_l^m(theta, phi)` with the Condon-Shortley phase.

## Details

- `sqrt((2l+1)/(4 pi) (l-m)!/(l+m)!) P_l^m(cos theta) e^{i m phi}`; the factorial form runs up to `l + |m| = 170`, and larger degrees use a stable recurrence.

## Examples

### Basic Examples

```ts
sphericalHarmonic(0, 0, Math.PI / 2, 0).re; // => 0.28209479177387814
```

## See Also

[`sphHarmYAll`](sphHarmYAll.md).
