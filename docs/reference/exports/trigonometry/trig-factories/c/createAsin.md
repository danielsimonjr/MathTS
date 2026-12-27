# createAsin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/asin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/asin.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAsin(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `asin` typed function.

## Details

- `createAsin(scope)` builds inverse sine for a number, `Complex`, or `BigNumber`.
- Its dependencies are `typed`, `config`, and `Complex`.
- A real input outside `[-1, 1]` promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const asin = createAsin({ typed, config: config(), Complex });
asin(0.5); // => 0.5235987755982989
```

### Scope

```ts
const asin = createAsin({ typed, config: config(), Complex });
asin(2).im; // => -1.3169578969248166
```

### Properties and Relations

```ts
const asin = createAsin({ typed, config: config(), Complex });
asin(1); // => 1.5707963267948966
```

## See Also

[`asin`](../../trig-dispatch/a/asin.md), [`createSin`](createSin.md), [`createAcos`](createAcos.md), and [`createAtan`](createAtan.md).
