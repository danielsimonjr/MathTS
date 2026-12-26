# createAcosh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-hyperbolic/acosh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-hyperbolic/acosh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAcosh(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `acosh` typed function.

## Details

- `createAcosh(scope)` builds inverse hyperbolic cosine for a number, `Complex`, or `BigNumber`.
- Its dependencies are `typed`, `config`, and `Complex`.
- A real input below `1` promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const acosh = createAcosh({ typed, config: config(), Complex });
acosh(1.5); // => 0.9624236501192069
```

### Scope

```ts
const acosh = createAcosh({ typed, config: config(), Complex });
acosh(1); // => 0
```

### Properties and Relations

```ts
const acosh = createAcosh({ typed, config: config(), Complex });
acosh(2); // => 1.3169578969248166
```

## See Also

[`acosh`](../../trig-dispatch/a/acosh.md), [`createCosh`](createCosh.md), [`createAsinh`](createAsinh.md), and [`createAtanh`](createAtanh.md).
