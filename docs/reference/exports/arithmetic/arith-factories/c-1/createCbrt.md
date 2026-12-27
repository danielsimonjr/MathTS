# createCbrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/cbrt.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/cbrt.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCbrt(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `cbrt` typed function.

## Details

- `createCbrt(scope)` builds the principal cube-root function.
- Its dependencies are `config`, `typed`, `isNegative`, `unaryMinus`, `matrix`, `Complex`, `BigNumber`, and `Fraction`.
- The second argument `allRoots` returns all three complex cube roots when true.

## Examples

### Basic Examples

```ts
const cbrt = createCbrt({
  typed,
  config: config(),
  isNegative,
  unaryMinus,
  matrix,
  Complex,
  BigNumber,
  Fraction,
});
cbrt(27); // => 3
cbrt(-64); // => -4
```

### Scope

```ts
const cbrt = createCbrt({
  typed,
  config: config(),
  isNegative,
  unaryMinus,
  matrix,
  Complex,
  BigNumber,
  Fraction,
});
cbrt(8, true).toArray().length; // => 3
```

### Properties and Relations

```ts
const cbrt = createCbrt({
  typed,
  config: config(),
  isNegative,
  unaryMinus,
  matrix,
  Complex,
  BigNumber,
  Fraction,
});
cbrt(1); // => 1
```

## See Also

[`cbrt`](../../arith-dispatch/a-l/cbrt.md), [`createCube`](createCube.md), [`createSqrt`](createSqrt.md), and [`createNthRoot`](createNthRoot.md).
