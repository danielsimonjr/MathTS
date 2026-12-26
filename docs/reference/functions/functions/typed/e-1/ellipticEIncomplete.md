# ellipticEIncomplete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/carlson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticEIncomplete(args_0: number, args_1: number): number
ellipticEIncomplete(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticEIncomplete(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`carlsonRC`](../c-1/carlsonRC.md) · [`carlsonRD`](../c-1/carlsonRD.md) · [`carlsonRF`](../c-1/carlsonRF.md) · [`carlsonRJ`](../c-1/carlsonRJ.md) · [`ellipticF`](ellipticF.md) · [`ellipticPi`](ellipticPi.md)
<!-- END GENERATED -->

Incomplete elliptic integral of the second kind `E(phi, m)`.

## Details

- Pass the amplitude in radians followed by the parameter `m = k²`. The complete integral uses amplitude `π/2`. When `m = 0` the integral equals the amplitude.

## Examples

### Basic Examples

```ts
ellipticEIncomplete(0.5, 0.5); // => 0.48991095979251725
```

### Properties and Relations

Recover the complete integral at amplitude `π/2`.

```ts
ellipticEIncomplete(Math.PI / 2, 0.5) - ellipticE(0.5); // => 0
```

## See Also

[`ellipticF`](ellipticF.md).
