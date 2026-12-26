# carlsonRD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/carlson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
carlsonRD(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
carlsonRD(args_0: number, args_1: number, args_2: number): number
carlsonRD(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`carlsonRC`](carlsonRC.md) · [`carlsonRF`](carlsonRF.md) · [`carlsonRJ`](carlsonRJ.md) · [`ellipticEIncomplete`](../e-1/ellipticEIncomplete.md) · [`ellipticF`](../e-1/ellipticF.md) · [`ellipticPi`](../e-1/ellipticPi.md)
<!-- END GENERATED -->

Carlson symmetric integral of the second kind `RD(x, y, z)`.

## Details

- `x`, `y`, `z` — Non-negative arguments.

## Examples

### Basic Examples

```ts
carlsonRD(1, 1, 1); // => 1
```

## See Also

[`carlsonRF`](carlsonRF.md).
