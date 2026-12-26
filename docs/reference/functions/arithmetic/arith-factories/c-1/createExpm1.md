# createExpm1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/powers-roots/expm1.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/powers-roots/expm1.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createExpm1(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `expm1` typed function.

## Details

- `createExpm1(scope)` builds `exp(x) - 1` with a dedicated small-argument path.
- Its dependencies are `typed` and `Complex`.
- The created function is scalar; use `map` for element-wise evaluation.

## Examples

### Basic Examples

```ts
const expm1 = createExpm1({ typed, Complex });
expm1(2); // => 6.38905609893065
expm1(1e-8); // => 1.0000000050000001e-8
```

### Scope

```ts
const expm1 = createExpm1({ typed, Complex });
expm1(0); // => 0
```

### Properties and Relations

```ts
const expm1 = createExpm1({ typed, Complex });
expm1(1); // => 1.718281828459045
```

## See Also

[`expm1`](../../arith-dispatch/a-l/expm1.md), [`createExp`](createExp.md), [`createLog1p`](createLog1p.md), and [`createPow`](createPow.md).
