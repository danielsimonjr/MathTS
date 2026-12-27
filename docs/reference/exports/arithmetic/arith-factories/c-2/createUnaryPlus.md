# createUnaryPlus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/unaryPlus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/unaryPlus.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createUnaryPlus(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `unaryPlus` typed function.

## Details

- `createUnaryPlus(scope)` builds the unary-plus and numeric-conversion function.
- Its dependencies are `typed`, `config`, and `numeric`.
- Strings and booleans convert to the configured number type; matrices map element-wise.

## Examples

### Basic Examples

```ts
const unaryPlus = createUnaryPlus({ typed, config: config(), numeric });
unaryPlus(3.5); // => 3.5
```

### Scope

```ts
const unaryPlus = createUnaryPlus({ typed, config: config(), numeric });
unaryPlus('-2.5'); // => -2.5
```

### Properties and Relations

```ts
const unaryPlus = createUnaryPlus({ typed, config: config(), numeric });
unaryPlus(true); // => 1
```

## See Also

[`unaryPlus`](../../arith-dispatch/t-v/unaryPlus.md), [`createUnaryMinus`](createUnaryMinus.md), `createNumber`, and `createAdd`.
