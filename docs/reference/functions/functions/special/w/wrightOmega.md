# wrightOmega

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/faddeeva.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/faddeeva.ts)

**Surfaces:** functions export

**Usage**

```ts
wrightOmega(z: number): number
wrightOmega(z: Complex): Complex
wrightOmega(z: number | Complex): number | Complex
wrightOmega(z: number | Complex): number | Complex
```

<!-- END GENERATED -->

Wright omega function, the solution `w` of `w + ln(w) = z`.

## Details

- Real `z` gives the real root; complex `z` gives the Wright omega on the upper half-plane, with Schwarz reflection below it. The exact branch cuts `x +- i pi` for `x <= -1` return the real root of `w + ln(-w) = x`.
- The ACM TOMS Algorithm 917 initialisation is refined by a fourth-order Fritsch-Halley iteration, so the accuracy is close to machine precision on every branch.
- `z = -Infinity` gives `0`; large positive `z` approaches `z - ln z`.

## Examples

### Basic Examples

```ts
wrightOmega(0); // => 0.5671432904097838
wrightOmega(2); // => 1.5571455989976113
wrightOmega(-10); // => 0.00004539786874921538
```

### Scope

```ts
wrightOmega(new Complex(0, 1)).re; // => 0.49178217874593255
wrightOmega(new Complex(0, 1)).im; // => 0.36349143849515214
wrightOmega(new Complex(-2, 3)).re; // => -0.15594679685517196
```

## See Also

[`lambertW`](../../typed/l-2/lambertW.md) · [`exp`](../../../arithmetic/arith-dispatch/a-l/exp.md)
