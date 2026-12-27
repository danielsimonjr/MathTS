# createLcm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/integer/lcm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/integer/lcm.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createLcm(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `lcm` typed function.

## Details

- `createLcm(scope)` builds the least-common-multiple function.
- Its dependencies are `typed` and `matrix`.
- The created function accepts two or more integers and maps over matrices element-wise.

## Examples

### Basic Examples

```ts
const lcm = createLcm({ typed, matrix });
lcm(4, 6); // => 12
```

### Scope

```ts
const lcm = createLcm({ typed, matrix });
lcm([4, 6], [6, 21]); // => [12, 42]
```

### Properties and Relations

```ts
const lcm = createLcm({ typed, matrix });
lcm(6, 21, 5); // => 210
```

## See Also

[`lcm`](../../arith-dispatch/a-l/lcm.md), [`createGcd`](createGcd.md), and [`createXgcd`](../c-2/createXgcd.md).
