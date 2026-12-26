# clebschGordan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/angular-momentum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/angular-momentum.ts)

**Surfaces:** functions export

**Usage**

```ts
clebschGordan(j1: number, m1: number, j2: number, m2: number, J: number, M: number): number
```

**See Also:** [`sphericalHarmonic`](../s-2/sphericalHarmonic.md) · [`wigner3j`](../w/wigner3j.md) · [`wigner6j`](../w/wigner6j.md)
<!-- END GENERATED -->

Clebsch-Gordan coefficient `<j1 m1; j2 m2 | J M>`.

## Details

- The same Racah-formula engine as `wigner3j`, up to a sign and phase convention.

## Examples

### Basic Examples

```ts
clebschGordan(1, 0, 1, 0, 2, 0); // => 0.816496580927726
```

## See Also

[`wigner3j`](../w/wigner3j.md).
