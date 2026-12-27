# kroneckerDelta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kronecker-delta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kronecker-delta.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kroneckerDelta(...args: Array<number | bigint>): number
```

<!-- END GENERATED -->

Kronecker delta: `1` when the two arguments are equal, `0` otherwise.

## Details

- Accepts numbers (and matrices elementwise).

## Examples

### Basic Examples

```ts
kroneckerDelta(1, 1); // => 1
kroneckerDelta(1, 2); // => 0
```

## See Also

[`identity`](../../factories/i-l/identity.md)
