# evalHermitenorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalHermitenorm(n: number, x: number): number
evalHermitenorm(n: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalHermitenorm(n: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalChebys`](evalChebys.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShChebyu`](evalShChebyu.md) · [`evalShJacobi`](evalShJacobi.md)
<!-- END GENERATED -->

Probabilists' Hermite polynomial value `He_n(x)`.

## Details

- `scipy.special.eval_hermitenorm(n, x)`; `n` must be a non-negative integer.

## Examples

### Basic Examples

```ts
evalHermitenorm(3, 2); // => 2
```

## See Also

[`hermitenorm`](../h-1/hermitenorm.md).
