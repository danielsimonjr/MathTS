# find

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** package root

**Usage**

```ts
find(sub?: string | null): string[]
```

**See Also:** [`constantPrecision`](constantPrecision.md) · [`constantUnit`](constantUnit.md) · [`convert_temperature`](convert_temperature.md) · [`findConstant`](findConstant.md) · [`lambda2nu`](../g-m/lambda2nu.md) · [`nu2lambda`](../n-r/nu2lambda.md) · [`value`](../s-v/value.md)
<!-- END GENERATED -->

Search the CODATA physical-constant key names.

## Details

- `find(sub)` returns the current CODATA 2022 keys that contain `sub`, case-insensitive, sorted — the same contract as `scipy.constants.find`.
- With `null` or no argument it returns a copy of every current key.
- A non-string, non-null argument throws a `TypeError`.
- The top-level name `findConstant` holds the same function.

## Options

- None.

## Examples

### Basic Examples

```ts
findConstant('Boltzmann').length; // => 5
findConstant('Boltzmann constant')[0]; // => 'Boltzmann constant'
```

### All Keys

```ts
findConstant(null).length > 100; // => true
```

## See Also

`constantValue`, [`constantUnit`](constantUnit.md) and [`constantPrecision`](constantPrecision.md) read the entry a key from this list names.
