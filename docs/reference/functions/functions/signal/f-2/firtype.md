# firtype

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
firtype(b: RealVec, tol = 1e-12): 1 | 2 | 3 | 4
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fir2`](fir2.md) · [`fircls`](fircls.md) · [`fircls1`](fircls1.md) · [`firpm`](firpm.md) · [`firpmord`](firpmord.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Linear-phase type of an FIR filter.

## Details

- `firtype(b)` returns 1 to 4 for the filter: type 1 odd length symmetric, type 2 even length symmetric, type 3 odd length antisymmetric (center tap 0), type 4 even length antisymmetric (MATLAB `firtype`).

## Examples

### Basic Examples

```ts
firtype([1, 0.5, 1]); // => 1
```

## See Also

[`firpm`](firpm.md) designs filters of the first two types.
