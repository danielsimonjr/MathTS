# InverseBetaRegularized

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/everyday-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/everyday-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseBetaRegularized(s: number, a: number, b: number): number
InverseBetaRegularized(s: number, z0: number, a: number, b: number): number
InverseBetaRegularized(s: number, aOrZ0: number, bOrA: number, bOpt?: number): number
```

**See Also:** [`InverseGammaRegularized`](InverseGammaRegularized.md) · [`leviCivita`](../l/leviCivita.md)
<!-- END GENERATED -->

Inverse of the regularized beta function: the `z` with `I_z(a, b) = s`.

## Details

- The 3-argument form is the Mathematica `InverseBetaRegularized(s, a, b)`; the arguments are the target probability, then the two shapes.
- With a fourth argument the form is `InverseBetaRegularized(s, z0, a, b)`, the `z` with `I_z(a, b) - I_{z0}(a, b) = s`, the two-sided inverse of the cumulative beta distribution.

## Examples

### Basic Examples

```ts
InverseBetaRegularized(0.5, 2, 3); // => 0.38572756813239045
```

### Scope

```ts
InverseBetaRegularized(0.25, 0.5, 2, 3); // => 0.7304528083076343
```

## See Also

[`InverseGammaRegularized`](InverseGammaRegularized.md).
