# createUnaryMinus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/basic-ops/unaryMinus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/basic-ops/unaryMinus.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createUnaryMinus(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `unaryMinus` typed function.

## Details

- `createUnaryMinus(scope)` builds the negation function.
- Its dependencies are `typed`, optional `config`, optional `bignumber`, and optional `fraction`.
- Boolean inputs convert to the configured number type; matrices map element-wise.

## Examples

### Basic Examples

```ts
const unaryMinus = createUnaryMinus({ typed, config: config() });
unaryMinus(3.5); // => -3.5
unaryMinus(-4.2); // => 4.2
```

### Scope

```ts
const unaryMinus = createUnaryMinus({ typed, config: config() });
unaryMinus([1, -2]); // => [-1, 2]
```

### Properties and Relations

```ts
const unaryMinus = createUnaryMinus({ typed, config: config() });
unaryMinus(true); // => -1
```

## See Also

[`unaryMinus`](../../arith-dispatch/t-v/unaryMinus.md), [`createUnaryPlus`](createUnaryPlus.md), [`createSubtract`](../c-1/createSubtract.md), and [`createSign`](../c-1/createSign.md).
