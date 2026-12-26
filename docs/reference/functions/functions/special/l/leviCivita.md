# leviCivita

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/everyday-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/everyday-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
leviCivita(first: number | readonly number[], ...rest: number[]): number
```

**See Also:** [`InverseBetaRegularized`](../i-1/InverseBetaRegularized.md) · [`InverseGammaRegularized`](../i-1/InverseGammaRegularized.md)
<!-- END GENERATED -->

Levi-Civita totally antisymmetric permutation symbol.

## Details

- `leviCivita(i, j, k)` gives `+1` for an even permutation, `-1` for an odd one and `0` when any two indices are equal. Any number of indices is accepted, variadically or as one array.
- Non-integer arguments or an empty input throw.

## Examples

### Basic Examples

```ts
leviCivita(1, 2, 3); // => 1
leviCivita(1, 3, 2); // => -1
leviCivita(1, 1, 3); // => 0
```

### Scope

```ts
leviCivita([2, 1, 3]); // => -1
```

## See Also

[`signature`](../../combinatorics/s-u/signature.md) gives the sign of a permutation.
