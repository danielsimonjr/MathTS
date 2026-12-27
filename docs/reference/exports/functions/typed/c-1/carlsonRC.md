# carlsonRC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/carlson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
carlsonRC(args_0: number, args_1: number): number
carlsonRC(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
carlsonRC(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`carlsonRD`](carlsonRD.md) · [`carlsonRF`](carlsonRF.md) · [`carlsonRJ`](carlsonRJ.md) · [`ellipticEIncomplete`](../e-1/ellipticEIncomplete.md) · [`ellipticF`](../e-1/ellipticF.md) · [`ellipticPi`](../e-1/ellipticPi.md)
<!-- END GENERATED -->

Carlson degenerate integral `RC(x, y)` (two arguments).

## Details

- `x`, `y` — Non-negative arguments.

## Examples

### Basic Examples

```ts
carlsonRC(1, 1); // => 1
```

## See Also

[`carlsonRF`](carlsonRF.md).
