# InverseGammaRegularized

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/everyday-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/everyday-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseGammaRegularized(a: number, s: number): number
InverseGammaRegularized(a: number, z0: number, s: number): number
InverseGammaRegularized(a: number, sOrZ0: number, sOpt?: number): number
```

**See Also:** [`InverseBetaRegularized`](InverseBetaRegularized.md) · [`leviCivita`](../l/leviCivita.md)
<!-- END GENERATED -->

Inverse of the regularized gamma tail: the `z` with `Q(a, z) = s`.

## Details

- The 2-argument form is the Mathematica `InverseGammaRegularized(a, s)`: the upper tail inverse of `GammaRegularized`, for a positive shape `a`.
- The 3-argument form is `InverseGammaRegularized(a, z0, s)`, the `z` with `Q(a, z0) - Q(a, z) = s`, the interval inverse.

## Examples

### Basic Examples

```ts
InverseGammaRegularized(2, 0.5); // => 1.6783469900166608
```

### Scope

```ts
InverseGammaRegularized(2, 0.1, 0.5); // => 1.6933256502856318
```

## See Also

[`InverseBetaRegularized`](InverseBetaRegularized.md).
