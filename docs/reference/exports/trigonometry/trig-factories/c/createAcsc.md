# createAcsc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/acsc.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/acsc.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAcsc(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `acsc` typed function.

## Details

- `createAcsc(scope)` builds inverse cosecant, `asin(1/x)`.
- Its dependencies are `typed`, `config`, `Complex`, and `BigNumber`.
- A real input with `|x| < 1` promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const acsc = createAcsc({ typed, config: config(), Complex, BigNumber });
acsc(2); // => 0.5235987755982989
```

### Scope

```ts
const acsc = createAcsc({ typed, config: config(), Complex, BigNumber });
acsc(0.5).im; // => -1.3169578969248166
```

### Properties and Relations

```ts
const acsc = createAcsc({ typed, config: config(), Complex, BigNumber });
acsc(1); // => 1.5707963267948966
```

## See Also

[`acsc`](../../trig-dispatch/a/acsc.md), [`createCsc`](createCsc.md), [`createAsin`](createAsin.md), and [`createAsec`](createAsec.md).
