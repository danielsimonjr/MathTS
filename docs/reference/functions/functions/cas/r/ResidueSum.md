# ResidueSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/residue-sum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/residue-sum.ts)

**Surfaces:** functions export

**Usage**

```ts
ResidueSum(f: string | ((z: Complex) => Complex | number), options: ResidueSumOptions = {}): Complex
```

<!-- END GENERATED -->

The sum of the residues of f at its poles.

## Details

- `ResidueSum(f, options?)` sums the residues of `f` at its poles in the finite plane, or in a region.
- A rational expression without a region gives the sum from its exact remainder (no root finding); with a region it uses the roots of its square-free denominator. Every other `f` needs the list of its poles.
- `options` carries `variable`, `region` (a predicate on the pole) and `poles` (a list of poles).
- Returns a Complex number (the result can hold `i`).

## Examples

### Basic Examples

```ts
ResidueSum('(3*z+1)/(z^2-1)').re; // => 3
```

### Possible Issues

The sum of a region with floating roots carries small numerical noise in the real part:

```ts
ResidueSum('1/(z^2+1)', { region: (p) => p.im > 0 }).im; // => -0.5000000000000003
```

## See Also

[`contourIntegrate`](../c-2/contourIntegrate.md), [`poles`](../p-q/poles.md), [`symbolicPrincipalValue`](../s-3/symbolicPrincipalValue.md).
