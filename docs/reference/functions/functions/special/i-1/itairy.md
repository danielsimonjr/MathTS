# itairy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
itairy(x: number): [number, number, number, number]
```

**See Also:** [`it2i0k0`](it2i0k0.md) · [`it2j0y0`](it2j0y0.md) · [`it2struve0`](it2struve0.md) · [`iti0k0`](iti0k0.md) · [`itj0y0`](itj0y0.md) · [`itmodstruve0`](../i-2/itmodstruve0.md) · [`itstruve0`](../i-2/itstruve0.md)
<!-- END GENERATED -->

Integrals of the Airy functions over `(0, x)`.

## Details

- Returns the four values `[\u222b_0^x Ai(t) dt, \u222b_0^x Bi(t) dt, \u222b_0^x Ai(-t) dt, \u222b_0^x Bi(-t) dt]`, the SciPy `itairy(x)` quadruple.
- For `|x| < 2.2` four Maclaurin series of the DLMF 9.4.1-9.4.4 type give every value; above, the tails turn into the decaying `K_{1/3}` tail at `zeta = (2/3) x^{3/2}`.
- `x < 0` reuses the call at `|x|` with the pair swapped and negated; `x = Infinity` gives `[1/3, Infinity, 2/3, 0]`.

## Examples

### Basic Examples

```ts
itairy(1)[0]; // => 0.23631734191711007
itairy(1)[1]; // => 0.8727691167380084
```

### Scope

```ts
itairy(1)[2]; // => 0.4656739834670688
itairy(1)[3]; // => 0.37300500963429534
```

## See Also

[`AiryAiZero`](../a/AiryAiZero.md), [`itj0y0`](itj0y0.md).
