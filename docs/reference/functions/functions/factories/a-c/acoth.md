# acoth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acoth(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
acoth(...args: unknown[]): unknown
```

**See Also:** [`acsch`](acsch.md) · [`addScalar`](addScalar.md) · [`asech`](asech.md) · [`clone`](clone.md) · [`coth`](coth.md) · [`csch`](csch.md) · [`erf`](../d-h/erf.md) · [`filter`](../d-h/filter.md)

<!-- END GENERATED -->

Inverse hyperbolic cotangent of a value.

## Details

- `acoth(x) = atanh(1/x)`. A real number with `|x| > 1` returns a real number; a number with `|x| < 1` returns a `Complex` read from the side below the cut, so the same convention as `acoth(0.5) = 0.5493... - 1.5708i` holds.
- `acoth(0)` returns `0 + i·π/2` for a positive zero from the formula side and keeps a negative zero as the real part with `predictable` off; with `config.predictable` on, a number argument returns a real number and `acoth(0)` is `NaN`.
- A `BigNumber` argument uses the decimal instance method, so `acoth(bignumber(2))` keeps the sign convention of the reference decimal library; a `Complex` argument calls the complex method, which stays finite where `1/x` would overflow.
- Matrices are not supported: this factory registers scalar signatures only, and a matrix argument throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
acoth(2); // => 0.5493061443340548
const z = acoth(0.5);
z.re; // => 0.5493061443340549
z.im; // => -1.5707963267948966
acoth(bignumber(2)).toString(); // => "0.5493061443340548456976226184612628523237452789113747258673471668"
```

The out-of-domain real result:

```ts
const z0 = acoth(0);
z0.re; // => 0
z0.im; // => 1.5707963267948966
```

## See Also

[`csch`](csch.md), [`acsch`](acsch.md) and [`asech`](asech.md) are the other reciprocal hyperbolic functions of this folder, and [`coth`](coth.md) is the forward function.
