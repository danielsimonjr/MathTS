# createSign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/sign.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/sign.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createSign(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `sign` typed function.

## Details

- `createSign(scope)` builds the sign function for numbers, `BigNumber`, `bigint`, `Fraction`, `Complex`, and `Unit`.
- Its dependencies are `typed`, `BigNumber`, `complex`, and `Fraction`.
- A non-real `Complex` returns `z / |z|`; arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
const sign = createSign({ typed, BigNumber, complex, Fraction });
sign(-4.2); // => -1
sign(0); // => 0
```

### Scope

```ts
const sign = createSign({ typed, BigNumber, complex, Fraction });
sign([-1, 0, 2]); // => [-1, 0, 1]
```

### Properties and Relations

```ts
const sign = createSign({ typed, BigNumber, complex, Fraction });
sign(new Complex(3, 4)).re; // => 0.6
```

## See Also

[`sign`](../../arith-dispatch/m-s/sign.md), [`createAbs`](createAbs.md), and `createUnitize`.
