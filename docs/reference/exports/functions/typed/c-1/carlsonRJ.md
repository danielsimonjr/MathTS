# carlsonRJ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/carlson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
carlsonRJ(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: Float64Array<ArrayBufferLike>, args_3: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
carlsonRJ(args_0: number, args_1: number, args_2: number, args_3: number): number
carlsonRJ(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`carlsonRC`](carlsonRC.md) · [`carlsonRD`](carlsonRD.md) · [`carlsonRF`](carlsonRF.md) · [`ellipticEIncomplete`](../e-1/ellipticEIncomplete.md) · [`ellipticF`](../e-1/ellipticF.md) · [`ellipticPi`](../e-1/ellipticPi.md)
<!-- END GENERATED -->

Carlson symmetric integral of the third kind `RJ(x, y, z, p)`.

## Details

- `x`, `y`, `z`, `p` — Non-negative arguments.

## Examples

### Basic Examples

```ts
carlsonRJ(1, 1, 1, 1); // => 1
```

## See Also

[`ellipticPi`](../e-1/ellipticPi.md) builds on it.
