# evalShLegendre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
evalShLegendre(n: number, x: number): number
evalShLegendre(n: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
evalShLegendre(n: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`assocLaguerre`](../a/assocLaguerre.md) · [`assocLegendrePAll`](../a/assocLegendrePAll.md) · [`evalChebyc`](evalChebyc.md) · [`evalChebys`](evalChebys.md) · [`evalGenlaguerre`](evalGenlaguerre.md) · [`evalHermitenorm`](evalHermitenorm.md) · [`evalShChebyt`](evalShChebyt.md) · [`evalShChebyu`](evalShChebyu.md)
<!-- END GENERATED -->

Shifted Legendre polynomial on `[0, 1]`: `P_n(2x - 1)`.

## Details

- `scipy.special.eval_sh_legendre(n, x)`.

## Examples

### Basic Examples

```ts
evalShLegendre(2, 0.25); // => -0.125
```

## See Also

[`shLegendre`](../s-1/shLegendre.md).
