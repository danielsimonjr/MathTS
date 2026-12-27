# createAsec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-factories/inverse-circular/asec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-factories/inverse-circular/asec.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createAsec(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `asec` typed function.

## Details

- `createAsec(scope)` builds inverse secant, `acos(1/x)`.
- Its dependencies are `typed`, `config`, `Complex`, and `BigNumber`.
- A real input with `|x| < 1` promotes to `Complex` unless `config.predictable` is true.

## Examples

### Basic Examples

```ts
const asec = createAsec({ typed, config: config(), Complex, BigNumber });
asec(2); // => 1.0471975511965979
```

### Scope

```ts
const asec = createAsec({ typed, config: config(), Complex, BigNumber });
asec(0.5).im; // => 1.3169578969248166
```

### Properties and Relations

```ts
const asec = createAsec({ typed, config: config(), Complex, BigNumber });
asec(1); // => 0
```

## See Also

[`asec`](../../trig-dispatch/a/asec.md), [`createSec`](createSec.md), [`createAcos`](createAcos.md), and [`createAcsc`](createAcsc.md).
