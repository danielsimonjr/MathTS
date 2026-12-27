# createPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/pow.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/pow.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createPow(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `pow` typed function.

## Details

- `createPow(scope)` builds scalar and matrix exponentiation.
- Its dependencies are `typed`, `config`, `identity`, `multiply`, `matrix`, `inv`, `fraction`, `number`, and `Complex`.
- Matrix exponents must be integers; a negative exponent returns the inverse power.

## Examples

### Basic Examples

```ts
const pow = createPow({
  typed,
  config: config(),
  identity,
  multiply,
  matrix,
  inv,
  fraction,
  number,
  Complex,
});
pow(2, 3); // => 8
```

### Scope

```ts
const pow = createPow({
  typed,
  config: config(),
  identity,
  multiply,
  matrix,
  inv,
  fraction,
  number,
  Complex,
});
pow(
  [
    [1, 2],
    [4, 3],
  ],
  2
); // => [[9, 8], [16, 17]]
```

### Properties and Relations

```ts
const pow = createPow({
  typed,
  config: config(),
  identity,
  multiply,
  matrix,
  inv,
  fraction,
  number,
  Complex,
});
pow(2, -1); // => 0.5
```

## See Also

[`pow`](../../arith-dispatch/m-s/pow.md), [`createSqrt`](createSqrt.md), [`createNthRoot`](createNthRoot.md), and `createMultiply`.
