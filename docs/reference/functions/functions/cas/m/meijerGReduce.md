# meijerGReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/special-reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/special-reduce.ts)

**Surfaces:** functions export

**Usage**

```ts
meijerGReduce(expr: string, variable?: string): MeijerGForm
```

**See Also:** [`foxHReduce`](../f-2/foxHReduce.md)
<!-- END GENERATED -->

An expression as a Meijer G function.

## Details

- `meijerGReduce(expr, variable?)` rewrites the expression in the canonical Meijer G form and returns the record with the parameter lists and the `text` of the full `MeijerG(...)` form.
- Throws when the expression matches no known reduction.

## Examples

### Basic Examples

```ts
meijerGReduce('sin(x)', 'x').text; // => 'sqrt(pi)*MeijerG([[], []], [[1/2], [0]], x^2/4)'
```

### See Also

`[foxHReduce](../f-2/foxHReduce.md)`, `[symbolicIntegral](../s-3/symbolicIntegral.md)`, `[MellinTransform](MellinTransform.md)`
