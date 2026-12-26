# createXgcd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/integer/xgcd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/integer/xgcd.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createXgcd(scope: Record<string, unknown>): TypedFunction
```

**See Also:** [`xgcd`](../x/xgcd.md)
<!-- END GENERATED -->

Factory that creates the `xgcd` typed function.

## Details

- `createXgcd(scope)` builds the extended-Euclidean function.
- Its dependencies are `typed`, `config`, and `matrix`.
- The result is `[g, x, y]` with `a*x + b*y = g`; it is a matrix unless `config.matrix` is `'Array'`.

## Examples

### Basic Examples

```ts
const xgcd = createXgcd({ typed, config: { ...config(), matrix: 'Array' }, matrix });
xgcd(8, 12); // => [4, -1, 1]
```

### Scope

```ts
const xgcd = createXgcd({ typed, config: { ...config(), matrix: 'Array' }, matrix });
xgcd(36163, 21199); // => [1247, -7, 12]
```

### Properties and Relations

```ts
const xgcd = createXgcd({ typed, config: { ...config(), matrix: 'Array' }, matrix });
xgcd(0, 0); // => [0, 0, 0]
```

## See Also

[`xgcd`](../x/xgcd.md), [`createGcd`](../c-1/createGcd.md), and [`createLcm`](../c-1/createLcm.md).
