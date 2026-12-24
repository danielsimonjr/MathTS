# rat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/rationals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/rationals.ts)

**Surfaces:** functions export

**Usage**

```ts
rat(x: number, tol?: number): RatResult
```

**See Also:** [`fromContinuedFraction`](../f-h/fromContinuedFraction.md) · [`rationalApproximation`](rationalApproximation.md) · [`rats`](rats.md)
<!-- END GENERATED -->

Approximate a real number by a rational and show its continued-fraction expression.

## Details

- `rat(x, tol)` returns `{ n, d, terms, expression }`, where `n/d` approximates `x` within the tolerance.
- The default tolerance is `1e-6 · |x|`, or `1e-6` for zero; the algorithm is the MATLAB rounding continued fraction.
- `NaN` gives `0/0` and infinities give `±1/0`; a negative or `NaN` tolerance throws `RangeError`.

## Examples

### Basic Examples

```ts
rat(Math.PI, 1e-6); // => {"n":355,"d":113,"terms":[3,7,16],"expression":"3 + 1/(7 + 1/(16))"}
rat(0); // => {"n":0,"d":1,"terms":[0],"expression":"0"}
```

### Scope

```ts
rat(-Math.PI, 1e-6).n; // => -355
rat(Infinity).expression; // => "1/0"
```

## See Also

[`rats`](rats.md) for fixed-width formatting of rational approximations and [`rationalApproximation`](rationalApproximation.md) for the Wolfram `Rationalize` semantics.
