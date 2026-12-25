# vpasum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vpa-calculus/vpa-integral-sum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vpa-calculus/vpa-integral-sum.ts)

**Surfaces:** functions export

**Usage**

```ts
vpasum(f: SymInput, variable: string, from: SymInput, to: SymInput, options: VpaOptions = {}): string
```

**See Also:** [`vpaintegral`](vpaintegral.md)
<!-- END GENERATED -->

A high-precision sum.

## Details

- `vpasum(expr, k, a, b)` sums to 32 significant digits over the range; `b` can be `Infinity`.

## Examples

### Basic Examples

```ts
vpasum('1/k^2', 'k', 1, Infinity); // => '1.644934066848226436472415166646'
```

### See Also

`[symsum](../s-4/symsum.md)`, `[NSum](../n-o/NSum.md)`, `[vpaintegral](vpaintegral.md)`
