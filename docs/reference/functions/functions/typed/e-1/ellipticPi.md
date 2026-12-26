# ellipticPi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/carlson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ellipticPi(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticPi(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ellipticPi(args_0: number, args_1: number): number
ellipticPi(args_0: number, args_1: number, args_2: number): number
ellipticPi(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`carlsonRC`](../c-1/carlsonRC.md) · [`carlsonRD`](../c-1/carlsonRD.md) · [`carlsonRF`](../c-1/carlsonRF.md) · [`carlsonRJ`](../c-1/carlsonRJ.md) · [`ellipticEIncomplete`](ellipticEIncomplete.md) · [`ellipticF`](ellipticF.md)
<!-- END GENERATED -->

Evaluate a complete or incomplete elliptic integral of the third kind.

## Details

- The two-argument form `ellipticPi(n, m)` uses characteristic `n` and parameter `m`. The three-argument form `ellipticPi(n, phi, m)` inserts the amplitude in radians.

## Examples

### Basic Examples

```ts
ellipticPi(0.5, 0.5, 0.5); // => 0.5326042322277694
```

### Properties and Relations

With zero characteristic the complete integral reduces to the first kind.

```ts
ellipticPi(0, 0.5) - ellipticK(0.5); // => 0
```

## See Also

[`ellipticCPi`](ellipticCPi.md) completes complementary form.
