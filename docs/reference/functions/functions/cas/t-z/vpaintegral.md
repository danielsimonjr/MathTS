# vpaintegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vpa-calculus/vpa-integral-sum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vpa-calculus/vpa-integral-sum.ts)

**Surfaces:** functions export

**Usage**

```ts
vpaintegral(f: SymInput, variable: string, from: SymInput, to: SymInput, options: VpaIntegralOptions = {}): string
```

**See Also:** [`vpasum`](vpasum.md)
<!-- END GENERATED -->

A high-precision integral.

## Details

- `vpaintegral(f, x, a, b)` integrates to 32 significant digits over the bounds; a value that cannot be reached throws.

## Examples

### Basic Examples

```ts
vpaintegral('exp(-x^2)', 'x', 0, Infinity); // => '0.88622692545275801364908374167057'
```

### See Also

`[vpasum](vpasum.md)`, `[integrate](../i-1/integrate.md)`, `[vpa](vpa.md)`
