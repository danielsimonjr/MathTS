# createAtanh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-hyperbolic/atanh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-hyperbolic/atanh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAtanh(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `atanh` typed function.

## Details

- `createAtanh(scope)` builds inverse hyperbolic tangent for a number, `Complex`, or `BigNumber`.
- Its dependencies are `typed`, `config`, and `Complex`.
- A real input outside `[-1, 1]` promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const atanh = createAtanh({ typed, config: config(), Complex });
atanh(0.5); // => 0.5493061443340548
```

### Scope

```ts
const atanh = createAtanh({ typed, config: config(), Complex });
const z = atanh(2);
[z.re, z.im]; // => [0.5493061443340549, -1.5707963267948966]
```

### Properties and Relations

```ts
const atanh = createAtanh({ typed, config: config(), Complex });
atanh(0); // => 0
```

## See Also

[`atanh`](../../trig-dispatch/a/atanh.md), [`createTanh`](createTanh.md), [`createAcosh`](createAcosh.md), and [`createAsinh`](createAsinh.md).
