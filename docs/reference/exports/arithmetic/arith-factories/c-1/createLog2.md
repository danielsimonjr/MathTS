# createLog2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/logarithms/log2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/logarithms/log2.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createLog2(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `log2` typed function.

## Details

- `createLog2(scope)` builds the base-2 logarithm.
- Its dependencies are `typed`, `config`, and `Complex`.
- Arrays and matrices map element-wise; a negative real promotes to `Complex` unless `predictable` is true.

## Examples

### Basic Examples

```ts
const log2 = createLog2({ typed, config: config(), Complex });
log2(16); // => 4
```

### Scope

```ts
const log2 = createLog2({ typed, config: config(), Complex });
log2([1, 8]); // => [0, 3]
```

### Properties and Relations

```ts
const log2 = createLog2({ typed, config: config(), Complex });
log2(0.03125); // => -5
```

## See Also

[`log2`](../../arith-dispatch/a-l/log2.md), [`createLog`](createLog.md), [`createLog10`](createLog10.md), and [`createLog1p`](createLog1p.md).
