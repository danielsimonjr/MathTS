# createLog1p

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/logarithms/log1p.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/logarithms/log1p.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createLog1p(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `log1p` typed function.

## Details

- `createLog1p(scope)` builds `log(1 + x)`, with an optional base argument.
- Its dependencies are `typed`, `config`, `divideScalar`, `log`, and `Complex`.
- The real domain is `x >= -1`; smaller values promote to `Complex` unless `predictable` is true.

## Examples

### Basic Examples

```ts
const log1p = createLog1p({ typed, config: config(), divideScalar, log, Complex });
log1p(2.5); // => 1.252762968495368
Math.log(1 + 1e-16); // => 0
log1p(1e-16) > 0; // => true
```

### Scope

```ts
const log1p = createLog1p({ typed, config: config(), divideScalar, log, Complex });
log1p([0, 1]); // => [0, 0.6931471805599453]
```

### Properties and Relations

```ts
const log1p = createLog1p({ typed, config: config(), divideScalar, log, Complex });
log1p(9999, 10); // => 4
```

## See Also

[`log1p`](../../arith-dispatch/a-l/log1p.md), [`createLog`](createLog.md), [`createExpm1`](createExpm1.md), and [`createLog10`](createLog10.md).
