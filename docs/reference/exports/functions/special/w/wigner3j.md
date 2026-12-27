# wigner3j

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/angular-momentum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/angular-momentum.ts)

**Surfaces:** functions export

**Usage**

```ts
wigner3j(j1: number, j2: number, j3: number, m1: number, m2: number, m3: number): number
```

**See Also:** [`clebschGordan`](../c/clebschGordan.md) · [`sphericalHarmonic`](../s-2/sphericalHarmonic.md) · [`wigner6j`](wigner6j.md)
<!-- END GENERATED -->

Wigner 3j symbol by the Racah formula.

## Details

- The angular momenta may be integers or half-integers; non-multiples of half throw, and a selection-rule violation returns `0`.

## Examples

### Basic Examples

```ts
wigner3j(1, 1, 2, 0, 0, 0); // => 0.3651483716701107
```

### Scope

```ts
wigner3j(0.5, 0.5, 1, 0.5, -0.5, 0); // => 0.408248290463863
```

## See Also

[`wigner6j`](wigner6j.md), [`clebschGordan`](../c/clebschGordan.md).
