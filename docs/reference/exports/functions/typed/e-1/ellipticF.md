# ellipticF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/carlson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticF(args_0: number, args_1: number): number
ellipticF(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`carlsonRC`](../c-1/carlsonRC.md) · [`carlsonRD`](../c-1/carlsonRD.md) · [`carlsonRF`](../c-1/carlsonRF.md) · [`carlsonRJ`](../c-1/carlsonRJ.md) · [`ellipticEIncomplete`](ellipticEIncomplete.md) · [`ellipticPi`](ellipticPi.md)
<!-- END GENERATED -->

Incomplete elliptic integral of the first kind `F(phi, m)` in radians.

## Details

- The amplitude `phi` is in radians. When the parameter `m = k²` is zero the integral equals the amplitude. At `phi = π/2` it gives the complete integral `K(m)`.

## Examples

### Basic Examples

```ts
ellipticF(0.5, 0.5); // => 0.5104671356280048
```

### Properties and Relations

Set the amplitude to a right angle.

```ts
ellipticF(Math.PI / 2, 0.5) - ellipticK(0.5); // => 0
```

## See Also

[`ellipticEIncomplete`](ellipticEIncomplete.md) is the second kind, [`ellipticK`](ellipticK.md) completes.
