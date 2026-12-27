# createAbs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/abs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/abs.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAbs(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `abs` typed function.

## Details

- `createAbs(scope)` returns an `abs` function that computes absolute value or complex magnitude.
- The only dependency is `typed`.
- The created function maps over arrays and matrices and keeps zeros unchanged.

## Examples

### Basic Examples

```ts
const abs = createAbs({ typed });
abs(-3.5); // => 3.5
```

### Scope

```ts
const abs = createAbs({ typed });
abs([-1, 2]); // => [1, 2]
```

### Properties and Relations

```ts
const abs = createAbs({ typed });
abs(new Complex(3, 4)); // => 5
```

## See Also

[`abs`](../../arith-dispatch/a-l/abs.md), [`sign`](../../arith-dispatch/m-s/sign.md), and [`createSign`](createSign.md).
