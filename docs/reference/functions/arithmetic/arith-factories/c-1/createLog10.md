# createLog10

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/logarithms/log10.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/logarithms/log10.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createLog10(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `log10` typed function.

## Details

- `createLog10(scope)` builds the base-10 logarithm.
- Its dependencies are `typed`, `config`, and `Complex`.
- Arrays and matrices map element-wise; a negative real promotes to `Complex` unless `predictable` is true.

## Examples

### Basic Examples

```ts
const log10 = createLog10({ typed, config: config(), Complex });
log10(0.00001); // => -5
```

### Scope

```ts
const log10 = createLog10({ typed, config: config(), Complex });
log10([1, 100]); // => [0, 2]
```

### Properties and Relations

```ts
const log10 = createLog10({ typed, config: config(), Complex });
log10(10000); // => 4
```

## See Also

[`log10`](../../arith-dispatch/a-l/log10.md), [`createLog`](createLog.md), [`createLog2`](createLog2.md), and [`createLog1p`](createLog1p.md).
