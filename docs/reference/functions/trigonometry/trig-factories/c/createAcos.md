# createAcos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/acos.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/acos.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAcos(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `acos` typed function.

## Details

- `createAcos(scope)` builds inverse cosine for a number, `Complex`, or `BigNumber`.
- Its dependencies are `typed`, `config`, and `Complex`.
- A real input outside `[-1, 1]` promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const acos = createAcos({ typed, config: config(), Complex });
acos(0.5); // => 1.0471975511965979
```

### Scope

```ts
const acos = createAcos({ typed, config: config(), Complex });
acos(2).im; // => 1.3169578969248166
```

### Properties and Relations

```ts
const acos = createAcos({ typed, config: config(), Complex });
acos(1); // => 0
```

## See Also

[`acos`](../../trig-dispatch/a/acos.md), [`createCos`](createCos.md), [`createAsin`](createAsin.md), and [`createAtan`](createAtan.md).
