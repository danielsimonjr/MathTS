# evalShChebyu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalShChebyu(n: number, x: number): number
evalShChebyu(n: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalShChebyu(n: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalChebys`](evalChebys.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShJacobi`](evalShJacobi.md)
<!-- END GENERATED -->

Shifted Chebyshev polynomial of the second kind on `[0, 1]`: `U_n(2x - 1)`.

## Details

- `scipy.special.eval_sh_chebyu(n, x)`.

## Examples

### Basic Examples

```ts
evalShChebyu(2, 0.25); // => 0
```

## See Also

[`shChebyu`](../s-1/shChebyu.md).
