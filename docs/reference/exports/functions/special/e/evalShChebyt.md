# evalShChebyt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalShChebyt(n: number, x: number): number
evalShChebyt(n: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalShChebyt(n: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalChebys`](evalChebys.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyu`](evalShChebyu.md) · [`evalShJacobi`](evalShJacobi.md)
<!-- END GENERATED -->

Shifted Chebyshev polynomial of the first kind on `[0, 1]`: `T_n(2x - 1)`.

## Details

- `scipy.special.eval_sh_chebyt(n, x)`.

## Examples

### Basic Examples

```ts
evalShChebyt(2, 0.25); // => -0.5
```

## See Also

[`shChebyt`](../s-1/shChebyt.md).
