# principalValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/contour-and-principal-value.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/contour-and-principal-value.ts)

**Surfaces:** functions export

**Usage**

```ts
principalValue(f: (x: number) => number, a: number, b: number, poles: number | readonly number[], options: SingularIntegralOptions = {}): PrincipalValueResult
```

**See Also:** [`NContourIntegrate`](../n/NContourIntegrate.md)
<!-- END GENERATED -->

Cauchy principal value of an integrand with poles (Wolfram `PrincipalValue`).

## Details

- `principalValue(f, a, b, poles, options?)` integrates the real integrand over `[a, b]`, pairing the evaluations `f(c + t) + f(c - t)` around each interior pole so the odd singularity cancels; both-infinite limits pair the tails as the symmetric limit.
- The result `{ value, converged }` carries the estimate; the pole argument names the interior points, one or a list.

## Examples

### Basic Examples

The even-pole-paired integral of `1/x` over `[-1, 2]` is `ln 2`:

```ts
principalValue((x) => 1 / x, -1, 2, 0).value; // => 0.6931471805599454
```

## See Also

[`NContourIntegrate`](../n/NContourIntegrate.md) treats complex poles on contours, and [`quadgk`](../q/quadgk.md) is the pole-free adaptive form.
