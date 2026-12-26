# createLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/logarithms/log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/logarithms/log.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createLog(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `log` typed function.

## Details

- `createLog(scope)` builds the natural logarithm, with an optional base argument.
- Its dependencies are `config`, `typed`, `typeOf`, `divideScalar`, and `Complex`.
- A negative real input promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const log = createLog({ typed, config: config(), typeOf, divideScalar, Complex });
log(3.5); // => 1.252762968495368
```

### Scope

```ts
const log = createLog({ typed, config: config(), typeOf, divideScalar, Complex });
log(1024, 2); // => 10
```

### Properties and Relations

```ts
const log = createLog({ typed, config: config(), typeOf, divideScalar, Complex });
log(10000, 10); // => 4
```

## See Also

[`log`](<../../../matrix/(root)/d-l/log.md>), [`createLog10`](createLog10.md), [`createLog2`](createLog2.md), and [`createLog1p`](createLog1p.md).
