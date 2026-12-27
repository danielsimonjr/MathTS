# wigner6j

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/angular-momentum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/angular-momentum.ts)

**Surfaces:** functions export

**Usage**

```ts
wigner6j(j1: number, j2: number, j3: number, j4: number, j5: number, j6: number): number
```

**See Also:** [`clebschGordan`](../c/clebschGordan.md) · [`sphericalHarmonic`](../s-2/sphericalHarmonic.md) · [`wigner3j`](wigner3j.md)
<!-- END GENERATED -->

Wigner 6j symbol `{j1 j2 j3; j4 j5 j6}` by the Racah formula.

## Details

- Same half-integer support and selection rules as the 3j symbol.

## Examples

### Basic Examples

```ts
wigner6j(1, 1, 1, 1, 1, 1); // => 0.16666666666666666
```

## See Also

[`wigner3j`](wigner3j.md).
