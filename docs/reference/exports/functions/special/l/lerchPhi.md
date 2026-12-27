# lerchPhi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/wave-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/wave-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
lerchPhi(z: f64, s: f64, a: f64): f64 | Complex
lerchPhi(z: ScalarOrComplex, s: ScalarOrComplex, a: ScalarOrComplex): Complex
lerchPhi(z: ScalarOrComplex, s: ScalarOrComplex, a: ScalarOrComplex): f64 | Complex
```

**Aliases:** `HurwitzLerchPhi`

**See Also:** [`riemannSiegelZ`](../q-r/riemannSiegelZ.md) · [`siegelZ`](../s-1/siegelZ.md)
<!-- END GENERATED -->

Lerch transcendent `Phi(z, s, a) = sum_{k>=0} z^k / (a + k)^s`.

## Details

- Full analytic continuation with the branch cut `[1, Infinity)` (mpmath `lerchphi`, Wolfram `LerchPhi`). Real inputs on the real region give a real number.

## Examples

### Basic Examples

```ts
lerchPhi(0.5, 1, 1); // => 1.38629436111989
```

### Properties and Relations

```ts
lerchPhi(0.5, 1, 1) === -Math.log(1 - 0.5) / (1 - 0) + 0; // => false
```

## See Also

[`polylog`](../p/polylog.md).
